import {
  arrange,
  progression,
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
  a.chords = progression(a.style, a.seed);
  return rankBand(
    audition(a, taste, parent, mate).map((cell) => {
      const part = structuredClone(a);
      part.cell = cell;
      part.notes[0] = rhythm(part, cell);
      part.motif = hook(part);
      for (let i of order.slice(1)) generate(part, i);
      return part;
    }),
  );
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

// Compare sounding notes after transposition, articulation and humanization.
// Ignore inactive parts. A dissonant passing note is fine; sustained clashes
// on structural accents carry more weight than short off-beat notes.
export function assess(s: Section) {
  const len = bar(s.meter);
  const guitar = s.notes[0].filter((x) => x.a !== "fifth");
  const lead = s.on[5] && s.notes[5].length ? s.notes[5] : guitar;
  const kicks = new Set(
    (s.on[3] ? s.notes[3] : [])
      .filter((n) => n.n === 36)
      .map((n) => Math.round(n.t / 60)),
  );
  const accents = guitar.filter((n) => n.v >= 85);
  const sync =
    accents.filter((n) => kicks.has(Math.round(n.t / 60))).length /
    Math.max(1, accents.length);
  const byBeat = new Map<number, number[]>();
  for (const [i, track] of s.notes.entries()) {
    if (!s.on[i] || i === 3 || i === 8) continue;
    for (const n of track) {
      if (n.d < 100) continue;
      for (
        let beat = Math.ceil((n.t - 24) / 480);
        beat * 480 < n.t + n.d - 40;
        beat++
      ) {
        if (!byBeat.has(beat)) byBeat.set(beat, []);
        byBeat.get(beat).push(n.n);
      }
    }
  }
  let clashes = 0;
  for (const group of byBeat.values()) {
    if (
      group.some((n, i) =>
        group.slice(i + 1).some((m) => [1, 11].includes(Math.abs(n - m) % 12)),
      )
    )
      clashes++;
  }
  const attacks = new Set(guitar.map((x) => Math.round(x.t / 60)));
  const call = guitar.filter((x) => x.t < len);
  const recall =
    call.filter((x) => attacks.has(Math.round((x.t + len) / 60))).length /
    Math.max(1, call.length);
  const peak = lead.reduce((a, b) => (a.n > b.n ? a : b), lead[0]);
  const final = lead.at(-1);
  const resolved = final && [0, 7].includes((final.n - s.key + 12) % 12);
  const tense = [
    "Death Metal",
    "Technical Metal",
    "Experimental",
    "Black Metal",
  ].includes(s.style);
  const collision =
    s.on[6] && s.on[5]
      ? s.notes[5].filter((n) =>
          s.notes[6].some((v) => v.t < n.t + n.d && n.t < v.t + v.d),
        ).length / Math.max(1, s.notes[5].length)
      : 0;
  const crowd =
    [...byBeat.values()].filter((notes) => notes.length > 6).length /
    Math.max(1, byBeat.size);
  const score =
    -14 * collision -
    9 * crowd +
    0.76 * s.cell.score +
    6 * sync +
    5 * recall +
    (resolved ? 4 : 0) +
    (peak && peak.t > len * s.bars * 0.45 && peak.t < len * s.bars * 0.95
      ? 3
      : 0) +
    6 -
    ((tense ? 4 : 12) * clashes) / Math.max(1, byBeat.size);
  return Math.round(clamp(score, 0, 100));
}
export function rankBand(parts: Section[]) {
  for (const part of parts) part.cell.score = assess(part);
  return parts.sort((a, b) => b.cell.score - a.cell.score);
}
