import fs from "node:fs";
import crypto from "node:crypto";
let files = fs
  .readdirSync("dist", { recursive: true })
  .filter((x) => fs.statSync("dist/" + x).isFile())
  .map((x) => "./" + x);
const hash = crypto.createHash("sha256");
for (let f of files) hash.update(fs.readFileSync("dist/" + f));
fs.writeFileSync(
  "dist/sw.js",
  `const key='riff-forge-${hash.digest("hex").slice(0, 12)}'
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(${JSON.stringify(["./", ...files])})))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('riff-forge-')&&k!==key).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{if(e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true})).then(x=>x||fetch(e.request)))}`,
);
