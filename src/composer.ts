import { bar, keys, scales, sec, type Note, type Section } from "./music";
import { seconds, type Event } from "./midigen/events";

export function analyzePhrase(notes: Note[], meter: string) {
  const ordered = [...notes].sort((a, b) => a.t - b.t);
  const histogram = Array<number>(12).fill(0);
  for (const note of ordered) histogram[note.n % 12] += note.d;
  const total = histogram.reduce((a, b) => a + b, 0) || 1;
  const first = ordered[0]?.n ?? 0;
  const last = ordered.at(-1)?.n ?? 0;
  const hypotheses = keys.flatMap((_, key) => Object.entries(scales).map(([scale, degrees]) => {
    const pcs = new Set([...degrees].map(d => (key + parseInt(d, 16)) % 12));
    const coverage = histogram.reduce((sum, weight, pitch) => sum + (pcs.has(pitch) ? weight : 0), 0) / total;
    return { key, scale, score: coverage + histogram[key] / total * .35 +
      (Number(first % 12 === key) + Number(last % 12 === key)) * .04 - pcs.size * .025 };
  })).sort((a, b) => b.score - a.score).slice(0, 3);
  const intervals = ordered.slice(1).map((n, i) => n.n - ordered[i].n);
  const accents = [...new Set(ordered.filter(n => n.v >= 75).map(n => n.t % bar(meter)))];
  let end = 0;
  const pauses = [];
  for (const n of ordered) {
    if (n.t > end) pauses.push({ t: end, duration: n.t - end });
    end = Math.max(end, n.t + n.d);
  }
  const roots = Array.from({ length: Math.ceil(end / bar(meter)) }, (_, i) => {
    const notesInBar = ordered.filter(n => Math.floor(n.t / bar(meter)) === i);
    return notesInBar.sort((a, b) => b.d * b.v - a.d * a.v)[0]?.n % 12;
  }).map(n => Number.isFinite(n) ? n : null);
  return { histogram, hypotheses, roots, intervals, accents, pauses,
    contour: intervals.map(Math.sign), lastPitch: last,
    range: ordered.length ? [Math.min(...ordered.map(n => n.n)), Math.max(...ordered.map(n => n.n))] : [],
    density: ordered.length / Math.max(1, Math.ceil(end / bar(meter))) };
}

export function fitIdea(section: Section, events: Event[], repeats: number) {
  const phraseTicks = section.bars * bar(section.meter);
  let time = 0;
  const raw = events.flatMap(([delta, , , pitch, length]) => {
    time += seconds(delta);
    if (pitch > 127) return [];
    return [{ time, duration: seconds(length), pitch }];
  });
  if (new Set(raw.map(n => n.time)).size < Math.max(4, section.bars))
    throw Error("MidiGen выдал слишком мало отдельных атак. Вариант не сохранён, попробуйте новую идею.");
  const start = raw[0].time;
  const span = Math.max(...raw.map(n => n.time - start + n.duration));
  const factor = Math.min(4, phraseTicks / Math.max(1, span / sec(section)));
  const phrase = raw.map(n => {
    const t = Math.min(phraseTicks - 1, Math.round((n.time - start) / sec(section) * factor));
    const d = Math.min(phraseTicks - t, Math.max(1, Math.round(n.duration / sec(section) * factor)));
    return { t, d, n: n.pitch, v: 82, a: "normal", i: 0 };
  });
  section.notes[0] = Array.from({ length: repeats }, (_, i) =>
    phrase.map(n => ({ ...n, t: n.t + i * phraseTicks }))).flat();
  section.bars *= repeats;
  section.on.fill(false);
  section.on[0] = section.locked[0] = true;
  return section;
}

export function develop(section: Section) {
  const beat = bar(section.meter);
  return [
    { label: "Ответ на тему", detail: "Сохраняет ритм и меняет окончание", change: (n: Note) =>
      ({ ...n, n: n.t >= beat * (section.bars - 1) && n.n <= 115 ? n.n + 12 : n.n }) },
    { label: "Breakdown", detail: "Оставляет опорные атаки и добавляет паузы", change: (n: Note, i: number) =>
      i % 2 ? null : { ...n, d: Math.max(n.d, Math.round(beat / 8)) } },
    { label: "Мелодическая вариация", detail: "Переносит часть мотива на октаву вверх", change: (n: Note, i: number) =>
      ({ ...n, n: i % 3 === 1 && n.n <= 115 ? n.n + 12 : n.n }) },
  ].map(({ label, detail, change }) => {
    const next = structuredClone(section);
    next.notes[0] = section.notes[0].map(change).filter((n): n is Note => n !== null)
      .map(n => ({ ...n, d: Math.min(n.d, section.bars * beat - n.t) })).filter(n => n.d > 0);
    next.notes = next.notes.map((notes, i) => i === 0 || section.locked[i] ? notes : []);
    next.locked[0] = true;
    return { label, detail, section: next };
  });
}
