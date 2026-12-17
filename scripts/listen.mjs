import { arrange, project, order, duration } from "../src/music.ts";
import { midi, level } from "../src/files.ts";
import { readFile, writeFile, appendFile, readdir } from "node:fs/promises";
import { execFileSync } from "node:child_process";
globalThis.self = globalThis;
globalThis.fetch = async (url) => new Response(await readFile(new URL(url)));
const [dir, out] = process.argv.slice(2);
await import(
  dir +
    "/assets/" +
    (await readdir(dir + "/assets")).find((f) => f.startsWith("render-"))
);
function ask(q) {
  return new Promise((ok, no) => {
    self.postMessage = ({ result, error }) =>
      error ? no(Error(error)) : ok(result);
    self.onmessage({ data: q });
  });
}
await ask({ base: "file://" + dir + "/" });
for (const [i, style] of [
  "Progressive Metal",
  "Melodic Death Metal",
  "Folk Metal",
  "Thrash Metal",
  "Progressive Metal",
].entries()) {
  const p = project(style),
    path =
      out +
      "-" +
      (i + 1) +
      "-" +
      style.replaceAll(" ", "") +
      (i === 4 ? "Folk" : "");
  p.sections = await ask({
    list: arrange(style, 154, 150, 15486, i === 4 ? "Folk Metal" : ""),
    ids: order,
  });
  await writeFile(path + ".mid", new Uint8Array(await midi(p).arrayBuffer()));
  await writeFile(path + ".raw", "");
  for (const s of p.sections) {
    const data = await ask({ s, mix: p.mix }),
      buf = new Float32Array(data[0].length * 2);
    data.forEach((v, j) => {
      if (!s.on[j]) return;
      const pan = ((p.mix[j].pan + 100) * Math.PI) / 400,
        g = (level(p, j) * p.master) / 100;
      for (let k = 0; k < v.length; k++) {
        buf[k * 2] += v[k] * g * Math.cos(pan);
        buf[k * 2 + 1] += v[k] * g * Math.sin(pan);
      }
    });
    await appendFile(path + ".raw", new Uint8Array(buf.map(Math.tanh).buffer));
    console.log(
      i,
      s.kind,
      duration(s).toFixed(2),
      s.motif.join(","),
      s.notes.map((n, j) => (s.on[j] ? n.length : 0)).join(","),
    );
  }
  execFileSync("ffmpeg", [
    "-loglevel",
    "error",
    "-y",
    "-f",
    "f32le",
    "-ar",
    "32000",
    "-ac",
    "2",
    "-i",
    path + ".raw",
    "-b:a",
    "160k",
    path + ".mp3",
  ]);
}
