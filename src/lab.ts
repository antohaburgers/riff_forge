import {
  arrange,
  section,
  project,
  generate,
  order,
  type Section,
  type Project,
  bar,
  clamp,
} from "./music.ts";
import { audition, contour, rhythm, type Taste, type Cell } from "./phrases.ts";

export function newLab(from: Section, seed: number) {
  const a = section(from.style, seed, "Verse");
  Object.assign(a, {
    bpm: from.bpm,
    key: from.key,
    scale: from.scale,
    blend: from.blend,
    meter: from.meter,
    tuning: from.tuning,
    mood: from.mood || "По жанру",
    catchiness: from.catchiness ?? 76,
  });
  if ((bar(a.meter) * a.bars * 60) / 480 / a.bpm > 90) a.meter = "4/4";
  return a;
}
export function shortlist(
  settings: Section,
  taste: Taste,
  parent?: Cell,
  mate?: Cell,
) {
  const a = structuredClone(settings);
  a.motif = contour(a.style, a.seed, a.mood);
  a.chords = [
    0,
    0,
    ["Djent", "Groove Metal", "Industrial Metal"].includes(a.style) ? 0 : 5,
    6,
  ];
  return audition(a, taste, parent, mate).map((cell) => {
    const part = structuredClone(a);
    part.cell = cell;
    part.notes[0] = rhythm(part, cell);
    part.motif = hook(part);
    for (let i of order.slice(1)) generate(part, i);
    return part;
  });
}
function hook(a: Section) {
  const shape = a.cell.steps.filter((v, j, arr) => j === 0 || v !== arr[j - 1]);
  return Array.from({ length: 8 }, (_, j) => shape[j] ?? a.motif[j]);
}
export function vote(taste: Taste, cell: Cell, direction: number) {
  return {
    weight: cell.features.map((v, i) =>
      clamp((taste.weight[i] ?? 0) * 0.95 + direction * (v - 0.4), -2, 2),
    ),
    count: taste.count + 1,
  };
}
export function fromRiff(a: Section, seconds: number, lyrics: string): Project {
  const q = project("Riff " + a.seed);
  q.seed = a.seed;
  q.mix[4].program = [89, 48, 4, 81, 18, 87, 11, 110, 52, 0][a.mode[4]];
  q.sections = arrange(
    a.style,
    a.bpm,
    seconds,
    a.seed,
    a.blend,
    lyrics,
    a.key,
    a.scale,
    a.meter,
  );
  let first = true;
  for (let s of q.sections) {
    Object.assign(s, {
      mood: a.mood,
      catchiness: a.catchiness,
      motif: a.motif.slice(),
      tuning: a.tuning,
      params: structuredClone(a.params),
    });
    if (s.kind !== "Verse" && s.kind !== "Custom") continue;
    s.chords = a.chords.slice();
    if (first) {
      s.bars = a.bars;
      s.notes[0] = structuredClone(a.notes[0]);
      s.cell = structuredClone(a.cell);
      s.locked[0] = true;
      first = false;
    } else {
      s.cell = audition(s, undefined, a.cell)[0];
      s.notes[0] = rhythm(s, s.cell);
      s.locked[0] = true;
    }
  }
  return q;
}
