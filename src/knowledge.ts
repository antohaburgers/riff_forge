import data from "./knowledge-data.ts";
import type { Section, Note } from "./music.ts";

// Rank complete Drolez progressions by the pooled Playford transition counts.
// Smoothing keeps infrequent minor-mode movements available.
export function harmonyBook(major: boolean, seed: number, folk: boolean) {
  const pool = major ? data.major : data.minor;
  const candidates = pool.map((row, i) => {
    const steps = Array.from(row, Number);
    let score = 0;
    for (let k = 0; k < steps.length; k++) {
      const counts = data.transitions[steps[k]],
        next = steps[(k + 1) % steps.length];
      score += Math.log(
        (counts[next] + 2) / (counts.reduce((x, y) => x + y, 0) + 14),
      );
    }
    const noise =
      ((Math.imul(i + seed, 0x9e3779b1) ^ (Math.imul(seed, i + 13) * 31)) >>>
        0) /
      4294967296;
    return {
      steps,
      score:
        (score / steps.length) * (folk ? 1.45 : 0.8) -
        Math.log(-Math.log(Math.max(1e-10, noise))),
    };
  });
  candidates.sort((a, b) => b.score - a.score);
  return candidates[0].steps;
}

// modal-16 buildChordFromRoot on MIDI pitches. Preserve the three-voice
// contract of Tonal even for very sparse scales.
export function modalTriad(root: number, scale: number[]) {
  const notes = scale.filter((n) => n - root > 1 && n - root <= 14);
  const third = notes.find((n) => n - root >= 3 && n - root <= 5) ?? notes[0];
  const fifth =
    notes.find((n) => n - root >= 6 && n - root <= 9 && n > third) ??
    notes.find((n) => n > third && n < root + 12);
  return third && fifth ? [root, third, fifth] : [root, scale[1], scale[3]];
}

// Independent pitch search for an approach to a moving bass target.
// The musical technique is described in jazzSongEngine, no code imported.
export function approach(
  target: number,
  previous: number,
  scale: number[],
  chromatic: boolean,
) {
  const choices = [-2, -1, 1, 2]
    .map((d) => target + d)
    .filter((n) => n !== previous && n >= 23 && n <= 58);
  const cost = (n: number) =>
    Math.abs(n - previous) +
    Math.abs(n - target) * 0.8 +
    (chromatic ? 0 : scale.includes(n) ? 0 : 6);
  return choices.sort((a, b) => cost(a) - cost(b))[0] ?? target;
}

export function answer(seed: number, len: number, line: number[]) {
  const pool = data.pools[(seed >>> 0) % data.pools.length];
  let cursor = 0;
  return pool.map((part, j) => {
    const t = Math.round((cursor * len) / 16);
    cursor += part;
    return { t, d: Math.round((cursor * len) / 16) - t, n: line[j] };
  });
}

type Hit = { step: number; n: number; v: number; lag: number };
function decode(row: number[]) {
  const hits: Hit[] = [];
  for (let j = 1; j < row.length; j += 4)
    hits.push({ step: row[j], n: row[j + 1], v: row[j + 2], lag: row[j + 3] });
  return { tempo: row[0], hits };
}
const book = Object.fromEntries(
  Object.entries(data.grooves).map(([k, rows]) => [k, rows.map(decode)]),
);

// EAR-Drummer OstinatoRule: favour paired accents under repeated pitches.
// Normalize against eight pulse positions rather than raw note count.
function ostinato(hits: Hit[], riff: Note[]) {
  if (!riff.length) return 0;
  const mean = riff.reduce((v, n) => v + n.v, 0) / riff.length;
  const repeats = Math.max(
    0,
    1 - Math.max(1, new Set(riff.map((n) => n.n)).size - 3) / riff.length,
  );
  const bins = Array(8).fill(0);
  for (const h of hits) if (h.v > mean * 0.8) bins[h.step >> 1]++;
  return (repeats * bins.filter((v) => v >= 2).length) / 8;
}
export function performance(
  s: Section,
  b: number,
  riff: Note[],
  fill: boolean,
) {
  const kit = s.mode[3],
    dense = s.params[3][4] / 100;
  const genre =
    kit === 8
      ? "jazz"
      : kit === 4 || kit === 1 || kit === 2
        ? "punk"
        : kit === 3 || kit === 5 || kit === 7
          ? "funk"
          : "rock";
  const seed = (s.seed + 7919 * s.rev[3] + Math.floor(b / 4) * 17) >>> 0;
  const onsets = new Set(riff.map((n) => Math.round((n.t - b * 1920) / 120)));
  const score = ({ tempo, hits }: ReturnType<typeof decode>, j: number) => {
    const foot = hits.filter((h) => h.n === 36);
    const sync =
      foot.filter((h) => onsets.has(h.step)).length / Math.max(1, foot.length);
    return (
      2 * sync +
      ostinato(hits, riff) -
      Math.abs(tempo - s.bpm) / 135 -
      Math.abs(hits.length - 8 - 12 * dense) / 10 +
      ((Math.imul(seed + j, 2654435761) >>> 0) / 4294967296) * 0.6
    );
  };
  const list = book[genre];
  const best = list
    .map((row, j) => ({ row, weight: score(row, j) }))
    .sort((a, b) => b.weight - a.weight)[0].row;
  const tail = book[genre + "Fill"];
  const result: Hit[] = [];
  const locked = riff.length && [0, 3, 5, 6, 7, 8].includes(kit);
  for (const hit of best.hits) {
    if (fill && hit.step >= 12) continue;
    if (hit.n === 36 && (locked || [1, 2, 4].includes(kit))) continue;
    if (hit.n === 38 && [2, 3, 4, 6].includes(kit)) continue;
    if ([3, 6].includes(kit) && hit.step % 4 !== 0) continue;
    if (hit.n === 49 && hit.step === 0 && b % 4 === 0) continue;
    if (hit.v < 50 && dense < 0.55) continue;
    result.push(hit);
  }
  if (kit === 8) {
    // Replace the cymbal layer with one of two EAR matrices.
    for (const [step, n, v] of data.ear[(seed >>> 1) % 2]) {
      if ((fill && step >= 12) || (n === 36 && locked)) continue;
      if (
        n === 51 ||
        n === 44 ||
        !result.some((h) => h.n === n && h.step === step)
      ) {
        const at = result.findIndex(
          (h) => h.step === step && [42, 46, 51, 53, 59].includes(h.n),
        );
        if (n === 51 && at >= 0) result.splice(at, 1);
        result.push({ step, n, v, lag: 0 });
      }
    }
  }
  if (fill) {
    const hits = tail[seed % tail.length].hits.filter(
      (h) => h.step >= 8 && h.n !== 36,
    );
    const origin = hits[0].step;
    const span = hits.at(-1).step - origin + 1;
    const used = new Set<number>();
    for (const h of hits) {
      const step = 12 + Math.floor(((h.step - origin) * 4) / span),
        key = step * 128 + h.n;
      if (!used.has(key)) result.push({ ...h, step });
      used.add(key);
    }
  }
  return result;
}
