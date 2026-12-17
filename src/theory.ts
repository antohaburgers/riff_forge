import { Chord, Note } from "tonal";
import { search } from "@tonaljs/voicing";
import { path } from "@tonaljs/voice-leading";
import { clip } from "scribbletune";

// Cache only pitch classes. The best inversion depends on the entire phrase.
const cache = new Map<string, string[][]>();
const midi = (name: string) => Note.midi(name)!;
function options(triad: number[]) {
  const pcs = triad.map((n) => n % 12);
  const key = pcs.join(",");
  if (cache.has(key)) return cache.get(key)!;
  const symbol = Chord.detect(
    pcs.map((n) => Note.pitchClass(Note.fromMidi(n + 60))),
  )[0];
  const choices = (
    symbol
      ? search(symbol, { voices: 3, bass: "none", range: ["Eb3", "G5"] })
      : []
  ).filter(
    (v) =>
      v.length === 3 && pcs.every((pc) => v.some((n) => midi(n) % 12 === pc)),
  );
  // Chromatic, pentatonic and synthetic scales can yield unnamed pitch sets.
  if (!choices.length)
    for (let low = 51; low <= 67; low++) {
      if (!pcs.includes(low % 12)) continue;
      choices.push(
        pcs
          .map((pc) => low + ((12 + pc - (low % 12)) % 12))
          .sort((a, b) => a - b)
          .map((n) => Note.fromMidi(n)),
      );
    }
  cache.set(key, choices);
  return choices;
}
export function harmonize(triads: number[][]) {
  const pool = triads.map(options);
  const costs = pool.map((list) =>
    list.map((v) => {
      const [a, b, c] = v.map(midi);
      return Math.abs(b - 62) * 0.14 + Math.max(0, c - a - 12) * 0.35;
    }),
  );
  return path(pool, { costs, maxLeap: 5 }).voicings.map((v) => v.map(midi));
}

// Each token occupies one pulse. Nested groups subdivide it, '_' sustains.
const phrases: Record<string, string[]> = {
  "Power Metal": ["x[xx]x[xx]", "[xx]x[xx]x", "x_[xx]x"],
  "Folk Metal": ["[xx]xx_", "x[xx]x-", "[xxx]xx_"],
  "Melodic Death Metal": ["x_[xx]x", "x[xx]x_", "[xx]x[x-]x"],
  "Progressive Metal": ["x[x-][xx]x", "[xxx]x-x", "x_[xxx]x"],
  "Technical Metal": ["[xxx]x[xx]-", "[xx][x-]x[xxx]", "x[xx]x_"],
  Djent: ["x--x", "[x-]x-x", "x_-x"],
  "Groove Metal": ["x-[x-]x", "x_x-", "x-[xx]x"],
  "Doom Metal": ["x___", "x_x-", "x__-"],
  "Black Metal": ["[xx][xx]xx", "xxx_", "x_[xx]x"],
  "Death Metal": ["[xx]x[xx]-", "[xxx]xx-", "x[xx]x_"],
  "Heavy Metal": ["x[xx]x_", "xx[xx]-", "x_xx"],
  "Thrash Metal": ["[xx]x[xx]x", "x[xx]-x", "xx[xx]x"],
  "Symphonic Metal": ["x_xx", "x[xxx]x_", "xx_x"],
  "Industrial Metal": ["x-x-", "xx-x", "x-x_"],
  "Progressive Rock": ["x[xx]-x", "xx[xxx]x", "x_x-"],
  Experimental: ["[xxx]-x-", "x-[xx]x", "[x-]x-x"],
};
export function phrase(
  style: string,
  seed: number,
  bar: number,
  len: number,
  unit: number,
  notes: number[],
) {
  const patterns = phrases[style] ?? phrases["Heavy Metal"];
  const variant = [0, 1, 0, 2][bar % 4];
  const pattern = patterns[((seed >>> 0) + variant) % 3];
  const source = clip({
    notes: notes.map((n) => Note.fromMidi(n)).join(" "),
    pattern: pattern.repeat(Math.ceil(len / (unit * 4))),
  });
  let t = 0;
  const events: { t: number; d: number; n: number }[] = [];
  for (const x of source) {
    if (t >= len) break;
    const d = Math.min(
      len - t,
      x.length === 42 || x.length === 43
        ? Math.round(unit / 3)
        : Math.round((unit * x.length) / 128),
    );
    if (x.note) events.push({ t, d, n: midi(x.note[0]) });
    t += d;
  }
  return events;
}

// Compile gallop subdivisions once, outside the population search.
export const gallops = ["x[xx]", "[xx]x", "[xx][xx]", "x[xx][xx]x"].map(
  (pattern) => clip({ notes: "D2", pattern }).map((x) => x.length / 64),
);

// Solve the upper voice separately from the chugs. Motion between two
// consecutive treble notes matters even with several low attacks in between.
export function melodyPath(events: { want: number; choices: number[] }[]) {
  if (!events.length) return [];
  const pool = events.map((e) => e.choices.map((n) => [Note.fromMidi(n)]));
  const costs = events.map(({ want, choices }) =>
    choices.map((n) => 1.65 * Math.abs(n - want)),
  );
  return path(pool, { costs, maxLeap: 7 }).voicings.map((v) => midi(v[0]));
}
