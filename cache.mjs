import fs from "node:fs";
import crypto from "node:crypto";

const files = fs.readdirSync("dist", { recursive: true })
  .filter(file => fs.statSync("dist/" + file).isFile())
  .sort();
const hash = crypto.createHash("sha256");
for (const file of files) hash.update(fs.readFileSync("dist/" + file));
const key = "riff-forge-" + hash.digest("hex").slice(0, 12);
const optional = files.filter(file => /\/(?:worker-|ort-wasm-)|\.onnx$/.test(file));
const shell = files.filter(file => !optional.includes(file));
fs.writeFileSync("dist/sw.js", `
const key = ${JSON.stringify(key)};
const shell = ${JSON.stringify(shell)};
const optional = new Set(${JSON.stringify(optional)});
self.addEventListener("install", event => event.waitUntil((async () => {
  const cache = await caches.open(key);
  await cache.addAll(shell.map(file => new Request(new URL(file, self.registration.scope), {cache: "reload"})));
  await self.skipWaiting();
})()));
self.addEventListener("activate", event => event.waitUntil((async () => {
  const previous = (await caches.keys()).filter(name => name.startsWith("riff-forge-") && name !== key);
  await Promise.all(previous.slice(0, -1).map(name => caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener("fetch", event => {
  const request = event.request;
  const scope = self.registration.scope;
  if (request.method !== "GET" || !request.url.startsWith(scope)) return;
  const file = new URL(request.url).pathname.slice(new URL(scope).pathname.length);
  if (file.startsWith("midigen/")) return;
  event.respondWith((async () => {
    const cache = await caches.open(file.startsWith("assets/midigen-v3-") ? "midigen-model-v3-int8" : key);
    if (request.mode === "navigate" && (file === "" || file === "index.html"))
      return (await cache.match(new URL("index.html", scope))) || fetch(request);
    const hit = await cache.match(request, {ignoreSearch: true});
    if (hit) return hit;
    // An open tab may still need a hashed asset from its build before it reloads.
    if (file.startsWith("assets/")) {
      const old = await caches.match(request, {ignoreSearch: true});
      if (old) {
        if (optional.has(file)) {
          try { await cache.put(request, old.clone()); } catch {}
        }
        return old;
      }
    }
    const response = await fetch(request);
    if (response.ok && optional.has(file)) {
      try { await cache.put(request, response.clone()); } catch {}
    }
    return response;
  })());
});
`);
