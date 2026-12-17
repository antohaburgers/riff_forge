import { audition, rhythm } from "./phrases.ts";
import { shortlist, rankBand } from "./lab.ts";
import { SoundBankLoader, SpessaSynthProcessor } from "spessasynth_core";
import { gunzipSync } from "fflate";
import { initChimera, call, chimeraModule } from "./chimera";
import { writeGestures } from "./wire";
import type { Syllable, Gesture } from "./types";
import {
  duration,
  sungPitch,
  degree,
  sec,
  generate,
  order,
  tracks,
  rand,
  clamp,
  type Section,
  type Project,
} from "./music";
const rate = 32000;
let bank: ReturnType<typeof SoundBankLoader.fromArrayBuffer>,
  x: any,
  base: string;
let engine: SpessaSynthProcessor;
const cache = new Map<string, Float32Array>();
async function resource(name: string) {
  const r = await fetch(base + name);
  if (!r.ok) throw Error(name + " " + r.status);
  return r.arrayBuffer();
}
async function initVoice() {
  await initChimera(base + "chimera.wasm");
  const dict = new Uint8Array(await resource("cmudict.txt.gz"));
  call("g2pLoad", {
    text: new TextDecoder().decode(dict[0] === 31 ? gunzipSync(dict) : dict),
  });
  x = (await WebAssembly.instantiate(chimeraModule(), {})).exports;
}
function sing(s: Section, i: number, size: number) {
  let notes = s.notes[i],
    v = i === 6 ? s.voice : s.backVoice;
  let key = JSON.stringify([
    notes,
    s.bpm,
    size,
    v,
    s.pitch,
    s.vibrato,
    s.mode[6],
    s.params[6][1],
    s.rough,
    s.expression,
  ]);
  if (cache.has(key)) return cache.get(key)!.slice();
  let body = {
    female: [1, 4, 9].includes(v) ? 1 : v === 7 ? 0.44 : 0,
    child: 0,
  };
  let h = x.engine_new(rate),
    result = new Float32Array(size);
  try {
    x.engine_set_body(h, body.female, 0);
    let gestures: Gesture[] = [];
    for (let j = 0; j < notes.length;) {
      let line = [],
        first = notes[j];
      do {
        let n = notes[j++];
        line.push({
          midi: sungPitch(s, i, n.n),
          beats: n.d / 480,
          syl: n.syl,
        });
        if (
          n.syl?.phraseEnd ||
          !notes[j] ||
          Math.abs(n.t + n.d - notes[j].t) > 2
        )
          break;
      } while (j < notes.length);
      let plan = call<{ gestures: Gesture[] }>("planSong", {
        notes: line,
        options: {
          body,
          bpm: s.bpm,
          t0: first.t * sec(s),
          vibrato: v === 7 ? 0 : s.vibrato,
        },
      });
      gestures.push(...plan.gestures);
    }
    if (gestures.length > 4000)
      throw Error("Разбейте длинный вокал на две секции");
    x.engine_schedule(
      h,
      writeGestures(x.memory.buffer, x.engine_records(h), gestures, 4000),
      0,
      1,
    );
    let peak = 0.001;
    for (let j = 0; j < size; j += 2048) {
      let p = x.engine_render(h, 2048),
        b = new Float32Array(x.memory.buffer, p, 2048);
      for (let k = 0; k < 2048 && j + k < size; k++) {
        let a = b[k];
        peak = Math.max(peak, Math.abs(a));
        result[j + k] = a;
      }
    }
    let shade = 0,
      crush =
        0.8 +
        s.params[6][1] * 0.006 +
        s.rough * 0.05 +
        ([6, 8, 9].includes(v) ? 5 : 0);
    for (let j = 0; j < size; j++) {
      let a =
        Math.tanh((result[j] * crush) / peak) * (0.36 + s.expression * 0.003);
      shade += 0.23 * (a - shade);
      if (v === 2 || v === 3) a = 0.56 * a + 0.44 * shade;
      if (v === 4 || v === 9) a += 0.4 * (a - shade);
      if (v === 7) a *= 0.65 + 0.35 * Math.cos((j * 2 * Math.PI * 62) / rate);
      if ((v === 5 || s.mode[6] === 6) && j > 780) a += result[j - 780] * 0.36;
      result[j] = a;
    }
    if (size < rate * 40) {
      if (cache.size >= 6) cache.delete(cache.keys().next().value);
      cache.set(key, result.slice());
    }
    return result;
  } finally {
    x.engine_free(h);
  }
}
async function render(
  s: Section,
  mix: Project["mix"],
  only?: number,
  sparse = false,
) {
  let size = Math.round(duration(s) * rate);
  if (size > rate * 100)
    throw Error("Секция длиннее 100 с. Уменьшите число тактов.");
  if (!engine) {
    engine = new SpessaSynthProcessor(rate, { effectsEnabled: false });
    await engine.ready;
    engine.soundBankManager.addSoundBank(bank, "bank");
  }
  let synth = engine;
  synth.reset();
  let events: { t: number; fn: () => void }[] = [];
  let data = tracks.map(
    (_, i) =>
      new Float32Array(
        (only === undefined || only === i) &&
          (!sparse || (s.on[i] && s.notes[i].length))
          ? size
          : 0,
      ),
  );
  let channels = [0, 1, 2, 9, 4, 5, 6, 7, 8];
  try {
    for (let i of [0, 1, 2, 3, 4, 5, 8]) {
      if (!s.on[i] || !data[i].length) continue;
      let ch = channels[i];
      synth.programChange(ch, i === 1 && s.mode[1] === 8 ? 27 : mix[i].program);
      for (let n of s.notes[i]) {
        let t = Math.round(n.t * sec(s) * rate),
          d = Math.round(n.d * sec(s) * rate);
        if (n.a === "mute") d = Math.min(d, Math.round(rate * 0.085));
        if (n.a === "staccato") d = Math.round(d * 0.55);
        events.push(
          {
            t,
            fn: () =>
              synth.noteOn(
                ch,
                n.n,
                Math.round(
                  n.v *
                    (n.a === "mute"
                      ? 0.83
                      : n.a === "hammer"
                        ? 0.85
                        : n.a === "pull"
                          ? 0.72
                          : 1),
                ),
              ),
          },
          { t: t + d, fn: () => synth.noteOff(ch, n.n) },
        );
        if (n.a === "bend" || n.a === "slide" || n.a === "vibrato") {
          for (let k = 0; k < 12; k++)
            events.push({
              t: t + Math.floor((d * k) / 12),
              fn: () =>
                synth.pitchWheel(
                  ch,
                  8192 +
                    Math.floor(
                      n.a === "vibrato"
                        ? 800 * Math.sin(k * 2)
                        : n.a === "bend"
                          ? 3200 * Math.sin((Math.PI * k) / 12)
                          : -Math.max(0, 5 - k) * 1050,
                    ),
                ),
            });
          events.push({ t: t + d, fn: () => synth.pitchWheel(ch, 8192) });
        }
      }
    }
    events.sort((a, b) => a.t - b.t);
    let block = () => new Float32Array(128),
      outs = Array.from({ length: 16 }, () => [block(), block()]),
      l = block(),
      r = block(),
      e = 0;
    for (let t = 0; events.length && t < size; t += 128) {
      while (events[e]?.t <= t + 64) events[e++].fn();
      for (let pair of outs) {
        pair[0].fill(0);
        pair[1].fill(0);
      }
      synth.process(l.fill(0), r.fill(0), 0, 128, outs);
      for (let i of [0, 1, 2, 3, 4, 5, 8]) {
        if (!data[i].length) continue;
        let [a, b] = outs[channels[i]];
        for (let k = 0; k < 128 && t + k < size; k++)
          data[i][t + k] = (a[k] + b[k]) * 0.85;
      }
    }
  } finally {
    synth.stopAll(true);
  }
  for (let i of [6, 7])
    if (data[i].length && s.on[i] && s.notes[i].length) {
      if (!x) await initVoice();
      data[i] = sing(s, i, size);
    }
  if (data[8].length && s.on[8]) {
    let random = rand(s.seed + s.rev[8]),
      m = s.mode[8];
    for (let n of s.notes[8]) {
      let t = Math.round(n.t * sec(s) * rate),
        d = Math.floor(n.d * sec(s) * rate),
        z = 0;
      for (let j = 0; j < d && j + t < size; j++) {
        let u = j / d;
        z = z * 0.83 + (random() - 0.5) * 0.24;
        data[8][t + j] +=
          (m === 6 || m === 0
            ? Math.sin(j * 0.009 + 40 * (1 - Math.exp(-20 * u))) * 0.32
            : m === 3
              ? Math.sin(j * 0.021) * 0.13
              : z * (m === 1 ? Math.sign(Math.sin(0.14 * j)) : 1)) *
          ([4, 5].includes(m) ? u : 1 - u);
      }
    }
  }
  return data.map((a, i) => {
    let { space, delay, drive, eq, comp, chorus } = mix[i],
      low = 0,
      wet = new Float32Array(4103),
      echo = Math.round((rate * 45) / s.bpm);
    for (let j = 0; j < a.length; j++) {
      low += 0.18 * (a[j] - low);
      let v = a[j] + eq * 0.009 * (a[j] - 2 * low);
      if (drive) v = Math.tanh(v * (1 + drive * 0.08)) / (1 + drive * 0.033);
      v /= 1 + Math.abs(v) * comp * 0.014;
      if (chorus && j > 640)
        v +=
          chorus * 0.004 * a[j - 500 - Math.round(105 * Math.sin(j * 0.0002))];
      if (space) {
        let p = j % 4103;
        wet[p] = v + 0.48 * wet[p] + 0.22 * wet[(j + 797) % 4103];
        v += space * 0.003 * wet[(j + 2031) % 4103];
      }
      if (delay && j > echo) v += a[j - echo] * delay * 0.006;
      a[j] = v * clamp(Math.min(j, a.length - j) / 130);
    }
    return a;
  });
}
async function task(q: any) {
  if (q.base) {
    base = q.base;
    let b = SoundBankLoader.fromArrayBuffer(
      q.bank || (await resource("TimGM6mb.sf2")),
    );
    if (!b.presets.length) throw Error("Пустой банк");
    engine?.destroy();
    engine = undefined;
    bank = b;
    return b.presets.map((p) => [p.program, p.name, p.isGMGSDrum]);
  }
  if (q.lab) return shortlist(q.lab, q.taste, q.parent, q.mate);
  if (q.mix) return render(q.s, q.mix, q.only, q.sparse);
  for (let s of q.list as Section[]) {
    // Translate the chorus contour into local scale degrees for the opening of a solo.
    let sy: Syllable[] = [];
    if (q.list.length > 1 && s.kind === "Solo") {
      let hook: Section = q.list.find((a) => a.kind === "Chorus");
      if (hook?.notes[6].length) {
        s.motif = s.motif.map((v, j) => {
          let n = hook.notes[6][j % hook.notes[6].length].n;
          return Array.from({ length: 7 }, (_, k) => k).sort(
            (a, b) =>
              Math.abs(degree(hook, a) - ((n - hook.key + 12) % 12)) -
              Math.abs(degree(hook, b) - ((n - hook.key + 12) % 12)),
          )[0];
        });
      }
    }
    if (q.ids.includes(6) && s.lyrics.trim() && !s.locked[6]) {
      if (!x) await initVoice();
      for (let line of s.lyrics.trim().split(/\n+/)) {
        if (!line.trim()) continue;
        if (s.lang === "EN" && /[а-яё]/i.test(line))
          throw Error("Для кириллицы выберите RU");
        let part = call<Syllable[]>("lyricsToSyllables", {
          text: line.replace(/-/g, " "),
          lang: "en",
        });
        if (!part.length) throw Error("Проверьте текст " + line);
        part[part.length - 1].phraseEnd = true;
        sy.push(...part);
      }
    }
    if (
      !q.mutate &&
      !s.locked[0] &&
      [0, 2, 3, 4, 5].every((i) => q.ids.includes(i))
    ) {
      const options = audition(s).map((cell) => {
        const candidate = structuredClone(s);
        candidate.cell = cell;
        candidate.notes[0] = rhythm(candidate, cell);
        for (const i of order.slice(1))
          if (q.ids.includes(i)) generate(candidate, i, sy);
        return candidate;
      });
      Object.assign(s, rankBand(options)[0]);
      continue;
    }
    for (let i of order)
      if (q.ids.includes(i)) {
        let old = s.notes[i];
        generate(s, i, sy);
        if (q.mutate && !s.locked[i] && i < 6 && old.length) {
          let mid = Math.floor(duration(s) / sec(s) / 2);
          s.notes[i] = old
            .filter((n) => n.t < mid)
            .concat(s.notes[i].filter((n) => n.t >= mid));
        }
      }
  }
  return q.list;
}
let queue = Promise.resolve();
self.onmessage = ({ data: q }) => {
  queue = queue.then(async () => {
    try {
      let result = await task(q);
      self.postMessage(
        { id: q.id, result },
        { transfer: q.mix ? result.map((a) => a.buffer) : [] },
      );
    } catch (e) {
      self.postMessage({ id: q.id, error: String(e) });
    }
  });
};
