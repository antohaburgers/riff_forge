import type * as Ort from "onnxruntime-web";
import cpuWasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";
import cpuModuleUrl from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
let ort: typeof Ort;
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.wasm?url";
import moduleUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.mjs?url";
import { sampler, type Event } from "./events";

export type Backend = "auto" | "wasm" | "webgpu" | "gpufp16" | "int8";
export type Settings = {
  prompt: Event[];
  base: string;
  graphs?: string[];
  guitarProgram?: number;
  count: number;
  minNotes?: number;
  temperature: number;
  topP: number;
  seed: number;
  backend: Backend;
};

const WEIGHTS = "https://huggingface.co/dennis-xavier/MidiGen/resolve/de59341699a682b22bd15de100b825b97ce9382d/model.safetensors";
const SIZE = 209181456;
const WEIGHT_CACHE = "midigen-weights-v1";
const fields = ["time", "track", "instrument", "pitch", "duration"] as const;


let loaded: {
  decoder: Ort.InferenceSession;
  heads: Ort.InferenceSession;
  backend: Exclude<Backend, "auto">;
  cached: boolean;
} | undefined;

async function weightBytes(status: (text: string) => void) {
  const cache = await caches.open(WEIGHT_CACHE).catch(() => undefined);
  const cached = await cache?.match(WEIGHTS);
  if (cached) {
    const bytes = await cached.arrayBuffer();
    if (bytes.byteLength === SIZE) return { bytes, saved: true };
    await cache?.delete(WEIGHTS);
  }
  status("Скачиваю исходные веса MidiGen · 209 МБ");
  const response = await fetch(WEIGHTS);
  if (!response.ok) throw Error(`Загрузка весов: HTTP ${response.status}`);
  let received = 0;
  let lastReport = 0;
  const body = response.body?.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      received += chunk.length;
      if (received > SIZE) throw Error("Некорректный размер весов.");
      if (performance.now() - lastReport >= 200) {
        status(`Скачиваю MidiGen · ${Math.floor(received / 1000000)} / 209 МБ`);
        lastReport = performance.now();
      }
      controller.enqueue(chunk);
    },
    flush() {
      if (received !== SIZE) throw Error("Получен неполный файл весов MidiGen.");
    },
  }));
  let incoming = body ? new Response(body) : response;
  let saved = false;
  if (cache && body) {
    await cache.put(WEIGHTS, incoming);
    incoming = (await cache.match(WEIGHTS))!;
    saved = true;
  }
  const bytes = await incoming.arrayBuffer();
  if (bytes.byteLength !== SIZE) {
    if (saved) await cache?.delete(WEIGHTS);
    throw Error("Получен неполный файл весов MidiGen.");
  }
  return { bytes, saved };
}

async function load(request: Backend, graphUrls: string[], status: (text: string) => void) {
  if (loaded && (request === "auto" || loaded.backend === request)) return loaded;
  if (loaded) {
    await loaded.decoder.release();
    await loaded.heads.release();
    loaded = undefined;
  }
  let weights: Awaited<ReturnType<typeof weightBytes>> | undefined;
  const gpu = (navigator as Navigator & { gpu?: { requestAdapter(): Promise<{ features: ReadonlySet<string> } | null> } }).gpu;
  const adapter = request !== "wasm" && request !== "int8" ? await gpu?.requestAdapter().catch(() => null) : null;
  const candidates: Exclude<Backend, "auto">[] = request === "auto" ? (adapter ? ["webgpu", "int8"] : ["int8"]) : [request];
  if (request === "gpufp16" && !adapter?.features.has("shader-f16"))
    throw Error("WebGPU shader-f16 недоступен в этом браузере. Выберите CPU INT8.");
  if (request === "webgpu" && !adapter) throw Error("WebGPU недоступен в этом браузере.");
  for (const backend of candidates) {
    const label = backend === "gpufp16" ? "GPU FP16 · декодер ≈104 МБ" : backend.toUpperCase();
    status(`Инициализирую модель · ${label}`);
    let decoder: Ort.InferenceSession | undefined;
    try {
      const fp16 = backend === "gpufp16";
      const webgpu = backend === "webgpu" || fp16;
      ort = webgpu ? await import("onnxruntime-web/all") : await import("onnxruntime-web/wasm");
      ort.env.wasm.numThreads = 1;
      ort.env.wasm.wasmPaths = {
        wasm: new URL(webgpu ? wasmUrl : cpuWasmUrl, self.location.href).href,
        mjs: new URL(webgpu ? moduleUrl : cpuModuleUrl, self.location.href).href,
      };
      const compact = backend === "int8" || fp16;
      if (compact) weights = undefined;
      else weights ??= await weightBytes(status);
      const externalData = weights ? [{ path: "model.safetensors", data: weights.bytes }] : undefined;
      const compactGraph = (name: string, format: string) => new URL(`../assets/midigen-v3-${name}-${format}.onnx`, new URL(graphUrls[0]).pathname.includes("/midigen/") ? new URL("../", graphUrls[0]).href : graphUrls[0]).href;
      decoder = await ort.InferenceSession.create(compact ? compactGraph("decoder", fp16 ? "fp16" : "int8") : graphUrls[0], {
        externalData, executionProviders: webgpu ? ["webgpu", "wasm"] : ["wasm"],
        preferredOutputLocation: fp16 ? { present: "gpu-buffer" } : undefined,
      });
      if (webgpu) await checkWebGpu(decoder, fp16);
      const heads = await ort.InferenceSession.create(compact ? compactGraph("heads", fp16 ? "fp32" : "int8") : graphUrls[1], {
        externalData, executionProviders: ["wasm"],
      });
      loaded = { decoder, heads, backend, cached: compact || Boolean(weights?.saved) };
      return loaded;
    } catch (error) {
      await decoder?.release();
      if (backend === candidates.at(-1)) throw error;
      status(`WebGPU: ${String(error)}. Пробую CPU INT8.`);
    }
  }
  throw Error("Нет доступного движка ONNX.");
}

function integers(values: number[], dims: number[]) {
  return new ort.Tensor("int64", BigInt64Array.from(values, value => BigInt(value)), dims);
}

function emptyCache(): Ort.Tensor {
  return new ort.Tensor("float32", new Float32Array(0), [16, 2, 1, 8, 0, 64]);
}

async function checkWebGpu(decoder: Ort.InferenceSession, gpuCache = false) {
  const device = await ort.env.webgpu.device as {
    pushErrorScope(type: "validation"): void;
    popErrorScope(): Promise<{ message: string } | null>;
  } | undefined;
  if (!device) throw Error("WebGPU не предоставил устройство.");
  device.pushErrorScope("validation");
  const event = integers([0, 0, 30, 52, 14], [1, 1, 5]);
  const position = integers([0], [1]);
  const cache = emptyCache();
  try {
    const { hidden, present } = await decoder.run({ event, position, cache });
    try {
      if (gpuCache && present.location !== "gpu-buffer")
        throw Error("WebGPU не разместил KV-кеш на GPU.");
      const values = await hidden.getData() as Float32Array;
      if (!values.every(Number.isFinite) || !values.some(value => value !== 0))
        throw Error("WebGPU вернул некорректный результат.");
    } finally {
      hidden.dispose();
      present.dispose();
    }
  } finally {
    event.dispose();
    position.dispose();
    cache.dispose();
    const error = await device.popErrorScope();
    if (error) throw Error(`WebGPU: ${error.message}`);
  }
}

export async function generate(
  settings: Settings,
  stopped: () => boolean,
  status: (text: string) => void,
  progress: (event: Event) => void,
  trace?: (logits: Float32Array, field: number, note: number) => void,
) {
  const loadStart = performance.now();
  const reused = loaded && (settings.backend === "auto" || loaded.backend === settings.backend);
  const graphs = settings.graphs ?? ["decoder.onnx", "heads.onnx"].map(name => new URL(name, settings.base).href);
  const model = await load(settings.backend, graphs, status);
  const loadMs = reused ? 0 : performance.now() - loadStart;
  const start = performance.now();
  const pick = sampler(settings.seed, settings.temperature, settings.topP);
  let cache = emptyCache();
  let hidden: Ort.Tensor | undefined;
  let pos = 0;
  let count = 0;
  let ended = false;

  async function step(event: Event) {
    const token = integers(event, [1, 1, 5]);
    const position = integers([pos++], [1]);
    try {
      const next = await model.decoder.run({ event: token, position, cache });
      cache.dispose();
      hidden?.dispose();
      cache = next.present;
      hidden = next.hidden;
    } finally {
      token.dispose();
      position.dispose();
    }
  }

  try {
    status("Продолжаю мотив");
    for (const event of settings.prompt) {
      if (stopped()) break;
      await step(event);
    }
    while (count < settings.count && !stopped() && hidden) {
      const selectedFields = [0, 0, 0, 0];
      const event: Event = [0, 0, 0, 0, 0];
      for (let field = 0; field < fields.length; field++) {
        if (settings.guitarProgram !== undefined && (field === 1 || field === 2)) {
          event[field] = selectedFields[field] = field === 1 ? 0 : settings.guitarProgram;
          continue;
        }
        const chosen = integers(selectedFields, [1, 1, 4]);
        try {
          const name = fields[field];
          const outputs = await model.heads.run({ hidden, chosen }, [name]);
          try {
            const logits = outputs[name].data as Float32Array;
            trace?.(logits, field, count);
            event[field] = pick(field === 0 && count < (settings.minNotes ?? 0) ? logits.subarray(0, 140) : logits);
            if (field < selectedFields.length) selectedFields[field] = event[field];
          } finally {
            outputs[name].dispose();
          }
        } finally {
          chosen.dispose();
        }
        if (field === 0 && event[0] === 140) {
          ended = true;
          break;
        }
      }
      if (ended || stopped()) break;
      progress(event);
      count++;
      if (count < settings.count && !stopped()) await step(event);
      // Return to the worker event loop so it can receive Stop.
      await new Promise<void>(resolve => setTimeout(resolve, 0));
    }
    return { loadMs, generationMs: performance.now() - start, count, ended, backend: model.backend, cached: model.cached };
  } finally {
    cache.dispose();
    hidden?.dispose();
  }
}
