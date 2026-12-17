import { writeMidi, type MidiEvent } from "midi-file";

export type Event = [delta: number, track: number, instrument: number, pitch: number, duration: number];
export const seconds = (bin: number) => Math.expm1(Math.log1p(6) * bin / 139);
export const bin = (duration: number) => Math.round(Math.log1p(Math.min(6, duration)) * 139 / Math.log1p(6));

export function motif(text: string, program: number): Event[] {
  const pitches = text.trim().split(/[\s,]+/);
  if (pitches.length > 64 || pitches.some(p => !/^\d{1,3}$/.test(p) || Number(p) > 127))
    throw Error("Введите от 1 до 64 MIDI-нот от 0 до 127.");
  return pitches.map((pitch, index) => [index ? bin(0.25) : 0, 0, program, Number(pitch), bin(0.22)]);
}

// xorshift32 and the upstream nucleus cutoff rule. A zero seed maps to a nonzero state.
export function sampler(seed: number, temperature: number, topP: number) {
  let state = seed >>> 0 || 0x6d2b79f5;
  return (logits: Float32Array) => {
    const order = Array.from(logits.keys()).sort((a, b) => logits[b] - logits[a]);
    const probabilities = order.map(i => Math.exp((logits[i] - logits[order[0]]) / temperature));
    const cutoff = probabilities.reduce((sum, p) => sum + p, 0) * topP;
    let mass = 0, size = 0;
    do {
      mass += probabilities[size++];
    } while (size < order.length && mass <= cutoff);
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    let draw = (state >>> 0) / 4294967296 * mass;
    for (let i = 0; i < size; i++) {
      draw -= probabilities[i];
      if (draw < 0) return order[i];
    }
    return order[size - 1];
  };
}

export function midi(events: Event[]): Uint8Array<ArrayBuffer> {
  const groups = new Map<string, { instrument: number; notes: { from: number; to: number; note: number }[] }>();
  let onset = 0;
  for (const [delta, track, instrument, pitch, duration] of events) {
    onset += seconds(delta);
    const key = `${track}/${instrument}`;
    if (!groups.has(key)) groups.set(key, { instrument, notes: [] });
    const from = Math.round(onset * 960);
    const to = Math.max(from + 1, Math.round((onset + seconds(duration)) * 960));
    const note = Math.max(0, Math.min(127, pitch - (instrument >= 128 ? 128 : 0)));
    groups.get(key)!.notes.push({ from, to, note });
  }
  const tracks: MidiEvent[][] = [[
    { type: "setTempo", microsecondsPerBeat: 500000, deltaTime: 0 },
    { type: "endOfTrack", deltaTime: 0 },
  ]];
  const kits = [0, 8, 16, 24, 25, 32, 40, 48, 56];
  let melodic = 0, drums = 0;
  for (const { instrument, notes } of groups.values()) {
    const percussion = instrument >= 128;
    const slot = percussion ? drums++ : melodic++;
    const channel = percussion ? 9 : slot % 15 + Number(slot % 15 >= 9);
    const port = percussion ? slot : Math.floor(slot / 15);
    const programNumber = percussion ? kits[instrument - 128] : instrument;
    const track: MidiEvent[] = [
      { type: "portPrefix", port, deltaTime: 0 },
      { type: "programChange", channel, programNumber, deltaTime: 0 },
    ];
    let previous = 0;
    const timed = notes.flatMap(({ from, to, note }) => [
      { time: from, note, on: true }, { time: to, note, on: false },
    ]).sort((a, b) => a.time - b.time || Number(a.on) - Number(b.on));
    for (const { time, note, on } of timed) {
      track.push({
        type: on ? "noteOn" : "noteOff", deltaTime: time - previous,
        noteNumber: note, velocity: on ? 80 : 0, channel,
      });
      previous = time;
    }
    track.push({ type: "endOfTrack", deltaTime: 0 });
    tracks.push(track);
  }
  return new Uint8Array(writeMidi({ header: { format: 1, numTracks: tracks.length, ticksPerBeat: 480 }, tracks }));
}
