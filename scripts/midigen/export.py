"""Export MidiGen v3, referencing the untouched weights inside its safetensors file."""
import argparse
import json
import math
import struct
import sys
from pathlib import Path

import onnx
import torch
from onnx.external_data_helper import set_external_data
from safetensors.torch import load_file

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("upstream", type=Path, help="Directory with upstream model.py and model.safetensors")
parser.add_argument("output", type=Path)
args = parser.parse_args()
sys.path.insert(0, str(args.upstream.resolve()))
from model import MidiTransformer, apply_rope  # noqa: E402

weights = args.upstream / "model.safetensors"
with weights.open("rb") as handle:
    header_size, = struct.unpack("<Q", handle.read(8))
    offsets = json.loads(handle.read(header_size))

model = MidiTransformer().eval()
model.load_state_dict(load_file(str(weights)), strict=True)


class Decoder(torch.nn.Module):
    """Consume one event and return the hidden state and sliding KV cache."""

    def __init__(self):
        super().__init__()
        self.net = model

    def forward(self, event, position, cache):
        time, track, inst, pitch, duration = event.unbind(-1)
        emb = self.net.embedder
        x = torch.cat([
            emb.time_embed(time), emb.track_embed(track), emb.inst_embed(inst),
            emb.pitch_embed(pitch), emb.dur_embed(duration),
        ], -1)
        x = torch.where((time == 140).unsqueeze(-1), emb.sep_embedding, x)
        theta = 1 / (10000 ** (torch.arange(32).float() / 32))
        angles = position.reshape(1, 1).float() * theta
        angles = torch.cat((angles, angles), -1)
        scale = torch.exp((position.reshape(1, 1).float() - 1024) / 512)
        present = []
        for index, block in enumerate(self.net.blocks):
            q, k, v = block.attn.qkv(block.norm1(x)).reshape(1, 1, 3, 8, 64).unbind(2)
            q = apply_rope(q.transpose(1, 2), angles, 1 / scale)
            k = apply_rope(k.transpose(1, 2), angles, scale)
            k = torch.cat((cache[index, 0], k), dim=-2)[:, :, -512:, :]
            v = torch.cat((cache[index, 1], v.transpose(1, 2)), dim=-2)[:, :, -512:, :]
            # One query at the current position can attend every retained key.
            attention = (q @ k.transpose(-2, -1) / math.sqrt(64)).softmax(-1)
            x = x + block.attn.proj((attention @ v).transpose(1, 2).reshape(1, 1, 512))
            x = x + block.ffn(block.norm2(x))
            present.append(torch.stack((k, v)))
        # A 16-input Concat exceeds WebGPU's baseline limit of eight storage buffers.
        groups = [torch.stack(present[i:i + 4]) for i in range(0, len(present), 4)]
        return self.net.norm(x), torch.stack(groups).flatten(0, 1)


class Heads(torch.nn.Module):
    def __init__(self):
        super().__init__()
        self.net = model

    def forward(self, hidden, chosen):
        return self.net.head(hidden, *chosen.unbind(-1))


def export(module, inputs, name, input_names, output_names, dynamic_axes=None):
    path = args.output / name
    torch.onnx.export(module.eval(), inputs, str(path), input_names=input_names,
                      output_names=output_names, dynamic_axes=dynamic_axes,
                      opset_version=17, dynamo=False, do_constant_folding=False)
    graph = onnx.load(path)
    count = 0
    for tensor in graph.graph.initializer:
        original = offsets[tensor.name.removeprefix("net.")]
        start, end = original["data_offsets"]
        assert original["dtype"] == "F32" and list(tensor.dims) == original["shape"]
        assert len(tensor.raw_data) == end - start
        with weights.open("rb") as handle:
            handle.seek(8 + header_size + start)
            assert handle.read(end - start) == tensor.raw_data
        set_external_data(tensor, weights.name, 8 + header_size + start, end - start)
        tensor.ClearField("raw_data")
        tensor.data_location = onnx.TensorProto.EXTERNAL
        count += math.prod(tensor.dims)
    onnx.save(graph, path)
    return count


args.output.mkdir(parents=True, exist_ok=True)
count = export(Decoder(), (torch.zeros((1, 1, 5), dtype=torch.long),
                          torch.zeros(1, dtype=torch.long), torch.zeros(16, 2, 1, 8, 3, 64)),
               "decoder.onnx", ["event", "position", "cache"], ["hidden", "present"],
               {"cache": {4: "past"}, "present": {4: "retained"}})
count += export(Heads(), (torch.zeros(1, 1, 512), torch.zeros((1, 1, 4), dtype=torch.long)),
                "heads.onnx", ["hidden", "chosen"], ["time", "track", "instrument", "pitch", "duration"])
assert count == 52_291_074, count
print(f"Verified exact mapping for all {count:,} original parameters")
