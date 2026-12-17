import { writeMidi, parseMidi } from "midi-file";
import { Zip, ZipPassThrough } from "fflate";
import { audioBufferToWav } from "spessasynth_lib";
import {
  bar,
  sungPitch,
  section,
  ticks,
  tracks,
  type Project,
  type Note,
  clamp,
} from "./music";
export function download(name: string, data: Blob) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
export function midi(p: Project) {
  let lines: any[][] = [
    [],
    ...tracks.map((name, i) => [{ time: 0, type: "trackName", text: name }]),
  ];
  let pos = 0;
  for (let s of p.sections) {
    let [numerator, denominator] = s.meter.split("/").map(Number);
    lines[0].push(
      {
        time: pos,
        type: "setTempo",
        microsecondsPerBeat: Math.round(60000000 / s.bpm),
      },
      {
        time: pos,
        type: "timeSignature",
        numerator,
        denominator,
        metronome: 24,
        thirtyseconds: 8,
      },
      { time: pos, type: "marker", text: s.kind },
    );
    s.notes.forEach((notes, i) => {
      if (!s.on[i]) return;
      const channel = i === 3 ? 9 : i,
        line = lines[i + 1];
      line.push({
        time: pos,
        type: "programChange",
        channel,
        programNumber: i === 1 && s.mode[1] === 8 ? 27 : p.mix[i].program,
      });
      for (let n of notes) {
        let time = n.t + pos,
          noteNumber = [6, 7].includes(i) ? sungPitch(s, i, n.n) : n.n;
        line.push(
          { type: "noteOn", time, channel, noteNumber, velocity: n.v },
          {
            type: "noteOff",
            time: time + n.d,
            channel,
            noteNumber,
            velocity: 0,
          },
        );
        if (["slide", "bend", "vibrato"].includes(n.a))
          for (let j = 0; j <= 12; j++)
            line.push({
              type: "pitchBend",
              time: time + Math.floor((n.d * j) / 12),
              channel,
              value:
                j === 12
                  ? 0
                  : n.a === "vibrato"
                    ? Math.round(800 * Math.sin(j * 2))
                    : n.a === "bend"
                      ? Math.round(3200 * Math.sin((Math.PI * j) / 12))
                      : -Math.max(0, 5 - j) * 1050,
            });
      }
    });
    pos += ticks(s);
  }
  for (let line of lines) {
    let t = 0;
    line.push({ time: pos, type: "endOfTrack" });
    line.sort((a, b) => a.time - b.time);
    for (let e of line) {
      e.deltaTime = e.time - t;
      t = e.time;
    }
  }
  return new Blob(
    [
      new Uint8Array(
        writeMidi({
          header: { format: 1, numTracks: 10, ticksPerBeat: 480 },
          tracks: lines,
        }),
      ),
    ],
    { type: "audio/midi" },
  );
}
export function readMidi(buffer: ArrayBuffer) {
  let { header, tracks } = parseMidi(new Uint8Array(buffer));
  if (!header.ticksPerBeat) throw Error("Нужен MIDI с PPQ");
  let s = section(),
    groups: Note[][] = [],
    tempo = false,
    meter = false;
  for (let line of tracks) {
    let t = 0,
      held = new Map<string, Note>(),
      notes: Note[] = [];
    for (let e of line) {
      t += e.deltaTime;
      let tick = Math.round((t * 480) / header.ticksPerBeat);
      if (e.type === "setTempo" && !tempo) {
        s.bpm = clamp(Math.round(60000000 / e.microsecondsPerBeat), 40, 300);
        tempo = true;
      }
      if (e.type === "timeSignature" && !meter) {
        s.meter = e.numerator + "/" + e.denominator;
        meter = true;
      }
      if ((e.type === "noteOn" || e.type === "noteOff") && e.channel !== 9) {
        let id = e.channel + "-" + e.noteNumber;
        if (e.type === "noteOn" && e.velocity) {
          let n = {
            i: 0,
            n: e.noteNumber,
            v: e.velocity,
            t: tick,
            d: 120,
            a: "import",
          };
          held.set(id, n);
          notes.push(n);
        } else if (held.has(id)) {
          held.get(id).d = Math.max(1, tick - held.get(id).t);
          held.delete(id);
        }
      }
    }
    if (notes.length) groups.push(notes);
  }
  if (!groups.length) throw Error("Нет мелодической дорожки");
  let all = groups[0],
    len = bar(s.meter),
    end = all.reduce((a, n) => Math.max(a, n.t + n.d), 0);
  if (
    !Number.isFinite(len) ||
    len <= 0 ||
    !/^([1-9]|[12][0-9]|3[0-2])\/(2|4|8|16)$/.test(s.meter) ||
    (end * 60) / 480 / s.bpm > 3600
  )
    throw Error("Неподдерживаемый размер или длина MIDI");
  const chunk = Math.min(
    8,
    Math.max(1, Math.floor((85 * s.bpm * 480) / (60 * len))),
  );
  const weights = Array(12).fill(0);
  for (const n of all) weights[n.n % 12] += n.d * n.v;
  s.key = weights.indexOf(Math.max(...weights));
  let list = [];
  for (let start = 0; start < end; start += len * chunk) {
    let part = structuredClone(s);
    part.bars = Math.min(chunk, Math.ceil((end - start) / len));
    part.notes[0] = all
      .filter((n) => n.t < start + len * chunk && n.t + n.d > start)
      .map((n) => ({
        ...n,
        t: Math.max(0, n.t - start),
        d: Math.min(start + len * chunk, n.t + n.d) - Math.max(n.t, start),
      }));
    part.chords = Array.from({ length: part.bars }, (_, j) => {
      const anchor = part.notes[0].find(
        (n) => n.t >= j * len && n.t < (j + 1) * len,
      );
      if (!anchor) return 0;
      const rel = (anchor.n - part.key + 12) % 12;
      const scale = [0, 2, 3, 5, 7, 8, 10];
      return scale.reduce(
        (best, n, k) =>
          Math.abs(rel - n) < Math.abs(rel - scale[best]) ? k : best,
        0,
      );
    });
    part.locked[0] = true;
    list.push(part);
  }
  return list;
}
export function level(p: Project, i: number) {
  let m = p.mix[i];
  return m.mute || (p.mix.some((a) => a.solo) && !m.solo) ? 0 : m.gain / 100;
}
export async function audioFile(
  p: Project,
  which: number,
  render: (s: any) => Promise<Float32Array[]>,
  progress: (i: number) => void,
) {
  const zip = which === -2,
    indices = zip ? tracks.map((_, i) => i) : [which],
    pieces: Blob[][] = indices.map(() => []);
  let total = 0;
  for (let k = 0; k < p.sections.length; k++) {
    progress(k);
    let data = await render(p.sections[k]),
      size = data[0].length;
    total += size;
    for (let [z, index] of indices.entries()) {
      let b = new AudioBuffer({
        length: size,
        sampleRate: 32000,
        numberOfChannels: 2,
      });
      for (let c = 0; c < 2; c++) {
        let dest = b.getChannelData(c);
        data.forEach((a, i) => {
          if (index >= 0 && i !== index) return;
          let g =
            (index < 0 ? (level(p, i) * p.master) / 100 : p.mix[i].gain / 100) *
            (c ? Math.sin : Math.cos)(((100 + p.mix[i].pan) * Math.PI) / 400);
          for (let j = 0; j < size; j++) dest[j] += a[j] * g;
        });
        for (let j = 0; j < size; j++) dest[j] = Math.tanh(dest[j]);
      }
      let wave = audioBufferToWav(b, {
        normalizeAudio: false,
        format: "s16le",
      });
      let head = new DataView(await wave.slice(0, 4096).arrayBuffer()),
        off = 12;
      while (head.getUint32(off) !== 0x64617461)
        off +=
          8 +
          head.getUint32(off + 4, true) +
          (head.getUint32(off + 4, true) % 2);
      pieces[z].push(wave.slice(off + 8, off + 8 + size * 4));
    }
  }
  function wav(z: number) {
    let a = new ArrayBuffer(44),
      v = new DataView(a);
    for (let [i, x] of [
      [0, 0x52494646],
      [8, 0x57415645],
      [12, 0x666d7420],
      [36, 0x64617461],
    ])
      v.setUint32(i, x);
    for (let [i, x] of [
      [4, total * 4 + 36],
      [16, 16],
      [20, 131073],
      [24, 32000],
      [28, 128000],
      [32, 1048580],
      [40, total * 4],
    ])
      v.setUint32(i, x, true);
    return new Blob([a, ...pieces[z]], { type: "audio/wav" });
  }
  if (!zip) return wav(0);
  let chunks: Blob[] = [];
  let archive = new Zip((err, chunk) => {
    if (err) throw err;
    chunks.push(new Blob([new Uint8Array(chunk)]));
  });
  for (let i of indices) {
    let file = new ZipPassThrough(tracks[i] + ".wav");
    archive.add(file);
    let reader = wav(i).stream().getReader();
    while (true) {
      let { value, done } = await reader.read();
      if (done) break;
      file.push(value);
    }
    file.push(new Uint8Array(), true);
    pieces[i] = [];
  }
  archive.end();
  return new Blob(chunks, { type: "application/zip" });
}
