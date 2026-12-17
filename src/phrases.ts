import { theme, groupGrid } from "./catalog.ts";
import { gallops, melodyPath } from "./theory.ts";
import {
  bar,
  clamp,
  degree,
  rand,
  styles,
  tunings,
  scales,
  type Section,
  type Note,
} from "./music.ts";

// Inter-onset weights in sixteenths (triplet units for ternary grooves).
// The interval pool, pedal probability, release and phrase direction are independent.
type Grammar = [number[], number[], number, number, number];
const grammar: Record<string, Grammar> = {
  "Heavy Metal": [[2, 2, 1, 1, 4], [1, 2, -1, -2, 4], 0.48, 0.8, 1],
  "Progressive Metal": [[3, 2, 3, 1, 2, 4], [1, 2, -1, 3, -2], 0.32, 0.79, 1],
  "Thrash Metal": [[1, 1, 1, 2, 2], [1, -1, -2, 3], 0.73, 0.54, -1],
  "Groove Metal": [[3, 3, 2, 4, 6], [-1, 2, 1, -2], 0.68, 0.58, -1],
  "Death Metal": [[1, 1, 2, 1, 3], [-1, 1, 3, -3], 0.47, 0.56, -1],
  "Melodic Death Metal": [[1, 1, 2, 2], [1, -1, 2, -2], 0.29, 0.87, 1],
  "Black Metal": [[1, 1, 1, 1, 2], [-1, 1, 2], 0.06, 0.96, -1],
  Djent: [[3, 3, 2, 5, 7, 1], [1, -1, 4], 0.84, 0.32, -1],
  "Doom Metal": [[8, 8, 6, 4, 12], [-1, -2, 1], 0.17, 0.97, -1],
  "Power Metal": [[2, 1, 1, 2, 2], [2, 1, 1, -1, 4], 0.38, 0.83, 1],
  "Symphonic Metal": [[3, 3, 2, 1], [2, 2, -1, -2], 0.22, 0.91, 1],
  "Folk Metal": [[2, 1, 1, 1, 3], [1, 1, -1, 2, -2], 0.23, 0.86, 1],
  "Industrial Metal": [[2, 2, 2, 4, 1], [-1, 1, 2], 0.76, 0.54, -1],
  "Technical Metal": [[1, 2, 1, 3, 1], [3, -2, 1, -1, 4], 0.31, 0.68, 1],
  "Progressive Rock": [[2, 3, 2, 4, 3], [1, 2, -1, 3], 0.12, 0.92, 1],
  Experimental: [[3, 5, 1, 4, 7], [-2, 3, -3, 1], 0.29, 0.61, -1],
};
export const moods = {
  "По жанру": [],
  Героическая: [0, 2, 4, 5, 4, 2, 1, 0],
  Эпическая: [0, 4, 3, 4, 6, 7, 4, 2],
  Печальная: [4, 3, 2, 1, 2, 1, 0, 0],
  Зловещая: [0, 1, 0, 3, 1, 0, -1, 0],
  Таинственная: [0, 2, 1, 4, 3, 1, 2, 0],
  Славянская: [0, 1, 2, 4, 3, 2, 1, 0],
  Скандинавская: [0, 4, 5, 4, 2, 3, 1, 0],
  Восточная: [0, 1, 2, 1, 0, 3, 2, 1],
  Японская: [0, 1, 3, 4, 6, 4, 3, 1],
  Неоклассическая: [0, 2, 4, 7, 6, 4, 2, 1],
  "Джаз-фьюжн": [0, 2, 4, 6, 5, 3, 1, 2],
  Космическая: [0, 4, 6, 7, 4, 6, 3, 2],
  Трагическая: [7, 6, 5, 4, 2, 3, 1, 0],
  Торжественная: [0, 0, 2, 4, 7, 4, 4, 2],
};
export const suggestedScale = {
  Восточная: "Phrygian Dominant",
  Неоклассическая: "Harmonic Minor",
  Японская: "Pentatonic",
  "Джаз-фьюжн": "Dorian",
  Зловещая: "Phrygian",
  Космическая: "Lydian",
  Торжественная: "Major",
  Славянская: "Minor",
  Печальная: "Minor",
  Героическая: "Minor",
  Скандинавская: "Dorian",
  Трагическая: "Harmonic Minor",
  Эпическая: "Minor",
  Таинственная: "Hungarian Minor",
};
export type Cell = {
  pos: number[];
  steps: number[];
  chord: boolean[];
  score: number;
  features: number[];
};
export type Taste = { weight: number[]; count: number };
const mean = (a: number[]) =>
  a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
const gap = (a: number, b: number) => Math.abs(a - b);
export function contour(style: string, seed: number, mood = "По жанру") {
  const dir = grammar[style][4];
  const moving = moods[mood] as number[];
  if (moving?.length) return moving.slice();
  const cell = theme(style, seed).degrees;
  const head = Array.from(
    { length: 4 },
    (_, i) => dir * (cell[i % cell.length] - cell[0]),
  );
  return [...head, head[1] + dir, head[2], head[2] < 0 ? -1 : 1, 0];
}

// Generate a population of two-bar phrases. Keep a second generation of
// recombinations, then return three distinct high-ranking choices.
export function audition(
  s: Section,
  taste?: Taste,
  parent?: Cell,
  mate?: Cell,
): Cell[] {
  const len = bar(s.meter),
    seed = s.seed + 7919 * s.rev[0],
    r = rand(seed ^ 0x51f70);
  const pick = <T>(a: T[]) => a[Math.floor(r() * a.length)];
  const [complex, agg, mel, speed, dense, rest, rep, sync, chords, range] =
    s.params[0].map((x) => x / 100);
  const sticky = (s.catchiness ?? 76) / 100,
    main = grammar[s.style],
    other = grammar[s.blend] || main;
  const mode = s.mode[0] || (s.kind === "Breakdown" ? 4 : styles[s.style][0]);
  const unit = mode === 6 ? 160 : 120;
  const pedal = clamp(main[2] * 0.7 + other[2] * 0.3 + (0.55 - mel) * 0.6);
  const space = (s.lyrics && s.on[6]) || s.kind === "Solo";
  const factor =
    (speed < 0.32 ? 2 : speed > 0.83 ? 0.67 : 1) * (space ? 1.4 : 1);
  const melodic =
    s.mood && s.mood !== "По жанру" ? contour(s.style, seed, s.mood) : s.motif;
  const population: Cell[] = [];
  function rate(pos: number[], steps: number[], chord: boolean[]) {
    let n = pos.length,
      leaps = steps
        .slice(1)
        .map((d, j) => gap(degree(s, d), degree(s, steps[j])));
    let anchor = steps.filter((d) => d === 0).length / n;
    let off = pos.filter((t) => t % 240 !== 0).length / n;
    let density = (n * unit) / (2 * len);
    let motion = mean(leaps) / 7;
    let features = [
      density,
      anchor,
      off,
      motion,
      chord.filter(Boolean).length / n,
    ];
    let target = clamp(
      (0.9 + dense * 0.6 - rest) / (factor * mean(main[0])),
      0.08,
      1,
    );
    let repeated =
      pos.filter((t) => t < len && pos.includes(t + len)).length /
      Math.max(1, pos.filter((t) => t < len).length);
    let stress = pos.filter((t) => t % 480 === 0).length / n;
    let resolution = gap(steps.at(-1), 0);
    let score =
      100 -
      19 * gap(density, target) -
      18 * gap(anchor, pedal) -
      10 * gap(off, mode === 3 || mode === 8 ? 0.35 + 0.25 * sync : 0.21) -
      13 * gap(repeated, (sticky + rep) * 0.5) -
      8 * gap(stress, mode === 3 ? 0.28 : 0.5) -
      10 * gap(motion, mel * 0.52) -
      (18 * leaps.filter((v) => v > 8).length) / n -
      2 * resolution -
      8 * gap(features[4], chords * 0.45) -
      (new Set(steps).size < 2 && n > 2 ? 14 : 0);
    // Reward a recognizable opening and a different answer.
    const split = pos.findIndex((t) => t >= len);
    if (split > 1) {
      const same = steps
        .slice(0, split)
        .filter(
          (d, j) => steps[j + split] === d && pos[j + split] === pos[j] + len,
        ).length;
      score += 6 - 10 * Math.abs(same / split - 0.65);
      if (steps.at(-1) === 0 && steps.at(-2) !== 0) score += 3;
    }
    if (taste)
      score += features.reduce(
        (sum, v, j) => sum + (v - 0.4) * (taste.weight[j] || 0) * 6,
        0,
      );
    population.push({
      pos,
      steps,
      chord,
      score: Math.round(clamp(score, 0, 100)),
      features,
    });
  }
  for (let trial = 0; trial < 80; trial++) {
    let pos: number[] = [],
      steps: number[] = [],
      chord: boolean[] = [];
    const shape = melodic.slice();
    if (trial % 3) shape[pick([1, 2, 3, 5])] += pick([-1, 1]);
    const pulse = pick([3, 5, 7]),
      shift = pick([0, 1, 2]);
    // Keep an asymmetric pulse running across the bar line. The kit
    // supplies the metre, while the two-bar boundary resets the pattern.
    const displaced = mode === 3 || mode === 8;
    const singingRiff =
      !s.mode[0] &&
      mode !== 4 &&
      ["Melodic Death Metal", "Power Metal"].includes(s.style);
    if (
      trial < 18 &&
      !s.mode[0] &&
      !displaced &&
      !singingRiff &&
      len >= 480 &&
      mode !== 2
    ) {
      const cell = theme(s.blend || s.style, s.seed + Math.floor(trial / 6));
      for (let b = 0; b < 2; b++)
        for (const [j, x] of cell.rhythm.entries()) {
          const t = Math.round((x.step * len) / 16);
          const tail = b && j === cell.rhythm.length - 1;
          pos.push(b * len + t);
          steps.push(tail ? 0 : shape[j % 4]);
          chord.push(!j || r() < chords * 0.45);
          if (!tail && x.dur >= 4 && r() < dense * (1 - rest)) {
            pos.push(b * len + t + Math.round(len / 8));
            steps.push(0);
            chord.push(false);
          }
        }
    } else if (displaced && len >= 480) {
      const cycle =
        s.style === "Groove Metal" ? pick([6, 8, 8]) : pick([5, 7, 7, 9, 11]);
      const cuts = [0, pick([2, 3])];
      if (cycle >= 7 && r() < dense + complex * 0.3)
        cuts.push(cycle - pick([1, 2]));
      const scale = Math.max(1, Math.round(factor + rest - dense * 0.25));
      const pickup = r() < sync * 0.55 ? pick([1, 2]) : 0;
      const pattern = cuts.map((_, j) =>
        j === 0 || r() < pedal * 0.65 ? 0 : pick(shape.slice(1, 6)),
      );
      const mask = Array.from({ length: cycle }, (_, i) =>
        cuts.includes(i) ? "x" : "-",
      ).join("");
      for (const { t, index } of groupGrid(
        mask,
        unit * scale,
        pickup * unit,
        2 * len,
      )) {
        const j = index % cuts.length;
        if (j && r() < rest * 0.5) continue;
        pos.push(t);
        steps.push(
          t + cycle * unit >= 2 * len && j ? pick([1, 2, -1]) : pattern[j],
        );
        chord.push(!j && r() < chords * 0.65);
      }
    } else if (singingRiff && len >= 480) {
      // A repeated melodic call separated by low-string strokes, then
      // an answer that walks back down to the tonal centre.
      const power = mode === 1;
      const beat = factor >= 1.4 ? 960 : 480;
      const lift = pick([2, 3, 4]);
      const hook = shape.map((d) => clamp(lift + d, 1, 8));
      const offbeat = r() < sync && !power && len % beat === 0;
      for (let b = 0; b < 2; b++) {
        const count = Math.ceil(len / beat);
        for (let k = 0; k < count; k++) {
          const tail = b && k >= count - 2;
          const d = tail
            ? k === count - 1
              ? 7
              : pick([5, 6, 8])
            : hook[k % 8];
          const lead = offbeat && !tail ? beat / 2 : 0;
          for (let u = 0; u < beat; u += beat / 4) {
            const t = k * beat + u;
            if (t >= len) break;
            const high = u === lead;
            if (
              !high &&
              (tail ||
                (power && u === beat / 4) ||
                r() < rest + (1 - dense) * 0.5)
            )
              continue;
            pos.push(b * len + t);
            steps.push(high ? d : 0);
            chord.push(high && power && k === 0 && r() < chords);
          }
        }
      }
    } else
      for (let b = 0; b < 2; b++) {
        let t = 0,
          j = 0;
        while (t < len) {
          const strong = t % 480 === 0,
            profile = r() < 0.32 ? other : main;
          let wait = pick(profile[0]);
          if (mode === 1) {
            const gallop =
              gallops[
                shift === 2 && s.style === "Thrash Metal"
                  ? 2
                  : shift === 2
                    ? 3
                    : shift
              ];
            wait = gallop[j % gallop.length];
          }
          if (mode === 2) wait = 1;
          if (mode === 4)
            wait =
              s.style === "Doom Metal" ? pick(profile[0]) : pick([4, 6, 8]);
          if (mode === 5) wait = pick([2, 2, 4]);
          if (mode === 7 && s.style === "Industrial Metal")
            wait = j % 4 === 3 ? 4 : 2;
          if (mode === 8) wait = j % 3 === 0 ? pulse - 2 : 1;
          if (mode === 3 && r() < sync) wait = pick([3, 5]);
          if (mode === 6 && s.style === "Folk Metal") wait = pick([1, 1, 2, 3]);
          if (r() < rest + 0.45 * (1 - dense)) wait += pick([1, 2]);
          let dt = Math.max(unit, Math.round(wait * factor) * unit);
          if (j === 0 || strong || r() < dense + 0.23) {
            let idx = (j + b * 2) % 8,
              d = shape[idx];
            if (mode === 2) d = shape[Math.floor(j / 3) % 8];
            if (mode === 5) d = [0, 2, 4, 7, 4, 2][j % 6];
            else if (
              j === 0 ||
              (!strong && r() < pedal) ||
              (mode === 7 && j % 2 === 0)
            )
              d = 0;
            if (j > 0 && b === 1 && t + dt >= len && mode !== 5)
              d = pick([0, 1, -1]);
            pos.push(t + len * b);
            steps.push(d);
            chord.push(
              mode !== 5 &&
                (strong || dt >= 480) &&
                r() < chords * (0.7 + agg * 0.45),
            );
          }
          t += dt;
          j++;
        }
      }
    if (parent) {
      pos = parent.pos.slice();
      chord = parent.chord.slice();
      steps = pos.map((t, j) =>
        mate
          ? mate.steps[Math.floor((j * mate.steps.length) / pos.length)]
          : t < len
            ? parent.steps[j]
            : r() < 0.48
              ? parent.steps[j]
              : pick(shape),
      );
      if (!mate && steps.length > 1)
        steps[steps.length - 1] = parent.steps.at(-1) === 1 ? 0 : 1;
    } else if (!displaced && !singingRiff && r() < (sticky + rep) * 0.5) {
      const split = pos.indexOf(len);
      let a = pos.slice(0, split),
        d = steps.slice(0, split),
        c = chord.slice(0, split);
      pos = a.concat(a.map((t) => t + len));
      steps = d.concat(
        d.map((v, j) =>
          j === 0
            ? 0
            : j === d.length - 1
              ? 1
              : j > d.length * 0.5 && r() < complex
                ? pick(shape)
                : v,
        ),
      );
      chord = c.concat(c);
    }
    rate(pos, steps, chord);
  }
  population.sort((a, b) => b.score - a.score);
  // Crossing unrelated rhythms by index can replace a melody with
  // muted strokes. Preserve the lead positions for automatic selection.
  const keepLead =
    !s.mode[0] && ["Melodic Death Metal", "Power Metal"].includes(s.style);
  for (let k = 0; !keepLead && k < 20; k++) {
    const a = pick(population.slice(0, 12)),
      b = pick(population.slice(0, 12));
    rate(
      a.pos,
      a.pos.map((t, j) =>
        t < len
          ? a.steps[j]
          : b.steps[Math.floor((j * b.steps.length) / a.pos.length)],
      ),
      a.chord,
    );
  }
  // Diversity penalty prevents three winners differing only on the last note.
  const winners: Cell[] = [];
  const signature = (c: Cell) =>
    c.pos.map((v, j) => v + "/" + c.steps[j]).join(",");
  const unique = [
    ...new Map(population.map((c) => [signature(c), c])).values(),
  ];
  function rank(a: Cell) {
    let similarity = 0;
    for (const b of winners) {
      let common = 0;
      a.pos.forEach((v, j) => {
        let k = b.pos.indexOf(v);
        if (k >= 0) common += a.steps[j] === b.steps[k] ? 1 : 0.45;
      });
      similarity = Math.max(
        similarity,
        common / Math.max(a.pos.length, b.pos.length),
      );
    }
    return a.score - 18 * similarity;
  }
  while (winners.length < 3 && unique.length) {
    let best = unique.reduce((a, b) => (rank(a) >= rank(b) ? a : b));
    winners.push(best);
    unique.splice(unique.indexOf(best), 1);
  }
  return winners;
}
export function rhythm(s: Section, cell: Cell): Note[] {
  const r = rand(s.seed + s.rev[0] * 313),
    len = bar(s.meter),
    floor = tunings[s.tuning],
    root = floor + ((s.key - (floor % 12) + 12) % 12);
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
  ] = s.params[0].map((v) => v / 100);
  const result: Note[] = [];
  const release = grammar[s.style][3],
    sticky = (s.catchiness ?? 76) / 100;
  const melodicPedal =
    !s.mode[0] &&
    s.kind !== "Breakdown" &&
    ["Melodic Death Metal", "Power Metal"].includes(s.style);
  const treble: { index: number; want: number; choices: number[] }[] = [];
  const displaced = [3, 8].includes(s.mode[0] || styles[s.style][0]);
  for (let b = 0; b < s.bars; b++) {
    const last = b === s.bars - 1,
      answer = b % 2,
      turn = b % 4 === 3,
      contrast = b % 8 === 6;
    const c = s.kind === "Outro" && last ? 0 : s.chords[b % s.chords.length];
    for (let j = 0; j < cell.pos.length; j++) {
      let t = cell.pos[j] - answer * len;
      if (t < 0 || t >= len) continue;
      if (s.kind === "Outro" && last && t) continue;
      if (
        (s.kind === "Solo" || (s.lyrics.trim() && s.on[6])) &&
        t % 480 &&
        j % 2 &&
        s.bars > 1
      )
        continue;
      let next = Math.min(len, (cell.pos[j + 1] ?? 2 * len) - answer * len);
      let d = cell.steps[j];
      if (contrast && t > 0 && r() > sticky * 0.7) d = s.motif[(j + 3) % 8];
      if (!melodicPedal && turn && next === len) d = last ? 0 : 1;
      if (
        (!melodicPedal || d) &&
        t &&
        b >= 2 &&
        r() < (1 - repeat) * (1 - sticky) * 0.6
      )
        d += r() < 0.5 ? -1 : 1;
      let note = root + degree(s, c + d);
      if (melodicPedal) {
        note = root;
        if (d) {
          // Keep the contour in a common register across chord changes.
          const want = root + degree(s, d);
          const degrees =
            t % 480 === 0
              ? [0, 2, 4]
              : Array.from({ length: scales[s.scale].length }, (_, i) => i);
          const pitches = degrees.map((k) => (root + degree(s, c + k)) % 12);
          const choices = Array.from(
            { length: 15 },
            (_, j) => root + 2 + j,
          ).filter(
            (n) => n <= floor + 12 + range * 15 && pitches.includes(n % 12),
          );
          if (choices.length)
            treble.push({ index: result.length, want, choices });
          note = want;
        }
      }
      // A descending neighbour below the open string would jump up an octave.
      // Reflect it at the tuning boundary for a stepwise response.
      if (note < floor && c === 0 && d < 0) note = root + degree(s, -d);

      while (note > floor + 12 + range * 15) note -= 12;
      while (note < floor) note += 12;
      if (
        !last &&
        turn &&
        next === len &&
        [
          "Thrash Metal",
          "Death Metal",
          "Technical Metal",
          "Experimental",
        ].includes(s.style) &&
        complex > 0.45
      ) {
        note = root + degree(s, s.chords[(b + 1) % s.chords.length]) - 1;
        if (note < floor) note += 12;
      }
      // RiffFoundry grouping accents run independently of the bar.
      const group = styles[s.blend || s.style][5];
      const groupHead =
        displaced && Math.round((b * len + t) / 120) % group === 0;
      const accented = melodicPedal
        ? d !== 0
        : groupHead || t % 480 === 0 || cell.chord[j] || next - t >= 360;
      const mute =
        !groupHead &&
        d === 0 &&
        (melodicPedal || displaced || t !== 0) &&
        release < 0.9;
      const offset = t ? Math.floor(human * r() * 14) : 0;
      const span = s.kind === "Outro" && last ? len : next - t - offset;
      const dur = Math.max(
        1,
        Math.floor(
          span *
            (mute
              ? (melodicPedal ? 0.62 : release) * (1 - 0.38 * agg)
              : accented
                ? 0.94
                : release),
        ),
      );
      const v = clamp(
        Math.round(
          (accented ? 103 : 82) * (s.energy * 0.004 + 0.63 + agg * 0.14) +
            r() * 6,
        ),
        25,
        125,
      );
      let x = {
        t: b * len + t + offset,
        d: dur,
        n: note,
        i: 0,
        v,
        a: mute
          ? "mute"
          : (s.mode[0] || styles[s.style][0]) === 2 && !melodicPedal
            ? "tremolo"
            : "open",
      };
      result.push(x);
      if (cell.chord[j] || (s.kind === "Outro" && last))
        result.push({ ...x, n: note + 7, v: v - 12, a: "fifth" });
    }
  }
  melodyPath(treble).forEach((n, j) => {
    const i = treble[j].index;
    result[i].n = n;
    if (result[i + 1]?.a === "fifth") result[i + 1].n = n + 7;
  });
  return result;
}

// Pick a nearby scale or chord tone by balancing contour with voice leading.
export function follow(
  s: Section,
  c: number,
  want: number,
  prev: number,
  strong: boolean,
  low: number,
  high: number,
) {
  const pool: number[] = [];
  const l = scales[s.scale].length;
  for (let k = 0; k < l; k++)
    if (!strong || [0, 2, 4].includes(k)) {
      for (let n = s.key + degree(s, c + k); n <= high; n += 12)
        if (n >= low) pool.push(n);
    }
  const cost = (n: number) =>
    gap(n, want) + 0.65 * gap(n, prev) + Math.max(0, gap(n, prev) - 5) * 1.8;
  return pool.sort((a, b) => cost(a) - cost(b))[0] ?? prev;
}
