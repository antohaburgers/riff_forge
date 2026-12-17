import * as ort from "onnxruntime-web/all";
import wasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.wasm?url";
import moduleUrl from "onnxruntime-web/ort-wasm-simd-threaded.jsep.mjs?url";
import { sampler, type Event } from "./events";

export type Backend = "auto" | "wasm" | "webgpu";
export type Settings = {
  prompt: Event[];
  base: string;
  graphs?: string[];
  guitarProgram?: number;
  count: number;
  temperature: number;
  topP: number;
  seed: number;
  backend: Backend;
};

const WEIGHTS = "https://huggingface.co/dennis-xavier/MidiGen/resolve/de59341699a682b22bd15de100b825b97ce9382d/model.safetensors";
const SIZE = 209181456;
const WEIGHT_CACHE = "midigen-weights-v1";
const fields = ["time", "track", "instrument", "pitch", "duration"] as const;

ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {
  wasm: new URL(wasmUrl, self.location.href).href,
  mjs: new URL(moduleUrl, self.location.href).href,
};

let loaded: {
  decoder: ort.InferenceSession;
  heads: ort.InferenceSession;
  backend: "webgpu" | "wasm";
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
  const bytes = new ArrayBuffer(SIZE);
  const target = new Uint8Array(bytes);
  const reader = response.body?.getReader();
  let received = 0;
  let lastReport = 0;
  if (reader) {
    try {
      for (;;) {
        const result = await reader.read();
        if (result.done) break;
        if (received + result.value.length > SIZE) throw Error("Некорректный размер весов.");
        target.set(result.value, received);
        received += result.value.length;
        if (performance.now() - lastReport >= 200) {
          status(`Скачиваю MidiGen · ${Math.floor(received / 1000000)} / 209 МБ`);
          lastReport = performance.now();
        }
      }
    } finally {
      await reader.cancel().catch(() => {});
      reader.releaseLock();
    }
  } else {
    const buffer = await response.arrayBuffer();
    received = buffer.byteLength;
    if (received === SIZE) target.set(new Uint8Array(buffer));
  }
  if (received !== SIZE) throw Error("Получен неполный файл весов MidiGen.");
  const saved = await cache?.put(WEIGHTS, new Response(bytes)).then(() => true, () => false) ?? false;
  return { bytes, saved };
}

async function load(request: Backend, graphUrls: string[], status: (text: string) => void) {
  if (loaded && (request === "auto" || loaded.backend === request)) return loaded;
  if (loaded) {
    await loaded.decoder.release();
    await loaded.heads.release();
    loaded = undefined;
  }
  const { bytes, saved } = await weightBytes(status);
  const externalData = [{ path: "model.safetensors", data: bytes }];
  const gpu = (navigator as Navigator & { gpu?: unknown }).gpu;
  const candidates = request === "auto" ? (gpu ? ["webgpu", "wasm"] : ["wasm"]) : [request];
  if (request === "webgpu" && !gpu) throw Error("WebGPU недоступен в этом браузере.");
  for (const backend of candidates as ("webgpu" | "wasm")[]) {
    status(`Инициализирую модель · ${backend.toUpperCase()}`);
    let decoder: ort.InferenceSession | undefined;
    try {
      decoder = await ort.InferenceSession.create(graphUrls[0], {
        externalData, executionProviders: backend === "webgpu" ? ["webgpu", "wasm"] : ["wasm"],
      });
      if (backend === "webgpu") await checkWebGpu(decoder);
      const heads = await ort.InferenceSession.create(graphUrls[1], {
        externalData, executionProviders: ["wasm"],
      });
      loaded = { decoder, heads, backend, cached: saved };
      return loaded;
    } catch (error) {
      await decoder?.release();
      if (backend === candidates.at(-1)) throw error;
      status("WebGPU не загрузился, пробую WASM");
    }
  }
  throw Error("Нет доступного движка ONNX.");
}

function integers(values: number[], dims: number[]) {
  return new ort.Tensor("int64", BigInt64Array.from(values, value => BigInt(value)), dims);
}

function emptyCache(): ort.Tensor {
  return new ort.Tensor("float32", new Float32Array(0), [16, 2, 1, 8, 0, 64]);
}

async function checkWebGpu(decoder: ort.InferenceSession) {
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
  let hidden: ort.Tensor | undefined;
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
            event[field] = pick(logits);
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
