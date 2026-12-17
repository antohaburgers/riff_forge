import { generate, type Settings } from "./inference";

let busy = false;
let cancelled = false;

self.onmessage = async ({ data }: MessageEvent<Settings | "stop">) => {
  if (data === "stop") {
    cancelled = true;
    return;
  }
  if (busy) return;
  busy = true;
  cancelled = false;
  try {
    const stats = await generate(data, () => cancelled,
      text => self.postMessage({ type: "status", text }),
      event => self.postMessage({ type: "note", event }));
    self.postMessage({ type: "done", stats, cancelled });
  } catch (error) {
    self.postMessage({ type: "error", text: String(error) });
  } finally {
    busy = false;
  }
};
