"""Build a smaller CPU decoder from the pinned MidiGen checkpoint."""
import hashlib
import shutil
import sys
import tempfile
from pathlib import Path

import onnx
import onnxruntime as ort
from onnxconverter_common.float16 import convert_float_to_float16
from onnxruntime.quantization import QuantType, quantize_dynamic

source, output = map(Path, sys.argv[1:])
with source.open("rb") as weights:
    digest = hashlib.file_digest(weights, "sha256").hexdigest()
if digest != "f48ce8b30f47880d3cbcc78c6b0b75a56744662a680b2b8e85282fd3935039c1":
    raise ValueError("Unexpected MidiGen checkpoint")
output.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    shutil.copyfile(source, root / "model.safetensors")
    for name in ("decoder", "heads"):
        shutil.copyfile(Path("scripts/midigen/assets") / f"{name}.onnx", root / f"{name}.onnx")
        # Fold the exported Transpose nodes so MatMul sees constant weights.
        folded = root / f"{name}-folded.onnx"
        options = ort.SessionOptions()
        options.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
        options.optimized_model_filepath = str(folded)
        options.intra_op_num_threads = 2
        ort.InferenceSession(str(root / f"{name}.onnx"), options, providers=["CPUExecutionProvider"])
        target = output / f"midigen-v3-{name}-int8.onnx"
        quantize_dynamic(folded, target,
                         op_types_to_quantize=["MatMul"], weight_type=QuantType.QInt8,
                         extra_options={"MatMulConstBOnly": True})
        if name == "decoder" and target.stat().st_size > 65_000_000:
            raise ValueError("Decoder did not quantize to the expected size")

        if name == "decoder":
            fp16 = convert_float_to_float16(onnx.load(folded), keep_io_types=True)
            # The converter changes inferred value types but leaves existing Cast targets behind.
            types = {value.name: value.type.tensor_type.elem_type
                     for value in [*fp16.graph.value_info, *fp16.graph.output]}
            for node in fp16.graph.node:
                if node.op_type == "Cast" and types.get(node.output[0]) == onnx.TensorProto.FLOAT16:
                    next(attribute for attribute in node.attribute if attribute.name == "to").i = onnx.TensorProto.FLOAT16
            onnx.checker.check_model(fp16, full_check=True)
            onnx.save(fp16, output / "midigen-v3-decoder-fp16.onnx")
        else:
            shutil.copyfile(folded, output / "midigen-v3-heads-fp32.onnx")
