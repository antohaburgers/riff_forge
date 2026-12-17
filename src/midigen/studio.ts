import decoderUrl from "../../scripts/midigen/assets/decoder.onnx?url";
import headsUrl from "../../scripts/midigen/assets/heads.onnx?url";
import { bar, sec, type Note, type Section } from "../music";
import { bin, seconds, type Event } from "./events";
import type { Settings } from "./inference";

export function guitarPrompt(notes: Note[], program: number, secondsPerTick: number): Event[] {
  let previous = 0;
  return [...notes].sort((a, b) => a.t - b.t).slice(-64).map((note, index) => {
    const delta = index ? (note.t - previous) * secondsPerTick : 0;
    previous = note.t;
    return [bin(delta), 0, program, note.n, bin(note.d * secondsPerTick)];
  });
}

export function appendGuitar(section: Section, track: number, events: Event[]): Section {
  const result = structuredClone(section);
  const notes = result.notes[track];
  const tickLength = sec(section);
  const lastOnset = notes.reduce((last, note) => Math.max(last, note.t), 0) * tickLength;
  const lastEnd = notes.reduce((end, note) => Math.max(end, note.t + note.d), 0) * tickLength;
  const firstDelta = events.length ? seconds(events[0][0]) : 0;
  let onset = Math.max(lastOnset, lastEnd - firstDelta);
  let end = 0;
  for (const [delta, , , pitch, duration] of events) {
    onset += seconds(delta);
    const t = Math.round(onset / tickLength);
    const d = Math.max(1, Math.round(seconds(duration) / tickLength));
    notes.push({ t, d, n: Math.min(127, pitch), v: 80, a: "normal", i: track });
    end = Math.max(end, t + d);
  }
  result.bars = Math.max(section.bars, Math.ceil(end / bar(section.meter)));
  result.on[track] = true;
  return result;
}

export function studioSettings(section: Section, track: number, program: number, count: number, seed: number): Settings {
  return {
    prompt: guitarPrompt(section.notes[track], program, sec(section)),
    base: new URL("./", location.href).href,
    graphs: [decoderUrl, headsUrl].map(url => new URL(url, location.href).href),
    guitarProgram: program, count, seed, temperature: 1, topP: 0.95, backend: "wasm",
  };
}
