import fs from "node:fs";
import { createHash } from "node:crypto";

const root = "dist/midigen";
fs.copyFileSync("NOTICES.txt", `${root}/RIFF-FORGE-NOTICES.txt`);
const files = fs.readdirSync(root, { recursive: true }).filter(file => fs.statSync(`${root}/${file}`).isFile());
const hash = createHash("sha256");
for (const file of files) hash.update(fs.readFileSync(`${root}/${file}`));
const name = `midigen-shell-${hash.digest("hex").slice(0, 12)}`;
fs.writeFileSync(`${root}/sw.js`, `
const name = ${JSON.stringify(name)};
self.addEventListener("install", event => event.waitUntil(
  caches.open(name).then(cache => cache.addAll(${JSON.stringify(files.map(file => `./${file}`))}))
));
self.addEventListener("activate", event => event.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("midigen-shell-") && key !== name)
    .map(key => caches.delete(key)))).then(() => self.clients.claim())
));
self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  const key = request.mode === "navigate" ? new URL("./index.html", self.registration.scope) : request;
  event.respondWith(caches.open(name).then(cache => cache.match(key)).then(hit => hit || fetch(request)));
});
`);
