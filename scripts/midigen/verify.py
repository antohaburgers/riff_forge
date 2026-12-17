"""Compare cached ONNX inference with upstream PyTorch and generate guitar references."""
import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
import onnxruntime as ort
import torch
from safetensors.torch import load_file
from symusic import Note, Score, Tempo, Track

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("upstream", type=Path)
parser.add_argument("graphs", type=Path)
parser.add_argument("output", type=Path)
args = parser.parse_args()
sys.path.insert(0, str(args.upstream.resolve()))
from model import MidiTransformer, _bin_to_seconds, notes_to_input_bins  # noqa: E402

weights = args.upstream / "model.safetensors"
args.output.mkdir(parents=True, exist_ok=True)
torch.set_num_threads(2)
model = MidiTransformer().eval()
model.load_state_dict(load_file(str(weights)), strict=True)
TICKS_PER_SECOND = 960
KITS = (0, 8, 16, 24, 25, 32, 40, 48, 56)


def raw(event):
    delta, track, instrument, pitch, duration = event
    return [_bin_to_seconds(delta), track, instrument, pitch, _bin_to_seconds(duration)]


def prompt_for(program):
    source = torch.tensor([[
        [0.25 if index else 0, 0, program, pitch, 0.22]
        for index, pitch in enumerate([52, 55, 57, 59, 57, 55])
    ]])
    return torch.stack(notes_to_input_bins(source), dim=-1)[0].tolist()


def write_midi(name, events):
    score = Score(480)
    score.tempos.append(Tempo(0, 120))
    tracks = {}
    time = 0
    for event in events:
        delta, track, instrument, pitch, duration = raw(event)
        time += delta
        key = (track, instrument)
        percussion = instrument >= 128
        program = KITS[instrument - 128] if percussion else instrument
        if key not in tracks:
            score.tracks.append(Track(name=f"Track {track}", program=program, is_drum=percussion))
            tracks[key] = score.tracks[-1]
        start = round(time * TICKS_PER_SECOND)
        length = max(1, round((time + duration) * TICKS_PER_SECOND) - start)
        tracks[key].notes.append(Note(start, length, max(0, min(127, pitch - 128 * percussion)), 80))
    score.dump_midi(str(args.output / name))


class Sampler:
    """Same xorshift32 stream and nucleus cutoff as the browser for parity runs."""

    def __init__(self, seed, temperature, top_p):
        self.state = seed or 0x6D2B79F5
        self.temperature = temperature
        self.top_p = top_p

    def __call__(self, logits):
        order = sorted(range(len(logits)), key=lambda i: -float(logits[i]))
        probs = [math.exp((float(logits[i]) - float(logits[order[0]])) / self.temperature) for i in order]
        cutoff = sum(probs) * self.top_p
        mass = 0
        for size, p in enumerate(probs, 1):
            mass += p
            if mass > cutoff:
                break
        mask = 0xFFFFFFFF
        self.state ^= (self.state << 13) & mask
        self.state ^= self.state >> 17
        self.state ^= (self.state << 5) & mask
        draw = self.state / 4294967296 * mass
        for i in range(size):
            draw -= probs[i]
            if draw < 0:
                return order[i]
        return order[size - 1]


for program, label in [(30, "distortion"), (24, "nylon")]:
    prompt = prompt_for(program)
    torch.manual_seed(1337)
    reference = model.generate(torch.tensor([[raw(event) for event in prompt]]), 48)
    write_midi(f"python-guitar-{label}.mid", prompt + reference)
    print(f"Original Python {label}: {len(reference)} generated notes")

options = ort.SessionOptions()
options.intra_op_num_threads = 2
# The runtime resolves the same original file used by the browser's externalData option.
decoder = ort.InferenceSession(str(args.graphs / "decoder.onnx"), options, providers=["CPUExecutionProvider"])
heads = ort.InferenceSession(str(args.graphs / "heads.onnx"), options, providers=["CPUExecutionProvider"])
outputs = ["time", "track", "instrument", "pitch", "duration"]
prompt = prompt_for(30)
settings = dict(prompt=prompt, count=48, temperature=1, topP=0.95, seed=1337)
sample = Sampler(1337, 1, 0.95)
sample_onnx = Sampler(1337, 1, 0.95)
max_error = 0
case = []
generated = []
cache = np.zeros((16, 2, 1, 8, 0, 64), np.float32)
pos = 0


def step(event):
    global pos, cache
    h, cache = decoder.run(None, {
        "event": np.array([[event]], np.int64),
        "position": np.array([pos], np.int64), "cache": cache})
    pos += 1
    return h


with torch.inference_mode():
    native, native_cache = model._encode(torch.tensor([[raw(event) for event in prompt]]), use_cache=True)
    for event in prompt:
        hidden = step(event)
    native = native[:, -1:, :]
    for index in range(48):
        chosen = [0, 0, 0, 0]
        event = []
        for slot, name in enumerate(outputs):
            selection = torch.tensor([[chosen]], dtype=torch.long)
            expected = model.head(native, *selection.unbind(-1))[slot].numpy().ravel()
            actual = heads.run([name], {"hidden": hidden, "chosen": selection.numpy()})[0].ravel()
            error = float(np.max(np.abs(expected - actual)))
            max_error = max(error, max_error)
            assert error < 0.002, (index, name, error)
            value = sample(expected)
            assert value == sample_onnx(actual), (index, name)
            case.append(expected.tolist())
            if slot == 0 and value == 140:
                break
            event.append(value)
            if slot < 4:
                chosen[slot] = value
        if not event:
            break
        generated.append(event)
        native, native_cache = model._encode(
            torch.tensor([[raw(event)]]), kv_cache=native_cache, start_pos=pos, use_cache=True)
        hidden = step(event)

    # Prime with real PyTorch KV at the full 512-event window, then force eviction.
    long_prompt = (prompt * 86)[:512]
    _, native_cache = model._encode(torch.tensor([[raw(event) for event in long_prompt]]), use_cache=True)
    cache = torch.stack([torch.stack(layer) for layer in native_cache]).numpy()
    pos = 512
    native, native_cache = model._encode(torch.tensor([[raw(prompt[0])]]),
                                        kv_cache=native_cache, start_pos=pos, use_cache=True)
    hidden = step(prompt[0])
    assert cache.shape[4] == 512
    overflow_error = float(np.max(np.abs(native.numpy() - hidden)))
    assert overflow_error < 0.002, overflow_error

write_midi("onnx-guitar-distortion.mid", prompt + generated)
(args.output / "reference.json").write_text(json.dumps(dict(settings=settings, events=generated, logits=case)))
print(f"ONNX CPU parity: {len(generated)} identical notes, max logit error {max_error:.8f}, "
      f"512-event cache overflow hidden error {overflow_error:.8f}")
