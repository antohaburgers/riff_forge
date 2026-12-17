import {
  harmonyBook,
  modalTriad,
  approach,
  answer,
  performance,
} from "./knowledge.ts";
import { theme, roots, kicks } from "./catalog.ts";
import { harmonize, phrase } from "./theory.ts";
import { audition, contour, rhythm, follow, type Cell } from "./phrases.ts";
import type { Syllable } from "./types";
export const tracks = [
  "Rhythm Guitar",
  "Guitar II",
  "Bass",
  "Drums",
  "Synth",
  "Lead",
  "Vocals",
  "Backing Vocals",
  "FX",
];
export const colors = [
  "#5fe5ac",
  "#39b88e",
  "#e3ad69",
  "#83a9f6",
  "#b79bec",
  "#f08285",
  "#59cee0",
  "#84a4bb",
  "#a0af8c",
];
export const keys = "C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
export const scales = {
  Major: "024579b",
  Minor: "023578a",
  "Harmonic Minor": "023578b",
  "Melodic Minor": "023579b",
  Dorian: "023579a",
  Phrygian: "013578a",
  "Phrygian Dominant": "014578a",
  Lydian: "024679b",
  Mixolydian: "024579a",
  Locrian: "013568a",
  Pentatonic: "0357a",
  Blues: "03567a",
  "Hungarian Minor": "023678b",
  Chromatic: "0123456789ab",
};
export const meters = "4/4 3/4 5/4 7/4 5/8 6/8 7/8 9/8 11/8 13/8".split(" ");
export const parts =
  "Intro Verse Pre-Chorus Chorus Bridge Breakdown Solo Interlude Outro Custom".split(
    " ",
  );
export const tunings = {
  "Standard E": 40,
  "Drop D": 38,
  "Drop C": 36,
  "Drop B": 35,
  "7 • A": 33,
  "8 • F♯": 30,
};
export const voices = [
  "Clean Male",
  "Clean Female",
  "Baritone",
  "Bass",
  "Power Metal",
  "Viking Choir",
  "Demon",
  "Robotic",
  "Growl",
  "Scream",
];
export const modes = [
  [
    "Auto",
    "Gallop",
    "Tremolo",
    "Syncopated",
    "Breakdown",
    "Arpeggio",
    "Triplets",
    "Pedal",
    "Polyrhythm",
  ],
  [
    "Double Track",
    "Unison",
    "Third",
    "Fourth",
    "Fifth",
    "Octave",
    "Counterpoint",
    "Melody",
    "Clean",
  ],
  ["Follow", "Roots", "Kick", "Melody", "Progressive", "Runs", "Funk"],
  [
    "Metal",
    "Double Kick",
    "Blast",
    "Half-time",
    "Thrash",
    "Progressive",
    "Breakdown",
    "Polyrhythm",
    "Jazz Fusion",
    "Ambient",
  ],
  [
    "Pad",
    "Orchestra",
    "Chords",
    "Arpeggio",
    "Organ",
    "Sequence",
    "Counterpoint",
    "Folk",
    "Choir",
    "Piano",
  ],
  ["Theme", "Shred", "Legato", "Fusion", "Arpeggio"],
  [
    "Guitars",
    "Melodic",
    "Epic",
    "Progressive",
    "Independent",
    "Recitative",
    "Choir",
  ],
  ["Third", "Fifth", "Octave", "Response"],
  [
    "Impact",
    "Industrial",
    "Atmosphere",
    "Drone",
    "Reverse",
    "Riser",
    "Sub",
    "Epic",
    "Noise",
  ],
];
// groove, kit, keys, density, melodic bias, displaced accent cycle, odd meter
export const styles = {
  "Heavy Metal": [1, 0, 4, 0.72, 0.44, 4, 0],
  "Progressive Metal": [8, 5, 3, 0.72, 0.65, 5, 6],
  "Thrash Metal": [1, 4, 2, 0.92, 0.21, 4, 0],
  "Groove Metal": [3, 3, 4, 0.58, 0.25, 6, 0],
  "Death Metal": [2, 1, 1, 0.96, 0.24, 3, 0],
  "Melodic Death Metal": [2, 1, 3, 0.85, 0.82, 4, 0],
  "Black Metal": [2, 2, 8, 1, 0.65, 4, 0],
  Djent: [3, 7, 0, 0.62, 0.18, 7, 0],
  "Doom Metal": [4, 3, 4, 0.4, 0.32, 8, 0],
  "Power Metal": [1, 1, 1, 0.91, 0.86, 4, 0],
  "Symphonic Metal": [6, 1, 1, 0.78, 0.7, 6, 0],
  "Folk Metal": [6, 0, 7, 0.82, 0.89, 6, 0],
  "Industrial Metal": [7, 3, 5, 0.79, 0.27, 4, 0],
  "Technical Metal": [8, 7, 6, 0.86, 0.54, 7, 8],
  "Progressive Rock": [5, 8, 9, 0.62, 0.85, 5, 2],
  Experimental: [8, 5, 6, 0.56, 0.71, 9, 9],
};
export type Note = {
  t: number;
  d: number;
  n: number;
  v: number;
  a: string;
  i: number;
  syl?: Syllable;
};
export const bar = (m: string) => {
  let [a, b] = m.split("/").map(Number);
  return (a * 1920) / b;
};
export const ticks = (s: Section) => s.bars * bar(s.meter);
export const sec = (s: Section) => 60 / 480 / s.bpm;
export const duration = (s: Section) => ticks(s) * sec(s);
export function rand(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
export const clamp = (n: number, l = 0, h = 1) => Math.max(l, Math.min(n, h));
export const knobs = [
  "Сложность",
  "Агрессия",
  "Мелодичность",
  "Скорость",
  "Плотность",
  "Паузы",
  "Повтор",
  "Синкопы",
  "Аккорды",
  "Диапазон",
  "Humanize",
  "Независимость",
];
// Scale degrees, shared by the lab and the song builder. Repeated
// sections choose the same turnaround from the song seed.
export function progression(style: string, seed: number, chorus = false) {
  const families: Record<string, string[]> = {
    "Heavy Metal": ["0056", "0360", "5600", "0356"],
    "Power Metal": ["0560", "0034", "2560", "5206"],
    "Melodic Death Metal": ["0506", "0350", "0562", "5260"],
    "Thrash Metal": ["0010", "0060", "0650", "0310"],
    "Death Metal": ["0100", "0031", "1030", "0130"],
    "Black Metal": ["0160", "0501", "3060", "0610"],
    "Folk Metal": ["0600", "0306", "0630", "5600"],
    "Symphonic Metal": ["0534", "0354", "5260", "2534"],
    "Doom Metal": ["0005", "0030", "5010", "3500"],
    "Groove Metal": ["0006", "0030", "0306", "0600"],
    Djent: ["0000", "0001", "0500", "0030"],
    "Industrial Metal": ["0006", "0101", "0066", "0601"],
    "Progressive Metal": ["0364", "0526", "2530", "3506"],
    "Technical Metal": ["0130", "0301", "3010", "0531"],
    "Progressive Rock": ["0253", "0360", "2560", "3056"],
    Experimental: ["0142", "0315", "1620", "0351"],
  };
  const choices = families[style] ?? families["Heavy Metal"];
  return Array.from(
    choices[
      (chorus ? 2 : 0) + Number(rand(Math.imul(seed, 2654435761))() > 0.5)
    ],
    Number,
  );
}
export function section(style = "Folk Metal", seed = 42, kind = "Verse") {
  let [, kit, k] = styles[style];
  return {
    themeSeed: seed,
    overrides: {} as Record<string, boolean>,
    kind,
    style,
    blend: "",
    seed,
    bars: 4,
    bpm: 154,
    meter: "4/4",
    key: 2,
    scale: "Minor",
    tuning: "Drop D",
    energy: 78,
    lyrics: "",
    lang: "RU",
    voice: 0,
    backVoice: 1,
    pitch: 0,
    vibrato: 28,
    rough: 0,
    expression: 60,
    mode: [0, 0, 0, kit, k, 0, 1, 0, style === "Industrial Metal" ? 1 : 5],
    locked: tracks.map(() => false),
    on: tracks.map(
      (_, i) =>
        i !== 7 &&
        (i !== 5 ||
          ["Intro", "Solo", "Outro", "Interlude", "Custom"].includes(kind)),
    ),
    rev: tracks.map(() => 0),
    params: tracks.map(() => [55, 65, 58, 56, 70, 12, 76, 45, 46, 57, 18, 26]),
    notes: tracks.map(() => [] as Note[]),
    chords:
      kind === "Verse" || kind === "Chorus"
        ? progression(style, seed, kind === "Chorus")
        : [0, 5, 2, 6],
    motif: contour(style, seed),
    mood: "По жанру",
    catchiness: 76,
    cell: undefined as Cell | undefined,
  };
}
export type Section = ReturnType<typeof section>;
export function project(name: string) {
  return {
    globals: {} as Record<string, string | number>,
    empty: false,
    name,
    seed: 42,
    master: 75,
    sections: [] as Section[],
    mix: tracks.map((_, i) => ({
      gain: [78, 70, 90, 98, 51, 78, 79, 42, 45][i],
      pan: [-65, 65, 0, 0, -12, 14, 0, 32, 0][i],
      mute: false,
      solo: false,
      program: [30, 30, 34, 0, 110, 81, 53, 52, 55][i],
      space: i === 2 ? 0 : 15,
      delay: 0,
      drive: i < 2 ? 14 : 0,
      chorus: 0,
      eq: 0,
      comp: 15,
    })),
  };
}
export type Project = ReturnType<typeof project>;
export function degree(s: Section, d: number) {
  const notes = Array.from(scales[s.scale] as string, (x) => parseInt(x, 16)),
    l = notes.length;
  return notes[((d % l) + l) % l] + 12 * Math.floor(d / l);
}
const at = (s: Section, b: number) =>
  s.kind === "Outro" && b === s.bars - 1 ? 0 : s.chords[b % s.chords.length];
// Octave changes preserve pitch classes for the two voices.
export function sungPitch(s: Section, i: number, n: number) {
  const v = i === 6 ? s.voice : s.backVoice;
  return clamp(n + s.pitch + [0, 12, 0, -12, 12, 0, -12, 0, 0, 12][v], 30, 88);
}
export function generate(s: Section, i: number, sy: Syllable[] = []) {
  if (s.locked[i]) return;
  if (i === 0) {
    const cell = audition(s)[0];
    s.cell = cell;
    s.notes[0] = rhythm(s, cell);
    return;
  }
  const out: Note[] = [],
    r = rand(s.seed + i * 10031 + s.rev[i] * 7919),
    pick = <T>(a: T[]) => a[Math.floor(r() * a.length)],
    m = s.mode[i],
    len = bar(s.meter),
    end = ticks(s),
    low = tunings[s.tuning],
    root = low + ((s.key - (low % 12) + 12) % 12);
  const [
    complex,
    agg,
    mel,
    speed,
    dense,
    rest,
    repeat,
    sync,
    chords,
    range,
    human,
    free,
  ] = s.params[i].map((x) => x / 100);
  const cycle = styles[s.blend || s.style][5],
    power = s.energy / 100,
    motif = s.motif,
    deg = (d: number) => degree(s, d),
    pitch = (d: number) => root + deg(d);
  const singing = !!s.lyrics.trim() && s.on[6],
    foreground = singing || s.on[5];
  const add = (
    time: number,
    n: number,
    d: number,
    v = 94,
    a = "open",
    syl?: Syllable,
  ) => {
    let t = clamp(
      Math.round(time + (i === 6 || i === 7 ? 0 : (r() - 0.5) * human * 28)),
      0,
      end - 1,
    );
    out.push({
      i,
      t,
      n: clamp(Math.round(n), 0, 127),
      d: clamp(Math.round(d), 1, end - t),
      v: clamp(
        Math.round(
          v * (0.72 + 0.35 * power) * (0.85 + 0.24 * agg) + (r() - 0.5) * 14,
        ),
        10,
        125,
      ),
      a,
      syl,
    });
  };
  const riff = s.notes[0].filter((x) => x.a !== "fifth");
  if (i === 6) {
    let slots = Math.floor((end * sec(s)) / (0.32 - 0.19 * dense));
    if (sy.length > slots)
      throw Error(
        "Текст не помещается. Нужно тактов ≥ " +
          Math.ceil((sy.length * s.bars) / Math.max(1, slots)) +
          " или увеличьте плотность вокала.",
      );
    let weights = sy.map(
        (y) => 1 + (y.nucleus.stress ? 0.38 : 0) + (y.phraseEnd ? 0.8 : 0),
      ),
      sum = weights.reduce((a, b) => a + b, 0),
      span = Math.min(
        end,
        Math.ceil(
          (sum * clamp(240 + s.bpm * 1.1 - 130 * dense, 180, 480)) / len,
        ) * len,
      ),
      phraseStart = 0,
      pos = 0,
      prev = -1;
    sy.forEach((y, j) => {
      let t = Math.round((pos * span) / sum / 60) * 60;
      pos += weights[j];
      let next = Math.round((pos * span) / sum / 60) * 60;
      let snap = (m === 0 ? riff : s.notes[3].filter((x) => x.n === 36)).find(
        (x) => x.t > prev + 80 && Math.abs(x.t - t) < 60,
      );
      if (snap && m !== 4) t = snap.t;
      t = Math.max(t, prev + 1);
      prev = t;
      let b = Math.floor(t / len),
        c = at(s, b),
        strong = y.nucleus.stress || t % 480 < 50;
      const prevNote = out.at(-1)?.n ?? 48 + s.key;
      const local = j - phraseStart;
      const step = y.phraseEnd
        ? 0
        : motif[(local + s.rev[i] * 2) % 8] +
          (strong && j >= sy.length * 0.6 && j < sy.length * 0.85 ? 2 : 0);
      if (y.phraseEnd) phraseStart = j + 1;
      const home = 48 + s.key + (m === 2 ? 5 : 0);
      let n = follow(
        s,
        c,
        home +
          deg(m === 5 ? 0 : m === 6 ? 2 : step) +
          (m === 3 ? pick([-2, 2]) : 0),
        prevNote,
        !!strong,
        46,
        68,
      );
      if (j === sy.length - 1)
        n = follow(s, c, 48 + s.key, prevNote, true, 46, 68);
      add(
        t,
        n,
        Math.max(30, next - t) * (y.phraseEnd ? 0.72 : 0.97),
        strong ? 108 : 88,
        "sing",
        y,
      );
    });
    for (let j = 0; j < out.length - 1; j++) {
      const n = out[j],
        space = out[j + 1].t - n.t;
      n.d = Math.max(1, Math.round(space * (n.syl.phraseEnd ? 0.72 : 1)));
    }
  } else if (i === 7) {
    for (let x of s.notes[6]) {
      let n = x.n + [3, 7, 12, 0][m];
      if (
        m === 0 &&
        !Array.from({ length: 24 }, (_, j) => degree(s, j) % 12).includes(
          (n - s.key + 12) % 12,
        )
      )
        n++;
      if (m !== 3 || x.t % len < len * 0.6)
        add(x.t + (m === 3 ? len * 0.33 : 0), n, x.d, 82, "sing", x.syl);
    }
  } else {
    const harmony =
      i === 4
        ? harmonize(
            Array.from({ length: s.bars }, (_, b) =>
              modalTriad(
                pitch(at(s, b)),
                Array.from({ length: 12 }, (_, d) => pitch(at(s, b) + d + 1)),
              ),
            ),
          )
        : [];
    let drums = s.notes[3].filter((x) => x.n === 36);
    for (let b = 0; b < s.bars; b++) {
      let start = b * len,
        c = at(s, b),
        base = pitch(c),
        last = b === s.bars - 1,
        fill = last || b % 4 === 3,
        local = (x: Note) => x.t >= start && x.t < start + len,
        acc = riff.filter(local),
        tone = (k: number) => pitch(c + k);
      if (i === 1) {
        if (!s.notes[0].length) {
          for (let t = 0; t < len; t += 480)
            add(start + t, base + (m === 2 ? 7 : 0), 380, 86);
          continue;
        }
        for (let x of s.notes[0].filter(local)) {
          if (foreground && m >= 2 && x.v < 96) continue;
          if ((m > 1 && x.a === "fifth") || (m >= 6 && x.v < 90)) continue;
          let shift = [0, 0, 2, 3, 4, 7, 2, 4, 7][m],
            n = x.n;
          if (m > 1) {
            let idx = Array.from({ length: 45 }, (_, k) => k - 12).sort(
              (a, b) => Math.abs(pitch(a) - n) - Math.abs(pitch(b) - n),
            )[0];
            n =
              m >= 6
                ? tone(
                    (m === 6
                      ? 4 - motif[Math.floor(x.t / 240) % 8]
                      : pick([0, 2, 4])) + 7,
                  )
                : m === 5
                  ? x.n + 12
                  : pitch(idx + shift);
          }
          add(
            x.t + (m === 0 ? 6 + r() * 10 : 0),
            n,
            m >= 6 ? Math.min(300, x.d * 2) : x.d,
            x.v * (foreground && m > 1 ? 0.66 : 0.94),
            x.a,
          );
        }
      }
      if (i === 3) {
        let kit = m;
        if (b % 4 === 0) add(start, 49, 200, kit === 9 ? 58 : 104);
        // Follow accents even off the 16th-note grid, including triplets.
        const lockedKick = acc.length && [0, 3, 5, 6, 7, 8].includes(kit);
        if (lockedKick)
          for (const t of kicks(acc, start, dense, r)) {
            if (!fill || t < start + len - 480)
              add(t, 36, 95, (t - start) % 480 < 25 ? 116 : 101);
          }
        const groove = s.meter === "4/4" && kit !== 9;
        if (groove) {
          for (const h of performance(s, b, acc, fill)) {
            const offset = clamp(h.step * 120 + h.lag * human, 0, len - 12);
            add(start + offset, h.n, 100, h.v);
          }
        }
        for (let u = 0, j = 0; u < len; u += 120, j++) {
          if (groove) {
            if (fill && j >= 12) continue;
            if (
              kit === 1 ||
              (kit === 2 && j % 2 === 0) ||
              (kit === 4 && j % 4 === 0)
            )
              add(start + u, 36, 95, j % 4 ? 99 : 117);
            if (
              (kit === 2 && j % 2 === 1) ||
              (kit === 4 && j % 4 === 2) ||
              ([3, 6].includes(kit) && j === 8)
            )
              add(start + u, 38, 120, 115);
            continue;
          }
          let t = start + u,
            lock = acc.some((x) => Math.abs(t - x.t) < 26 && x.v > 83);
          if (fill && len - u <= 480 && kit !== 9) {
            add(
              t,
              [38, 47, 45, 41][Math.min(3, Math.floor((480 - len + u) / 120))],
              110,
              100 + (j % 4) * 5,
            );
            continue;
          }
          if (kit === 9) {
            if (j % 8 === 0) add(t, 51, 240, 54);
            continue;
          }
          if (
            !lockedKick &&
            ((j === 0 &&
              (![3, 5, 7].includes(kit) ||
                !riff.length ||
                acc.some((x) => x.t - start < 26))) ||
              kit === 1 ||
              (kit === 2 && j % 2 === 0) ||
              (kit === 4 && j % 4 === 0) ||
              (kit === 7 && !riff.length && j % cycle === 0) ||
              (kit === 0 && j % 8 === 0))
          )
            add(t, 36, 95, j % 4 ? 99 : 117);
          if (
            kit === 2
              ? j % 2 === 1
              : kit === 4
                ? j % 4 === 2
                : kit === 3 || kit === 6
                  ? j === 8
                  : kit === 5
                    ? j % 6 === 4
                    : j % 8 === 4
          )
            add(t, 38, 120, 115);
          if (j % (kit === 6 || kit === 3 || power < 0.5 ? 4 : 2) === 0)
            add(
              t,
              kit === 8 || kit === 5 ? 51 : j % 8 === 6 ? 46 : 42,
              100,
              j % 4 ? 62 : 86,
            );
          if (kit === 8 && j % 4 === 3) add(t, 54, 80, 68);
        }
      }
      if (i === 2) {
        const first = out.length;
        let source = m === 2 ? drums.filter(local) : acc;
        if (source.length && [0, 2, 4].includes(m))
          for (let x of source) {
            if (m !== 0 && x.v < 83 && r() > dense) continue;
            let n = m === 2 ? base : x.n;
            const support =
              m === 0 &&
              !s.mode[0] &&
              s.kind !== "Breakdown" &&
              ["Melodic Death Metal", "Power Metal"].includes(s.style) &&
              acc.some((n) => n.a !== "mute");
            if (support) {
              if (x.a === "mute") continue;
              n = base;
            }
            if (
              m === 4 ||
              (m !== 0 && r() < free * mel) ||
              (m === 0 && !support && fill && r() < complex * free)
            )
              n = tone(pick([0, 0, 2, 4]));
            add(
              x.t,
              n < 35 ? n : n - 12,
              support ? Math.min(350, start + len - x.t) : x.d * 1.14,
              108,
            );
          }
        else
          for (
            let j = 0, u = 0;
            u < len;
            j++, u += m === 1 ? 480 : m === 5 ? 120 : 240
          ) {
            if (m === 6 && j % 4 === 1) continue;
            add(
              start + u,
              Math.max(
                23,
                tone(
                  m === 1 ? 0 : m === 5 ? j % 6 : motif[(j + s.rev[i]) % 8],
                ) - 12,
              ),
              m === 1 ? 445 : m === 5 ? 100 : 180,
              101,
            );
          }
        if (
          !last &&
          out.length > first + 1 &&
          ([3, 4, 5, 6].includes(m) ||
            (m === 0 && /Progressive|Folk/.test(s.style) && fill))
        ) {
          const endNote = out.at(-1);
          const next = pitch(at(s, b + 1));
          if (endNote.t >= start + len - 480 && c !== at(s, b + 1))
            endNote.n = approach(
              next < 35 ? next : next - 12,
              out.at(-2).n,
              Array.from({ length: 40 }, (_, k) => pitch(k - 22)),
              m === 6,
            );
        }
      }
      if (i === 4) {
        const busy = foreground || acc.length > len / 150;
        const ar = [3, 5, 6, 7, 9].includes(m) && !busy;
        const gap = ar ? (m === 5 ? 120 : 240) : !busy && m === 2 ? 480 : len;
        const voicing = harmony[b];
        for (let u = 0, j = 0; u < len; u += gap, j++) {
          if (ar) {
            let path =
              m === 7
                ? motif
                : m === 6
                  ? motif.slice().reverse()
                  : [0, 2, 4, 7, 4, 2];
            let d = path[(j + s.rev[i]) % path.length];
            add(
              start + u,
              m === 3 || m === 5
                ? voicing[[0, 1, 2, 1, 2, 0][(j + s.rev[i]) % 6]]
                : follow(s, c, tone(d) + 12, out.at(-1)?.n ?? 62, !j, 55, 80),
              Math.min(len - u, gap * 0.87),
              76,
            );
          } else {
            for (let n of new Set(busy ? voicing.slice(0, 2) : voicing))
              add(start + u, n, Math.min(len - u, gap * 0.94), busy ? 48 : 68);
          }
        }
      }
      if (i === 5) {
        const p = b / Math.max(1, s.bars - 1),
          fast =
            !singing &&
            (m === 1 ||
              (s.kind === "Solo" && p > 0.66 - complex * 0.43 && p < 0.9));
        const gap =
          singing || s.kind === "Intro" || s.kind === "Outro"
            ? 480
            : fast
              ? speed > 0.7
                ? 80
                : b % 2
                  ? 120
                  : 160
              : m === 2
                ? 320
                : 240;
        const home = 60 + s.key;
        // A, response, reprise, cadence. Faster subdivisions develop
        // the theme; a short gap leaves room for the resolving note.
        const unit = fast ? gap * 2 : gap === 240 ? 480 : gap;
        const line = Array.from(
          { length: Math.max(8, Math.ceil(len / unit) * 3) },
          (_, j) => {
            const k =
              m === 4
                ? [0, 2, 4, 7, 9, 7, 4, 2][j % 8]
                : fast
                  ? (j % 5) + (Math.floor(j / 5) % 3) * 2
                  : b % 4 === 1
                    ? motif[0] * 2 - motif[j % 8]
                    : b % 4 === 3
                      ? motif[7 - (j % 8)]
                      : motif[j % 8];
            return clamp(
              home + deg(k) + (p > 0.55 && p < 0.88 ? 7 : 0),
              48,
              94,
            );
          },
        );
        const cell = theme(s.blend || s.style, s.themeSeed ?? s.seed);
        const events =
          !fast && m !== 4 && b % 4 === 1 && len >= 960
            ? answer(
                (s.themeSeed ?? s.seed) + s.rev[i] + Math.floor(b / 8),
                len,
                line,
              )
            : !fast && m !== 4 && b % 4 !== 3
              ? cell.rhythm
                  .slice(0, b % 4 === 1 ? 3 : undefined)
                  .map(({ step, dur }, j) => ({
                    t: Math.round((step * len) / 16),
                    d: Math.round((dur * len) / 16),
                    n: line[j],
                  }))
              : phrase(
                  s.blend && b % 2 ? s.blend : s.style,
                  s.seed + s.rev[i],
                  b,
                  len,
                  unit,
                  line,
                );
        if (last) {
          const endAt = Math.floor(len / 2);
          while (events.length && events.at(-1).t >= endAt) events.pop();
          if (events.length)
            events.at(-1).d = Math.min(
              events.at(-1).d,
              endAt - events.at(-1).t,
            );
          events.push({ t: endAt, n: home, d: len - endAt });
        }
        for (const [j, event] of events.entries()) {
          const u = event.t;
          if (singing && (b % 2 === 0 || u < len * 0.5) && s.bars > 1) continue;
          if (last && u >= len * 0.5) {
            add(
              start + u,
              follow(s, c, home, out.at(-1)?.n ?? home, true, 55, 86),
              len - u,
              107,
              "vibrato",
            );
            break;
          }
          if (
            j &&
            ((b % 2 === 1 && u > len * 0.77 && !fast) || r() < rest * 0.55)
          )
            continue;
          let want = event.n;
          if (
            singing &&
            s.notes[6].some((n) => n.t <= start + u && n.t + n.d > start + u)
          )
            continue;
          let prev = out.at(-1)?.n ?? home;
          if (fast && want > 77 + range * 12) want -= 12;
          let n = follow(
            s,
            c,
            want,
            prev,
            j === 0 || u % 960 === 0,
            55,
            75 + range * 14,
          );
          if ((m === 3 || free > 0.78) && fast && j % 6 === 5) n--;
          add(
            start + u,
            n,
            Math.min(len - u, event.d * (m === 2 ? 1 : 0.76 + mel * 0.21)),
            singing ? 60 : 96,
            j === 0 && b % 4 === 3
              ? "bend"
              : fast && j % 5 === 4
                ? "slide"
                : fast && Math.abs(n - prev) <= 2
                  ? n > prev
                    ? "hammer"
                    : "pull"
                  : "legato",
          );
        }
      }
      if (i === 8 && (b === 0 || last))
        add(
          last ? start + Math.floor(len / 2) : 0,
          m === 6 ? 28 : 48,
          last ? len / 2 : len * 0.48,
          98,
          "fx",
        );
    }
  }
  out.sort((x, y) => x.t - y.t);
  // End sustained notes before a retrigger on the same MIDI channel.
  if (i < 6) {
    const held = new Map<number, Note>();
    for (const n of out) {
      const prev = held.get(n.n);
      if (prev) prev.d = Math.max(1, Math.min(prev.d, n.t - prev.t - 2));
      held.set(n.n, n);
    }
  }
  s.notes[i] = out;
}
export const order = [0, 1, 3, 2, 4, 6, 7, 5, 8];
export function arrange(
  style: string,
  bpm: number,
  seconds: number,
  seed: number,
  blend = "",
  lyrics = "",
  key = 2,
  scale = "Minor",
  meter = "4/4",
) {
  let motif = contour(style, seed);
  let seq =
    seconds < 20
      ? [9]
      : seconds < 60
        ? [0, 1, 3, 6, 8]
        : [0, 1, 2, 3, 1, 3, 5, 6, 4, 3, 8];
  let weight = [1, 3, 1, 2, 1, 2, 3, 1, 1, 1],
    w = seq.reduce((v, k) => v + weight[k], 0);
  let odd = styles[style][6] || styles[blend]?.[6];
  let result = seq.map((k, j) => {
    let s = section(style, seed + k * 733, parts[k]);
    Object.assign(s, {
      key,
      bpm,
      scale,
      meter,
      blend,
      themeSeed: seed,
      motif,
      energy: [42, 72, 80, 98, 59, 96, 94, 45, 58, 83][k],
    });
    if ([1, 5, 9].includes(k)) s.chords = progression(style, seed);
    if (k === 6) s.chords = [0, 5, 3, 4];
    if (k === 2) s.chords = [3, 5, 6, 4];
    if (k === 4) s.chords = [5, 3, 0, 4];
    if (k === 5) {
      s.on[4] = false;
      s.chords = [0, 0, 0, 1];
    }
    if (odd && [2, 4, 6].includes(k)) s.meter = meters[odd];
    if (k === 5) {
      s.bpm = Math.max(40, Math.round(bpm * 0.82));
      s.mode[3] = 6;
    }
    if (k === 3) {
      s.chords = progression(style, seed, true);
      s.mode[1] = 2;
    }
    if (k === 0 || k === 8) {
      s.mode[0] = 5;
      s.mode[3] = 9;
      s.on[1] = false;
      s.seed = seed;
    }
    if (k === 6) s.mode[5] = 3;
    if (
      k === 3 &&
      !lyrics &&
      [
        "Power Metal",
        "Folk Metal",
        "Melodic Death Metal",
        "Symphonic Metal",
      ].includes(style)
    )
      s.on[5] = true;
    if (
      k === 1 &&
      ["Groove Metal", "Thrash Metal", "Djent", "Death Metal"].includes(style)
    )
      s.on[4] = false;
    if (k === 9 && lyrics) s.on[5] = false;
    if ([1, 3, 9].includes(k)) s.lyrics = lyrics;
    if (lyrics && !/[а-яё]/i.test(lyrics)) s.lang = "EN";
    s.bars = Math.max(
      1,
      Math.round(((seconds * weight[k]) / w / duration(s)) * 4),
    );
    if (
      [0, 3, 4, 8].includes(k) &&
      /Folk|Power|Progressive|Symphonic|Melodic|Heavy/.test(style + blend)
    )
      s.chords = roots(scale, s.kind.toLowerCase(), blend || style);
    if (
      [2, 4].includes(k) ||
      (k === 3 &&
        /Heavy|Folk|Symphonic|Power|Melodic|Progressive/.test(style + blend))
    ) {
      const motif = harmonyBook(
        scale === "Major",
        seed + k * 733,
        (style + blend).includes("Folk"),
      );
      s.chords = Array.from(
        { length: s.bars },
        (_, b) => motif[b % motif.length],
      );
      if (k === 2) s.chords[s.bars - 1] = 4;
    }
    if (k === 8 || k === 6 || k === 3) {
      const base = s.chords;
      s.chords = Array.from(
        { length: s.bars },
        (_, b) => base[b % base.length],
      );
      s.chords[s.bars - 1] = 0;
      if (s.bars > 3) s.chords[s.bars - 2] = 4;
    }
    if (k === 1 && j > 3) {
      s.rev[3]++;
      s.on[1] = false;
    }
    if (k === 3 && !lyrics) s.on[5] = true;
    if (k === 6 || k === 0 || (k === 1 && s.lyrics)) s.on[1] = false;
    if (k === 1 && !lyrics && j === 1) s.on[4] = false;
    if (k === 3 && j > 8) s.energy = 100;
    if (k === 8) s.on[8] = false;
    return s;
  });
  return result.flatMap((a) => {
    let limit = Math.max(1, Math.floor(85 / (duration(a) / a.bars)));
    if (a.bars <= limit) return [a];
    return Array.from({ length: Math.ceil(a.bars / limit) }, (_, j) => ({
      ...structuredClone(a),
      bars: Math.min(limit, a.bars - j * limit),
    }));
  });
}
