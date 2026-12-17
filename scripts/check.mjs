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

// Compare like-for-like: one seed, meter, tempo, bank, and no song corpus.
import { newLab, shortlist, fromRiff, vote } from "../src/lab.ts";
const neutral = { count: 0, weight: [] };
const lab = newLab(section("Thrash Metal"), 15486);
const choices = shortlist(lab, neutral);
assert.equal(choices.length, 3);
assert.deepEqual(choices, await ask({ lab, taste: neutral }));
const [original, other] = choices;
const [child] = shortlist(lab, neutral, original.cell, other.cell);
assert.deepEqual(child.cell.pos, original.cell.pos);
assert.deepEqual(
  child.cell.steps,
  original.cell.pos.map(
    (_, j) =>
      other.cell.steps[
        Math.floor((j * other.cell.steps.length) / original.cell.pos.length)
      ],
  ),
);
const song = fromRiff(original, 150, "");
const generated = await ask({ list: song.sections, ids: order });
const verse = generated.find((a) => a.kind === "Verse");
assert(verse.locked[0]);
assert.deepEqual(verse.notes[0], original.notes[0]);
assert.deepEqual(
  generated.filter((a) => a.kind === "Chorus").map((a) => a.notes[0])[0],
  generated.filter((a) => a.kind === "Chorus")[1].notes[0],
);
assert.notDeepEqual(
  vote(neutral, original.cell, 1).weight,
  vote(neutral, original.cell, -1).weight,
);
const counts = (style) =>
  Array.from(
    { length: 12 },
    (_, k) =>
      shortlist(newLab(section(style), 100 + k), neutral)[0].cell.pos.length,
  ).reduce((a, b) => a + b) / 12;
assert(counts("Thrash Metal") > counts("Doom Metal") * 2);
assert(counts("Black Metal") > counts("Djent"));
console.log("Lab ranking, crossover, genre density and song anchor OK");

const choruses = new Set(
  Object.keys(styles).map((style) =>
    section(style, 42, "Chorus").chords.join(","),
  ),
);
assert(choruses.size >= 8);
let displaced = 0;
for (let seed = 1; seed <= 12; seed++) {
  const [groove] = shortlist(newLab(section("Djent"), seed), neutral);
  for (let b = 0; b < 4; b++) {
    const t = b * 1920;
    if (groove.notes[0].some((x) => Math.abs(x.t - t) < 25)) continue;
    displaced++;
    assert(!groove.notes[3].some((x) => x.n === 36 && Math.abs(x.t - t) < 25));
  }
  for (const name of ["Power Metal", "Melodic Death Metal"]) {
    const [s] = shortlist(newLab(section(name), seed), neutral);
    const pedal = s.notes[0].filter((x) => x.a === "mute");
    assert(pedal.length && pedal.every((x) => x.n === 38));
    assert(s.notes[0].some((x) => x.a === "open" && x.n > 38));
    assert(s.notes[2].length > 0);
  }
}
assert(displaced > 0);
console.log("Chord families, pedal tones and displaced kicks OK");
import { harmonize, melodyPath, phrase } from "../src/theory.ts";
const triads = [
  [62, 65, 69],
  [58, 62, 65],
  [65, 69, 72],
  [60, 64, 67],
  [60, 62, 64],
];
const voices = harmonize(triads);
const classes = (v) => v.map((n) => n % 12).sort((a, b) => a - b);
assert.deepEqual(voices.map(classes), triads.map(classes));
assert.deepEqual(
  phrase("Folk Metal", 2, 0, 1920, 480, [60, 61, 62, 63, 64]).map((x) => x.t),
  [0, 160, 320, 480, 960],
);
assert.deepEqual(
  melodyPath([
    { want: 60, choices: [60] },
    { want: 67, choices: [62, 67] },
    { want: 60, choices: [60] },
  ]),
  [60, 62, 60],
);
const solo = section("Progressive Metal", 100, "Solo");
const [full] = await ask({ list: [structuredClone(solo)], ids: order });
const saved = structuredClone(full.notes);
full.rev[5]++;
const [edit] = await ask({ list: [full], ids: [5] });
for (const i of order) if (i !== 5) assert.deepEqual(edit.notes[i], saved[i]);
assert.notDeepEqual(edit.notes[5], saved[5]);
console.log(
  "Tonal voicings, melodic path, Scribbletune timing and independent regeneration OK",
);
import { groupGrid, roots, theme } from "../src/catalog.ts";
assert.deepEqual(
  groupGrid("x--x-", 120, 0, 1320).map((e) => e.t),
  [0, 360, 600, 960, 1200],
);
assert.deepEqual(roots("Minor", "chorus", "Power Metal"), [5, 6, 0, 0]);
assert(theme("Folk Metal", 42).degrees.length >= 3);
const empty = section();
const mix = project("live").mix;
assert(
  (await ask({ s: empty, mix, sparse: true })).every((a) => a.length === 0),
);
const [single] = await ask({ list: [empty], ids: [0] });
assert(single.notes[0].length && single.notes.slice(1).every((n) => !n.length));
const partial = await ask({ s: single, mix, only: 0 });
assert(
  partial[0].some((x) => x !== 0) && partial.slice(1).every((a) => !a.length),
);
const [withKit] = await ask({ list: [structuredClone(single)], ids: [3] });
assert.deepEqual(withKit.notes[0], single.notes[0]);
assert(withKit.notes[3].length > 0);
console.log("Empty project, sparse PCM, single guitar, drum addition OK");
import data from "../src/knowledge-data.ts";
import {
  harmonyBook,
  modalTriad,
  answer,
  performance,
  approach,
} from "../src/knowledge.ts";
assert.equal(
  data.transitions.flat().reduce((x, y) => x + y),
  422,
);
assert.equal(data.major.length + data.minor.length, 88);
assert.equal(Object.values(data.grooves).flat().length, 87);
assert.deepEqual(modalTriad(60, [62, 63, 65, 66, 68]), [60, 63, 66]);
assert.equal(approach(40, 36, [36, 38, 40, 41], false), 38);
assert.deepEqual(
  answer(0, 1920, [60, 62, 64, 65, 67, 69]).map((x) => x.d),
  data.pools[0].map((d) => 120 * d),
);
const catalogueSong = arrange("Folk Metal", 154, 150, 15486);
const chorus = catalogueSong.filter((s) => s.kind === "Chorus");
assert.deepEqual(chorus[0].chords, chorus[1].chords);
const expected = harmonyBook(false, 15486 + 3 * 733, true);
assert.deepEqual(chorus[0].chords.slice(0, 3), expected.slice(0, 3));
const rows = structuredClone(data.transitions);
const before = Array.from({ length: 64 }, (_, i) =>
  harmonyBook(false, i, true).join(""),
);
data.transitions.forEach((row) => row.fill(0));
assert(before.some((v, i) => harmonyBook(false, i, true).join("") !== v));
data.transitions = rows;
for (let kit = 0; kit < 9; kit++) {
  const part = section("Progressive Rock", 1212);
  part.mode[3] = kit;
  part.params[3][10] = 0;
  const hits = performance(part, 0, [], false);
  assert(hits.length);
  if (kit === 8) assert(hits.some((h) => h.n === 51 && h.v === 90));
  const [result] = await ask({ list: [part], ids: [3] });
  for (const { step, n } of hits)
    assert(result.notes[3].some((x) => x.t === step * 120 && x.n === n));
  assert(
    result.notes[3].every(
      (n) => n.t >= 0 && n.d >= 1 && n.t + n.d <= ticks(part),
    ),
  );
}
console.log(
  "ChoCo weighting, progressions, MIDI pools, groove hits in worker, EAR, modal triads OK",
);
