import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import {
  arrange,
  generate,
  project,
  section,
  styles,
  order,
  ticks,
  duration,
} from "../src/music.ts";
for (const style of Object.keys(styles)) {
  const make = () => {
    let s = section(style, 128);
    s.meter = "7/8";
    for (let i of order) generate(s, i);
    return s;
  };
  const s = make();
  assert.deepEqual(s, make());
  assert(s.notes[0].length && s.notes[2].length && s.notes[3].length);
  for (let n of s.notes.flat())
    assert(
      n.t >= 0 && n.d >= 1 && n.t + n.d <= ticks(s) && n.n >= 0 && n.n <= 127,
    );
  const old = structuredClone(s.notes[0]);
  s.locked[0] = true;
  s.rev[0]++;
  generate(s, 0);
  assert.deepEqual(s.notes[0], old);
  const song = arrange(style, 154, 600, 128);
  assert(Math.abs(song.reduce((a, b) => a + duration(b), 0) - 600) < 15);
}
// Exercise the actual production worker twice, including the same SoundFont across sections.
globalThis.self = globalThis;
globalThis.fetch = async (url) => new Response(await readFile(new URL(url)));
const files = await import("node:fs/promises");
const name = (await files.readdir("dist/assets")).find((f) =>
  f.startsWith("render-"),
);
await import("../dist/assets/" + name);
function ask(q) {
  return new Promise((ok, no) => {
    self.postMessage = ({ result, error }) =>
      error ? no(Error(error)) : ok(result);
    self.onmessage({ data: q });
  });
}
const presets = await ask({ base: new URL("../dist/", import.meta.url).href });
assert.equal(new Set(presets.filter((t) => !t[2]).map((t) => t[0])).size, 128);
for (let [lang, lyrics, meter, bpm] of [
  ["RU", "Све́т над льдом", "4/4", 154],
  ["EN", "Time to rise", "5/4", 180],
]) {
  let a = Object.assign(section(), { lyrics, lang, meter, bpm, bars: 1 });
  a.on.fill(true);
  let [s] = await ask({ ids: order, list: [a] });
  const pcm = await ask({ s, mix: project("test").mix });
  let rms = pcm.map((a) =>
    Math.sqrt(a.reduce((sum, v) => sum + v * v, 0) / a.length),
  );
  console.log(
    lang,
    meter,
    bpm,
    rms.map((v) => v.toFixed(4)),
  );
  assert(
    pcm.every((track) => track.length === Math.round(duration(s) * 32000)),
  );
  assert(rms.every((x) => Number.isFinite(x) && x > 0.0001));
}
