import { analyzePhrase, fitIdea, develop } from "./composer";
import type { Backend } from "./midigen/inference";
import { appendGuitar, studioSettings } from "./midigen/studio";
import type { Event as MidiGenEvent } from "./midigen/events";
declare const __RIFF_VERSION__: string;
declare const __RIFF_BUILD__: string;
const appVersion = `v${__RIFF_VERSION__}${__RIFF_BUILD__ ? " · " + __RIFF_BUILD__ : ""}`;
document.title = `RIFF FORGE ${appVersion}`;
import { section } from "./music";
const worker = new Worker(new URL("./render.ts", import.meta.url), {
  type: "module",
});
worker.onerror = (e) => {
  for (let [, reject] of pending.values())
    reject(new Error(e.message || "Не удалось загрузить звуковой движок"));
  pending.clear();
};
let id = 0,
  pending = new Map<number, any>();
worker.onmessage = ({ data }) => {
  let [ok, no] = pending.get(data.id);
  pending.delete(data.id);
  data.error ? no(Error(data.error)) : ok(data.result);
};
function job(q: any): Promise<any> {
  return new Promise((ok, no) => {
    pending.set(++id, [ok, no]);
    worker.postMessage({ ...q, id });
  });
}
const base = new URL("./", location.href).href;
import "./style.css";
import { get, set, del, keys as dbkeys } from "idb-keyval";
import {
  project,
  sungPitch,
  arrange,
  tracks,
  colors,
  styles,
  voices,
  parts,
  keys,
  meters,
  tunings,
  scales,
  knobs,
  modes,
  duration,
  order,
  ticks,
  bar,
  clamp,
  sec,
  type Section,
  type Project,
} from "./music";
import { download, midi, readMidi, audioFile, level } from "./files";
import {
  createIcons,
  AudioLines,
  Dices,
  Play,
  SkipBack,
  Square,
  Repeat,
  Save,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  Download,
  FolderOpen,
  Undo2,
  Redo2,
  Sparkles,
  Lock,
  LockOpen,
  Ellipsis,
  Mic,
  Guitar,
  Drum,
  Piano,
  Waves,
  Music,
  Volume2,
  Infinity as Jam,
  Pause,
  Settings2,
  Copy,
  Trash2,
  Heart,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  X,
  Layers,
  RefreshCw,
  FileMusic,
  Disc3,
} from "lucide";
const icons = {
  AudioLines,
  Dices,
  Play,
  SkipBack,
  Square,
  Repeat,
  Save,
  SlidersHorizontal,
  ChevronDown,
  Plus,
  Download,
  FolderOpen,
  Undo2,
  Redo2,
  Sparkles,
  Lock,
  LockOpen,
  Ellipsis,
  Mic,
  Guitar,
  Drum,
  Piano,
  Waves,
  Music,
  Volume2,
  Jam,
  Pause,
  Settings2,
  Copy,
  Trash2,
  Heart,
  Shuffle,
  ArrowLeft,
  ArrowRight,
  X,
  Layers,
  RefreshCw,
  FileMusic,
  Disc3,
};
const $ = (q: string) => document.querySelector<HTMLElement>(q),
  main = $("main"),
  dialog = document.querySelector("dialog"),
  toast = $("aside");
const demos = ["Battle for Baikal", "Mechanical Ascension", "Neon Apocalypse"];
const labels = ["SONG", "INSTRUMENTS", "VOCALS", "MIXER"],
  ic = [
    "Guitar",
    "Guitar",
    "AudioLines",
    "Drum",
    "Piano",
    "Music",
    "Mic",
    "Mic",
    "Waves",
  ];
let p: Project,
  si = 0,
  ti = 0,
  tab = 0,
  loop = false,
  jam = false,
  currentJam: Section,
  library: any[] = [],
  bank: any[] = [],
  busy = false,
  back: Project[] = [],
  ahead: Project[] = [],
  timer,
  noticeTimer,
  projectId = "",
  scroll = 0;
let s = () => p.sections[si],
  random = () => Math.floor(Math.random() * 1e8);
const esc = (x: any) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function tell(x: any, ms = 3600) {
  toast.textContent = String(x);
  toast.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => (toast.hidden = true), ms);
}
const icon = (i: string) => (i ? ' <i data-lucide="' + i + '"></i>' : "");
const btn = (a: string, i = "", t = "", cls = "", hint = "") =>
  `<button data-a="${a}" class="${cls}" title="${hint || t || i}" aria-label="${hint || t || i}">${icon(i)}${t}</button>`;
const select = (id: string, v: any, arr: any[], num = false) =>
  `<select data-f="${id}">${arr.map((x, j) => `<option value="${esc(num ? j : x)}" ${(num ? j : x) === v ? "selected" : ""}>${esc(x || "—")}</option>`).join("")}</select>`;
const num = (id: string, v: number, min: number, max: number) =>
  `<input type="number" data-f="${id}" min="${min}" max="${max}" value="${esc(v)}">`;
const range = (id: string, v: number, min = 0, max = 100) =>
  `<input type="range" min="${min}" max="${max}" value="${v}" data-f="${id}"><output>${esc(v)}</output>`;
const field = (name: string, html: string) =>
  `<label><small>${name}</small><div>${html}</div></label>`;
const stamp = (x: number) =>
  Math.floor(x / 60) + ":" + String(Math.floor(x % 60)).padStart(2, "0");
const length = () => p.sections.reduce((t, a) => t + duration(a), 0);
const before = (i: number) =>
  p.sections.slice(0, i).reduce((t, a) => t + duration(a), 0);
function draw() {
  createIcons({ icons });
}
function modal(title: string, html: string) {
  dialog.innerHTML =
    "<header><h2>" +
    esc(title) +
    "</h2>" +
    btn("close", "X") +
    "</header>" +
    html;
  dialog.showModal();
  draw();
}
function checkpoint() {
  back.push(structuredClone(p));
  if (back.length > 15) back.shift();
  ahead = [];
}
async function save() {
  clearTimeout(timer);
  await set("song:" + projectId, p);
  await set("last", projectId);
}
function changed() {
  clearTimeout(timer);
  timer = setTimeout(() => save().catch(tell), 280);
}
function activate(q: Project, key = crypto.randomUUID() as string) {
  stop();
  whole = true;
  dirty.clear();
  prepared.clear();
  p = q;
  projectId = key;
  si = ti = tab = scroll = 0;
  back = [];
  ahead = [];
  changed();
  ui();
  if (
    s().notes.some((notes, i) => s().on[i] && notes.length) &&
    duration(s()) <= 12
  )
    prepareAudio(s()).catch(() => {});
}
async function demo(i: number) {
  let q = project(demos[i]),
    style = ["Folk Metal", "Technical Metal", "Industrial Metal"][i];
  q.seed = [15486, 5701, 8619][i];
  q.sections = arrange(
    style,
    [154, 168, 132][i],
    145,
    q.seed,
    i === 0 ? "Progressive Metal" : "",
    "",
    [2, 4, 0][i],
    ["Minor", "Hungarian Minor", "Phrygian"][i],
  );
  q.mix[4].program = [110, 89, 87][i];
  q.mix[5].program = [81, 30, 80][i];
  for (let a of q.sections) {
    a.lang = i ? "EN" : "RU";
    a.voice = [2, 4, 7][i];
    if (a.kind === "Verse")
      a.lyrics = [
        "Но́чью над льдом поднима́ется ве́тер\nСлы́шишь, как го́ры пою́т в темноте́",
        "Turning the gears of the sky\nSteel wings are learning to fly",
        "Static beneath my skin\nDigital ghosts come in",
      ][i];
    if (a.kind === "Chorus") a.on[5] = false;
    if (a.kind === "Chorus")
      a.lyrics = [
        "Байка́л, подними́ волну́!\nМы идём сквозь огонь и тьму́!",
        "Rise above the iron sun\nAll our engines beat as one",
        "Neon rain across the wire\nCity lights dissolve in fire",
      ][i];
    if (a.kind === "Solo") a.params[5][3] = 86;
  }
  q.sections = await job({ list: q.sections, ids: order });
  activate(q);
}
let ctx: AudioContext,
  playing = false,
  token = 0,
  paused = 0,
  where = 0,
  preview = false;
let buses: { g: GainNode; pan: StereoPannerNode }[] = [],
  master: GainNode,
  sources = new Set<AudioBufferSourceNode>(),
  timeline: Slot[] = [];
type Slot = {
  start: number;
  end: number;
  index: number;
  a: Section;
  voices: Map<number, { src: AudioBufferSourceNode; g: GainNode }>;
};
function schedule(slot: Slot, i: number, v: Float32Array, replace = false) {
  const { a, start, end, voices } = slot;
  let at = start;
  if (replace) {
    const beat = ((60 / a.bpm) * 4) / Number(a.meter.split("/")[1]);
    at =
      start +
      Math.max(0, Math.ceil((ctx.currentTime + 0.035 - start) / beat)) * beat;
  } else at = Math.max(start, ctx.currentTime);
  if (at >= end) return;
  const old = voices.get(i);
  const fade = Math.min(0.016, (end - at) / 2);
  if (old) {
    old.g.gain.cancelScheduledValues(at);
    old.g.gain.setValueAtTime(1, at);
    old.g.gain.linearRampToValueAtTime(0, at + fade);
    old.src.stop(at + fade);
    voices.delete(i);
  }
  if (!v?.length || !a.on[i] || !a.notes[i].length) return;
  const src = ctx.createBufferSource(),
    g = ctx.createGain();
  src.buffer = ctx.createBuffer(1, v.length, 32000);
  src.buffer.getChannelData(0).set(v);
  src.connect(g).connect(buses[i].g);
  if (replace) {
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(1, at + fade);
  }
  sources.add(src);
  voices.set(i, { src, g });
  src.onended = () => {
    src.disconnect();
    g.disconnect();
    sources.delete(src);
    if (voices.get(i)?.src === src) voices.delete(i);
  };
  src.start(at, at - start);
}
let whole = true;
const revisions = new WeakMap<Section, number[]>();
function versions(a: Section) {
  if (!revisions.has(a))
    revisions.set(
      a,
      tracks.map(() => 0),
    );
  return revisions.get(a);
}
async function refresh(a: Section, i: number) {
  const version = ++versions(a)[i];
  if (
    !playing ||
    jam ||
    preview ||
    tab === 4 ||
    !timeline.some((t) => t.a === a)
  )
    return;
  const pcm =
    a.on[i] && a.notes[i].length
      ? (await job({ s: a, mix: p.mix, only: i }))[i]
      : null;
  if (versions(a)[i] !== version) return;
  for (const slot of timeline) if (slot.a === a) schedule(slot, i, pcm, true);
}
function scope(i: number) {
  return (
    '<div class="row wrap">' +
    btn("whole", "", "TRACK", whole ? "active" : "") +
    btn("local", "", "SECTION", whole ? "" : "active") +
    (!whole ? btn("inherit:" + i, "", "Сбросить локальные") : "") +
    '<small id="live"></small></div>'
  );
}
function read(a: Section, i: number, key: string) {
  return key === "mode"
    ? a.mode[i]
    : key.startsWith("p:")
      ? a.params[i][+key.slice(2)]
      : a[key];
}
function write(a: Section, i: number, key: string, v: any) {
  if (key === "mode") a.mode[i] = +v;
  else if (key.startsWith("p:")) a.params[i][+key.slice(2)] = +v;
  else a[key] = v;
}
function display(i: number, key: string) {
  return (whole ? p.globals?.[i + "/" + key] : undefined) ?? read(s(), i, key);
}
function inherit(a: Section, i: number) {
  for (const [name, value] of Object.entries(p.globals || {}))
    if (name.startsWith(i + "/")) {
      const key = name.slice(name.indexOf("/") + 1);
      if (
        !/^(p:([0-9]|10|11)|mode|tuning|pitch|voice|backVoice|rough|expression|vibrato)$/.test(
          key,
        )
      )
        continue;
      write(a, i, key, value);
      if (a.overrides) delete a.overrides[name];
    }
}
const dirty = new Map<Section, Map<number, number>>();
let running = false,
  debounce: number;
function enqueue(a: Section, i: number, kind: number) {
  if (!dirty.has(a)) dirty.set(a, new Map());
  const row = dirty.get(a);
  row.set(i, Math.max(row.get(i) || 0, kind));
  ++versions(a)[i];
}
async function flush() {
  if (running || !dirty.size) return;
  running = true;
  try {
    while (dirty.size) {
      const a =
        timeline.find((t) => dirty.has(t.a))?.a || dirty.keys().next().value;
      const row = dirty.get(a);
      const [i, kind] = row.entries().next().value;
      if (!p.sections.includes(a) || (a.locked[i] && kind !== 0)) {
        row.delete(i);
        if (!row.size) dirty.delete(a);
        continue;
      }
      const rev = versions(a)[i];
      try {
        if (kind) {
          const [next] = await job({ list: [a], ids: [i], mutate: kind === 2 });
          if (rev !== versions(a)[i] || a.locked[i] || !p.sections.includes(a))
            continue;
          a.notes[i] = next.notes[i];
          if (i === 0) a.cell = next.cell;
          changed();
        }
        row.delete(i);
        if (!row.size) dirty.delete(a);
        await refresh(a, i);
      } catch (e) {
        tell(e);
        row.delete(i);
        if (!row.size) dirty.delete(a);
      }
    }
  } finally {
    running = false;
    if (
      (tab === 0 || tab === 2) &&
      !dialog.open &&
      !document.activeElement?.matches("input,textarea,select")
    )
      ui();
    else waves();
  }
}
function changeTrack(i: number, key: string, v: any, local = !whole) {
  const name = i + "/" + key;
  p.globals ??= {};
  if (local && s().locked[i]) return tell("Партия заблокирована");
  if (local) p.globals[name] ??= read(s(), i, key);
  else p.globals[name] = v;
  for (const a of local ? [s()] : p.sections) {
    if (a.locked[i] || (!local && a.overrides?.[name])) continue;
    if (local) (a.overrides ??= {})[name] = true;
    write(a, i, key, v);
    if (a.notes[i].length || (!p.empty && i === 6 && a.lyrics.trim()))
      enqueue(
        a,
        i,
        [
          "pitch",
          "voice",
          "backVoice",
          "vibrato",
          "rough",
          "expression",
        ].includes(key)
          ? 0
          : 1,
      );
    if (i === 6 && a.notes[7].length && !a.locked[7])
      enqueue(
        a,
        7,
        ["pitch", "voice", "vibrato", "rough", "expression"].includes(key)
          ? 0
          : 1,
      );
  }
  changed();
  clearTimeout(debounce);
  debounce = window.setTimeout(flush, 115);
}

function balance() {
  if (!master) return;
  master.gain.value = p.master / 100;
  buses.forEach(({ g, pan }, i) => {
    g.gain.value =
      tab === 4
        ? [0.78, 0, 0.9, 0.98][i] || 0
        : preview
          ? [6, 7].includes(i)
            ? p.mix[i].gain / 100
            : 0
          : level(p, i);
    pan.pan.value = p.mix[i].pan / 100;
  });
}
function audio() {
  if (!ctx || ctx.state === "closed" || String(ctx.state) === "interrupted") {
    if (ctx) {
      ctx.onstatechange = null;
      ctx.close().catch(() => {});
    }

    ctx = new AudioContext();
    master = ctx.createGain();
    let limiter = ctx.createWaveShaper();
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) =>
      Math.tanh(i / 2048 - 1),
    );
    master.connect(limiter).connect(ctx.destination);
    buses = tracks.map(() => {
      let g = ctx.createGain(),
        pan = ctx.createStereoPanner();
      g.connect(pan).connect(master);
      return { g, pan };
    });
    ctx.onstatechange = () => {
      if (ctx.state !== "running" && playing && timeline.length) pause();
    };
  }
  // Unlock from the original tap, before any asynchronous worker request.
  const resume = ctx.resume();
  const pulse = ctx.createBufferSource();
  pulse.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  pulse.connect(ctx.destination);
  pulse.onended = () => pulse.disconnect();
  pulse.start();
  return resume;
}
function stop() {
  token++;
  playing = false;
  paused = 0;
  timeline = [];
  preview = false;
  jam = false;
  for (let n of sources) {
    try {
      n.stop();
    } catch {}
    n.disconnect();
  }
  sources.clear();
}
function pause() {
  if (tab === 4) {
    stop();
    ui();
    return;
  }
  let a = timeline.find((a) => a.end > ctx.currentTime),
    pos = a ? Math.max(0, ctx.currentTime - a.start) : paused;
  stop();
  if (a) si = a.index;
  paused = pos;
  ui();
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden && playing) pause();
});
async function render(a: Section) {
  return job({ s: a, mix: tab === 4 ? project("").mix : p.mix });
}
// Keep at most two short sections, including work in progress. This avoids
// queueing the opening behind a long vocal render on pause / replay.
const prepared = new Map<string, Promise<Float32Array[]>>();
function prepareAudio(a: Section) {
  const mix = tab === 4 ? project("").mix : p.mix;
  const key = JSON.stringify([
    a,
    mix.map(({ gain, pan, mute, solo, ...fx }) => fx),
  ]);
  const hit = prepared.get(key);
  if (hit) {
    prepared.delete(key);
    prepared.set(key, hit);
    return hit;
  }
  const work = job({ s: a, mix, sparse: true });
  const channels = a.notes.filter((v, i) => a.on[i] && v.length).length;
  if (duration(a) * channels * 32000 * 4 <= 12 * 1024 * 1024) {
    if (prepared.size >= 2) prepared.delete(prepared.keys().next().value);
    prepared.set(key, work);
    work.catch(() => {
      if (prepared.get(key) === work) prepared.delete(key);
    });
  }
  return work as Promise<Float32Array[]>;
}
function deadline<T>(task: Promise<T>, ms: number, message: string) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(Error(message)), ms);
    task.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}
async function play(voice = false, infinite = false, audition?: Section, repeatAudition = labLoop, auditionProgram?: number) {
  let offset = voice || audition ? 0 : paused;
  stop();
  let run = token;
  preview = voice;
  jam = infinite;
  playing = true;
  currentJam = null;
  paused = offset;
  try {
    const ready = audio();
    balance();
    ui();
    tell("Запуск аудио…", 5000);
    await deadline(
      ready,
      4500,
      "Не удалось включить звук. Нажмите Play ещё раз.",
    );
    if (run !== token) return;
    if (ctx.state !== "running")
      throw Error("Аудиосистема приостановлена. Нажмите Play ещё раз.");
  } catch (error) {
    if (run !== token) return;
    stop();
    paused = offset;
    if (ctx) {
      ctx.onstatechange = null;
      ctx.close().catch(() => {});
      ctx = undefined;
      master = undefined;
      buses = [];
    }
    ui();
    throw error;
  }
  let i = si,
    start = 0,
    a = audition || s(),
    count = 0;
  tell("Синтез • " + a.kind, 30000);
  try {
    while (run === token) {
      const initial = versions(a).slice();
      let pcm = await deadline(
        auditionProgram === undefined ? prepareAudio(a) : job({ s: a, mix: p.mix.map((m,i) => i === 0 ? { ...m, program: auditionProgram } : m), sparse: true }),
        30000,
        "Синтез не ответил за 30 с. Откройте студию заново.",
      );
      if (run !== token) return;
      if (count === 0) toast.hidden = true;
      if (start && start < ctx.currentTime) tell("Буферизация • " + a.kind);
      start = Math.max(ctx.currentTime + 0.035, start);
      let end = start + Math.round(duration(a) * 32000) / 32000 - offset;
      const slot: Slot = {
        start: start - offset,
        end,
        index: i,
        a,
        voices: new Map(),
      };
      timeline.push(slot);
      pcm.forEach((v, j) => {
        if (voice && ![6, 7].includes(j)) return;
        schedule(slot, j, v);
        if (initial[j] !== versions(a)[j]) refresh(a, j).catch(tell);
      });
      pcm = null;
      start = end;
      offset = 0;
      count++;
      if (
        audition
          ? !repeatAudition
          : voice || (!jam && !loop && i === p.sections.length - 1)
      )
        break;
      while (
        run === token &&
        timeline.filter((t) => t.end > ctx.currentTime).length >= 2
      )
        await new Promise((r) => setTimeout(r, 60));
      if (run !== token) return;
      if (jam) {
        a = structuredClone(a);
        a.seed = random();
        a.lyrics = "";
        a.kind = ["Verse", "Breakdown", "Solo", "Chorus"][count % 4];
        a.on[5] = a.kind === "Solo";
        [a] = await job({ list: [a], ids: order });
      } else if (!audition && !loop) a = p.sections[++i];
    }
    while (run === token && ctx.currentTime < start)
      await new Promise((r) => setTimeout(r, 70));
  } catch (error) {
    if (run === token) {
      prepared.clear();
      throw error;
    }
  } finally {
    if (run === token) {
      stop();
      ui();
    }
  }
}
function progress() {
  if (p) {
    const live = $("#live");
    if (live)
      live.textContent =
        running || dirty.size ? "Updating…" : playing ? "LIVE" : "";
    let now = ctx?.currentTime || 0;
    timeline = timeline.filter((t) => t.end > now);
    let t = timeline[0];
    where = t?.index ?? si;
    if (t && currentJam !== t.a) {
      currentJam = t.a;
      let col = $("#col" + where),
        roll = $("#roll");
      if (
        col &&
        roll &&
        (col.offsetLeft + col.offsetWidth >
          roll.scrollLeft + roll.clientWidth ||
          col.offsetLeft < roll.scrollLeft + 150)
      )
        roll.scrollLeft = Math.max(0, col.offsetLeft - 185);
    }
    let pos = t ? Math.max(0, now - t.start) : paused;
    if (tab === 4 && activeRiff()) {
      if ($("#clock"))
        $("#clock").textContent =
          stamp(pos) + " / " + stamp(duration(activeRiff()));
      requestAnimationFrame(progress);
      return;
    }
    if ($("#clock"))
      $("#clock").textContent =
        stamp(before(where) + pos) + " / " + stamp(length());
    let cursor = $("#cursor"),
      cell = $("#col" + where);
    if (cursor && cell) {
      cursor.style.left =
        cell.offsetLeft +
        (cell.offsetWidth * pos) / duration(t?.a || s()) +
        "px";
      cursor.hidden = !playing && !paused;
    }
  }
  requestAnimationFrame(progress);
}
progress();
function instruments() {
  let a = s();
  return `<div class="row wrap">${tracks.map((v, i) => ([6, 7].includes(i) ? "" : btn("track:" + i, ic[i], v, i === ti ? "active" : ""))).join("")}</div>
<div class="panel"><div class="row wrap"><h2>${tracks[ti]}</h2>${scope(ti)}${select("mode", display(ti, "mode"), modes[ti], true)}${ti === 0 ? select("tuning", display(0, "tuning"), Object.keys(tunings)) : ""}${actions(ti)}</div>
<canvas data-wave="${si}:${ti}" class="big"></canvas>
<div class="grid">${(ti === 0 ? knobs : knobs.filter((_, k) => (({ 1: [1, 10], 2: [1, 2, 4, 10, 11], 3: [1, 4, 10], 4: [1, 10], 5: [0, 1, 2, 3, 5, 9, 10, 11], 8: [1] })[ti] || []).includes(k))).map((k) => field(ti === 5 && k === "Сложность" ? "Виртуозность" : ti === 5 && k === "Независимость" ? "Прогрессивность" : k, range("param:" + knobs.indexOf(k), display(ti, "p:" + knobs.indexOf(k))))).join("")}</div></div>`;
}
function actions(i: number) {
  return (
    btn("gen:" + i, "RefreshCw", "Regenerate", "primary") +
    btn("mutate:" + i, "Shuffle", "Mutate") +
    btn("extend:" + i, "ArrowRight", "Continue") +
    ([0, 1].includes(i) ? btn("midigen:" + i, "Sparkles", "Продолжить рифф · MidiGen") : "") +
    btn(
      "lock:" + i,
      s().locked[i] ? "Lock" : "LockOpen",
      "",
      s().locked[i] ? "active" : "",
    ) +
    btn("copyTrack:" + i, "Copy", "", "", "Копировать партию") +
    btn("paste:" + i, "Layers", "", "", "Вставить в выбранную секцию") +
    btn("clear:" + i, "Trash2") +
    btn(
      "on:" + i,
      "Volume2",
      s().on[i] ? "On" : "Off",
      s().on[i] ? "active" : "",
    )
  );
}
function vocals() {
  let a = s();
  return `<div class="split"><div class="panel"><header><h2>CHIMERA</h2>${scope(6)}${select("lang", a.lang, ["RU", "EN"])}${select("voice", display(6, "voice"), voices, true)}</header>
<textarea data-f="lyrics" placeholder="${a.lang === "RU" ? "Текст этой секции…" : "Lyrics for this section…"}">${esc(a.lyrics)}</textarea>
<p>${a.lang === "RU" ? "Ударение после гласной • Байка́л. Дефис делит слоги." : "Use hyphens for syllables. One phrase per line."}</p>
<div class="row wrap">${btn("sing", "Mic", "Generate Vocals", "primary") + btn("gen:6", "Dices", "Regenerate Melody") + btn("preview", "Play", "Preview") + btn("lock:6", a.locked[6] ? "Lock" : "LockOpen")}</div>
<div class="row wrap">${a.notes[6].map((n, j) => btn("note:" + j, "", esc(n.syl.text) + " · " + keys[sungPitch(a, 6, n.n) % 12] + (Math.floor(sungPitch(a, 6, n.n) / 12) - 1), "syll")).join("")}</div></div>
<div class="panel"><header>${select("vMode", display(6, "mode"), modes[6], true)}${btn("on:7", "Mic", "Backing", a.on[7] ? "active" : "")}</header>
<div class="grid">${field("Бэк-вокал", select("backVoice", display(7, "backVoice"), voices, true)) + field("Гармония", select("harmony", display(7, "mode"), modes[7], true)) + field("Высота", range("pitch", display(6, "pitch"), -12, 12)) + field("Вибрато", range("vibrato", a.vibrato)) + field("Агрессия", range("vAgg", display(6, "p:1"))) + field("Хрипота", range("rough", a.rough)) + field("Экспрессия", range("expression", a.expression)) + field("Плотность", range("vDensity", display(6, "p:4"))) + field("Громкость", range("mix:6:gain", p.mix[6].gain))}</div>
<div class="row wrap">${btn("gen:7", "RefreshCw", "Backing") + btn("lock:7", a.locked[7] ? "Lock" : "LockOpen") + btn("accent", "", "Ударение ◌́")}</div></div></div>`;
}
function mixer() {
  return `<div class="panel mix"><header><h2>Master</h2>${range("master", p.master)}${btn("bank", "FolderOpen", "SF2 / SF3") + btn("resetbank", "RefreshCw", "TimGM")}</header>${p.mix
    .map(
      (
        m,
        i,
      ) => `<div class="strip" style="--c:${colors[i]}"><b>${icon(ic[i])}${tracks[i]}</b>${
        i === 6 || i === 7
          ? select(
              i === 6 ? "voice" : "backVoice",
              i === 6 ? s().voice : s().backVoice,
              voices,
              true,
            )
          : '<select data-f="mix:' +
            i +
            ':program">' +
            bank
              .filter((x) => !!x[2] === (i === 3))
              .map(
                ([n, name]) =>
                  '<option value="' +
                  n +
                  '" ' +
                  (n === m.program ? "selected" : "") +
                  ">" +
                  n +
                  " · " +
                  esc(name) +
                  "</option>",
              )
              .join("") +
            "</select>"
      }
${btn("mute:" + i, "", "M", m.mute ? "active" : "") + btn("solo:" + i, "", "S", m.solo ? "active" : "") + field("Volume", range("mix:" + i + ":gain", m.gain, 0, 140)) + field("Pan", range("mix:" + i + ":pan", m.pan, -100, 100)) + btn("effects:" + i, "SlidersHorizontal", "FX")}</div>`,
    )
    .join("")}</div>`;
}
function song() {
  return `<div id="roll"><div class="sheet" style="grid-template-columns:var(--label) ${p.sections.map((a) => "minmax(" + Math.max(90, Math.min(260, a.bars * 17)) + "px," + a.bars + "fr)").join(" ")}">
<div class="sticky cap">${btn("add", "Plus", "Секция")}</div>${p.sections.map((a, j) => `<button class="col ${si === j ? "sel" : ""}" id="col${j}" draggable="true" data-a="section:${j}"><small>${String(j + 1).padStart(2, "0")} · ${a.meter}</small>${esc(a.kind)}</button>`).join("")}
${tracks.map((n, i) => `<div class="sticky tr" style="--c:${colors[i]}">${btn("track:" + i, ic[i], n) + btn("mute:" + i, "", "M", p.mix[i].mute ? "active" : "")}</div>${p.sections.map((a, j) => `<button class="cell ${j === si ? "sel" : ""}" style="--c:${colors[i]}" data-a="cell:${j}:${i}">${a.notes[i].length ? '<canvas data-wave="' + j + ":" + i + '" style="opacity:' + (a.on[i] && !p.mix[i].mute ? 1 : 0.19) + '"></canvas>' : ""}${a.locked[i] ? icon("Lock") : ""}</button>`).join("")}`).join("")}<div id="cursor" hidden></div></div></div>`;
}
function waves() {
  document.querySelectorAll<HTMLCanvasElement>("canvas").forEach((c) => {
    let [j, i] = c.dataset.wave.split(":").map(Number),
      a = j === -1 ? activeRiff() : p.sections[j],
      notes = a.notes[i],
      w = (c.width = c.clientWidth * 2),
      h = (c.height = c.clientHeight * 2),
      g = c.getContext("2d");
    g.fillStyle = colors[i];
    g.globalAlpha = 0.13;
    g.fillRect(0, 0, w, h);
    for (let b = 1; b < a.bars; b++) g.fillRect((w * b) / a.bars, 0, 2, h);
    let lo = 128,
      hi = 0;
    for (let n of notes) {
      lo = Math.min(lo, n.n);
      hi = Math.max(hi, n.n);
    }
    for (let n of notes) {
      g.globalAlpha = n.v / 130 + 0.1;
      let y = (hi - n.n + 1) / (hi - lo + 2);
      g.fillRect(
        (w * n.t) / ticks(a),
        4 + (h - 12) * y,
        Math.max(2, (w * n.d) / ticks(a) - 1),
        Math.max(3, Math.min(8, h / 9)),
      );
    }
  });
}
window.onresize = waves;
import { newLab, fromRiff, vote } from "./lab.ts";
import { moods, suggestedScale, contour, type Taste } from "./phrases.ts";
let draft: Section,
  choices: Section[] = [],
  choice = 0,
  withBand = false,
  labLoop = true,
  labSeconds = 150;
let tastes: Record<string, Taste> = {},
  pins: Section[] = [],
  ratings: Record<string, number> = {};
const activeRiff = () => choices[choice];
const taste = (): Taste => tastes[draft.style] ?? { weight: [], count: 0 };
const keyOf = (a: Section) =>
  JSON.stringify([a.style, a.key, a.scale, a.seed, a.cell.pos, a.cell.steps]);
async function refreshLab(parent?: Section, mate?: Section) {
  stop();
  let list = await job({
    lab: draft,
    taste: taste(),
    parent: parent?.cell,
    mate: mate?.cell,
  });
  choices = list;
  choice = 0;
  ui();
}
function labView() {
  const a = activeRiff();
  if (!a) return "<p>Подбор риффов…</p>";
  const rated = ratings[keyOf(a)];
  return `<header class="title"><div class="row"><h2>RIFF LAB</h2><small>100 кандидатов · ${taste().count} оценок</small></div>
 <div class="row">${btn("labNew", "Dices", "Новые риффы", "primary")}${btn("labBuild", "Sparkles", "Build Song", "green")}</div></header>
 <div class="labSettings">${select("lab:style", draft.style, Object.keys(styles))}${select("lab:mood", draft.mood, Object.keys(moods))}${select("lab:bars", String(draft.bars), ["2", "4", "8", "16"])}${select("lab:meter", draft.meter, Array.from(new Set([...meters, draft.meter])))}${field("Цепкость", range("lab:catchiness", draft.catchiness))}</div>
 <section class="panel labPanel"><div class="row wrap">${choices.map((v, j) => btn("labPick:" + j, "Play", String.fromCharCode(65 + j) + " · " + v.cell.score, j === choice ? "active" : "", "Слушать вариант " + (j + 1))).join("")}<span></span>${btn("labBand", "Drum", withBand ? "С группой" : "Только гитара", withBand ? "active" : "")}${btn("labSimilar", "Shuffle", "Похожий")}${btn("labPin", "Heart", "Сохранить")}</div>
 <canvas class="big" data-wave="-1:0"></canvas>
 <div class="row wrap">${btn("labVote:1", "", "Нравится", rated === 1 ? "active" : "")}${btn("labVote:-1", "", "Мимо", rated === -1 ? "active" : "")}${btn("labReset", "RefreshCw", "", "", "Сбросить оценки жанра")}<span></span>${btn("labShelf", "FolderOpen", "Мои риффы · " + pins.length)}${btn("labOpen", "ArrowRight", "В студию")}</div></section>
 <p>Число рядом с вариантом — оценка алгоритма из 100. Твои оценки влияют на следующий подбор в этом жанре. Сохрани два риффа, чтобы скрестить их.</p>
 </article><footer>${btn(playing ? "stop" : "labPlay", playing ? "Square" : "Play", "", "primary")}${btn("labLoop", "Repeat", "", labLoop ? "active" : "")}<b id="clock"></b><span></span>${field("BPM", num("lab:bpm", a.bpm, 40, 300))}${select("lab:key", a.key, keys, true)}${select("lab:scale", a.scale, Object.keys(scales))}${select("lab:tuning", a.tuning, Object.keys(tunings))}</footer>`;
}
function listen() {
  let a = structuredClone(activeRiff());
  a.on = tracks.map((_, j) => j === 0 || (withBand && [2, 3].includes(j)));
  play(false, false, a).catch(tell);
}
async function labAction(a: string, i: number) {
  if (a === "labEnter") {
    stop();
    tab = 4;
    if (!draft || !activeRiff()) {
      draft = newLab(s(), random());
      await refreshLab();
    }
    ui();
    $("article").scrollTop = 0;
    return;
  }
  const riff = activeRiff();
  if (a === "labPlay") return listen();
  if (a === "labPick") {
    choice = i;
    return listen();
  }
  if (a === "labBand") {
    withBand = !withBand;
    return listen();
  }
  if (a === "labLoop") {
    labLoop = !labLoop;
    ui();
    return;
  }
  if (a === "labNew" || a === "labSimilar") {
    draft.seed = random();
    await refreshLab(a === "labSimilar" ? riff : undefined);
    return;
  }
  if (a === "labVote" || a === "labReset") {
    let k = keyOf(riff);
    if (a === "labReset") {
      delete tastes[draft.style];
      for (let key of Object.keys(ratings))
        if (JSON.parse(key)[0] === draft.style) delete ratings[key];
    } else {
      let before = ratings[k] || 0;
      if (before === i) return;
      let t = vote(taste(), riff.cell, i - before);
      if (before) t.count--;
      ratings[k] = i;
      tastes[draft.style] = t;
    }
    await set("labRatings", { tastes, ratings });
    ui();
    return;
  }
  if (a === "labPin") {
    if (!pins.some((x) => keyOf(x) === keyOf(riff))) {
      pins.unshift(structuredClone(riff));
      await set("labPins", pins);
    }
    tell("Сохранено в «Мои риффы»");
    ui();
    return;
  }
  if (a === "labShelf")
    return modal(
      "Мои риффы",
      "<p>Для скрещивания выбери ритм текущего риффа и мелодию сохранённого. Подходит любой размер.</p>" +
        pins
          .map(
            (x, j) =>
              '<div class="row">' +
              btn(
                "labRecall:" + j,
                "Play",
                esc(x.style + " · " + x.seed),
                "wide",
              ) +
              btn("labCross:" + j, "Shuffle", "Скрестить") +
              btn("labForget:" + j, "Trash2") +
              "</div>",
          )
          .join(""),
    );
  if (a === "labForget") {
    pins.splice(i, 1);
    await set("labPins", pins);
    dialog.close();
    ui();
    return;
  }
  if (a === "labRecall") {
    dialog.close();
    draft = structuredClone(pins[i]);
    choices = [structuredClone(draft)];
    choice = 0;
    listen();
    return;
  }
  if (a === "labCross") {
    dialog.close();
    draft.seed = random();
    await refreshLab(riff, pins[i]);
    return;
  }
  if (a === "labBuild") {
    stop();
    ui();
    return modal(
      "Песня из риффа",
      field(
        "Примерная длина в секундах",
        num("labSeconds", labSeconds, 60, 600),
      ) +
        '<p>Первый куплет сохранит выбранную гитару под замком. Остальные секции разовьют её тему.</p><textarea id="labText" placeholder="Текст для куплетов и припевов, если нужен"></textarea>' +
        btn("labFinish", "Sparkles", "Создать песню", "primary"),
    );
  }
  if (a === "labOpen" || a === "labFinish") {
    stop();
    await save();
    let q = project("Riff " + riff.seed);
    q.seed = riff.seed;
    if (a === "labFinish") {
      q = fromRiff(
        riff,
        labSeconds,
        ($("dialog textarea") as HTMLTextAreaElement).value,
      );
      q.sections = await job({ list: q.sections, ids: order });
      dialog.close();
    } else {
      q.sections = [structuredClone(riff)];
      q.sections[0].on = tracks.map(
        (_, j) => j === 0 || (withBand && [2, 3].includes(j)),
      );
    }
    activate(q);
    return;
  }
}
async function labChange(k: string, v: any) {
  let candidate = structuredClone(draft);
  candidate[k] = typeof candidate[k] === "number" ? +v : v;
  if (k === "mood" && suggestedScale[v]) candidate.scale = suggestedScale[v];
  if (k === "style") {
    candidate.blend = "";
    candidate.mode = section(v).mode;
  }
  if (duration(candidate) > 100)
    throw Error("Сократи рифф до 100 секунд или увеличь темп");
  draft = candidate;
  await refreshLab();
}

function ui() {
  if (!p) return;
  if ($("#roll")) scroll = $("#roll").scrollLeft;
  let a = s(),
    top = $("article")?.scrollTop || 0;
  let nav = `<nav><strong>${icon("AudioLines")}RIFF <em>FORGE</em></strong><small class="app-version">${appVersion}</small>${btn("idea","Sparkles","IDEAS") + btn("arranger","Layers","ARRANGER") + btn("engine","Settings2","AI ENGINE")}${btn("labEnter", "", "RIFF LAB", tab === 4 ? "chosen" : "labBtn")}${labels.map((v, j) => btn("tab:" + j, "", v, tab === j ? "chosen" : "")).join("")}<span></span>${tab === 4 ? btn("tab:0", "X") : btn("projects", "FolderOpen") + btn("save", "Save") + btn("export", "Download")}</nav>`;
  if (tab === 4) {
    main.innerHTML = nav + "<article>" + labView();
    draw();
    waves();
    $("article").scrollTop = top;
    return;
  }
  main.innerHTML =
    nav +
    `
<article><header class="title"><div class="row">${btn("projects", "Disc3", esc(p.name), "name")}${btn("undo", "Undo2") + btn("redo", "Redo2")}</div><div class="row">${btn("jam", "Jam", jam ? "Save jam" : "Jam", jam ? "active" : "") + btn("empty", "", "Empty Project") + btn("idea", "Sparkles", "Новая идея", "primary")}</div></header>
<div class="bar row">${select(
      "section",
      si,
      p.sections.map((a, j) => j + 1 + " · " + a.kind),
      true,
    )}${select("style", a.style, Object.keys(styles))}${btn("edit", "Settings2", a.meter + " · " + a.bars + " т.") + btn("duplicate", "Copy") + btn("more", "Ellipsis")}<span></span>${btn("band", "Dices", "Generate Band", "green")}</div>
${[song, instruments, vocals, mixer][tab]()}</article>
<footer>${btn("home", "SkipBack") + btn(playing ? "pause" : "play", playing ? "Pause" : "Play", "", "primary") + btn("stop", "Square") + btn("loop", "Repeat", "", loop ? "active" : "")}<b id="clock"></b><span></span>${field("BPM", num("bpm", a.bpm, 40, 300)) + field("Key", select("key", a.key, keys, true)) + select("scale", a.scale, Object.keys(scales))}${btn("gen:" + (tab === 2 ? 6 : ti), "RefreshCw", tab === 2 ? "Vocals" : tracks[ti], "green quick", "Перегенерировать партию")}</footer>`;
  draw();
  if ($("#roll")) $("#roll").scrollLeft = scroll;
  $("article").scrollTop = top;
  waves();
}

let clip: { i: number; a: Section },
  presets: any[] = [],
  songOptions: any = {},
  noteIndex = 0;
async function regen(ids: number[], vary = true, mutate = false) {
  let a = structuredClone(s());
  if (ids.every((i) => a.locked[i]))
    throw Error("Сначала снимите замок с партии");
  if (vary)
    ids.forEach((i) => {
      if (!a.locked[i]) a.rev[i]++;
    });
  if (ids.length === 1 && !mutate) a.on[ids[0]] = true;
  let [next] = await job({ list: [a], ids, mutate });
  p.sections[si] = next;
}
const entry = (f: string, v: string) =>
  `<input data-f="${f}" value="${esc(v)}">`;
let midiGenWorker: Worker | undefined;

type Idea = { title: string; phrase: Section; program: number; source: "MidiGen" | "Arranger" | "MIDI" };
let selectedBackend: Backend = "auto";
const appleMobile = /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const studioBackend = () => selectedBackend === "auto" && appleMobile ? "int8" : selectedBackend;
let lastEngineReport = "Генерация ещё не запускалась.";

function terminateMidiGen() {
  midiGenWorker?.terminate();
  midiGenWorker = undefined;
}

async function storeIdea(idea: Idea) {
  const ideas = await get<Idea[]>("composer-ideas") ?? [];
  await set("composer-ideas", [idea, ...ideas].slice(0, 100));
  tell("Идея сохранена");
}

function acceptIdea(idea: Idea, newProject: boolean) {
  const phrase = structuredClone(idea.phrase);
  const dna = analyzePhrase(phrase.notes[0], phrase.meter);
  const target = newProject ? project(idea.title) : p;
  if (!newProject && target.mix[0].program !== idea.program)
    throw Error("Для другого инструмента откройте идею в новом проекте.");
  if (!newProject) checkpoint();
  target.mix[0].program = idea.program;
  if (newProject) target.empty = true;
  target.globals.musicalDna = JSON.stringify({ theme: idea.title, ...dna });
  Object.assign(phrase, { musicalDna: dna });
  target.sections.splice(newProject ? 0 : si + 1, 0, phrase);
  dialog.close();
  if (newProject) activate(target);
  else {
    si++;
    changed();
    ui();
  }
  queueMicrotask(() => { if (!dialog.open) arrangerDialog(); });
}

function ideaDialog() {
  terminateMidiGen();
  modal("Новая музыкальная идея", `<form class="midigen-form">
    <div class="grid">
      <label>Инструмент <select name="program">${[[30,"Электрогитара"],[27,"Чистая гитара"],[25,"Акустическая гитара"],[34,"Бас"],[0,"Фортепиано"],[81,"Синтезатор"],[19,"Орган"],[48,"Струнные"]].map(([id,name]) => `<option value="${id}">${name}</option>`).join("")}</select></label>
      <label>BPM <input type="number" name="tempo" value="120" min="40" max="300" required></label>
      <label>Размер <select name="meter">${meters.map(m => `<option>${m}</option>`).join("")}</select></label>
      <label>Тональность <select name="key"><option value="-1">Авто</option>${keys.map((key,i) => `<option value="${i}">${key}</option>`).join("")}</select></label>
      <label>Жанр аранжировки <select name="style">${Object.keys(styles).map(style => `<option>${esc(style)}</option>`).join("")}</select></label>
      <label>Такты <select name="bars">${[1,2,4,8,16].map(n => `<option ${n===4?"selected":""}>${n}</option>`).join("")}</select></label>
      <label>Повторы <select name="repeats">${[1,2,4,8].map(n => `<option ${n===4?"selected":""}>${n}</option>`).join("")}</select></label>
      <label>Плотность <select name="density"><option value="5">Редко</option><option value="8" selected>Средне</option><option value="12">Плотно</option></select></label>
      <label>Характер вариаций <select name="temperature"><option value=".75">Сдержанный</option><option value="1" selected>Обычный</option><option value="1.2">Свободный</option></select></label>
      <label>Варианты <select name="history" disabled></select></label>
    </div>
    <div class="row wrap"><button type="submit">Новая идея</button>
    <button type="button" name="variation">Вариация</button><button type="button" name="continue">Продолжить</button>
    <button type="button" name="stop">Stop</button><button type="button" name="listen">Прослушать</button>
    <button type="button" name="loop">Зациклить</button><button type="button" name="accept">Принять в новый проект</button>
    <button type="button" name="append">Вставить после секции</button><button type="button" name="save">В библиотеку</button></div>
    <button type="button" name="importIdea">Импорт MIDI как идеи</button><p role="status">Жанр управляет аранжировкой. Первая фраза создаётся MidiGen.</p>
    <small>MidiGen © 2026 Praveen Xavier · <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a></small></form>`);
  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const status = form.querySelector('[role="status"]')!;
  const history = form.elements.namedItem("history") as HTMLSelectElement;
  const btn = (name: string) => form.elements.namedItem(name) as HTMLButtonElement;
  const variants: Idea[] = [];
  const current = () => variants[Number(history.value)];
  let working = false;
  const controls = () => {
    history.disabled = working || !variants.length;
    form.querySelector<HTMLButtonElement>("[type=submit]")!.disabled = working;
    for (const name of ["listen","loop","accept","append","save","variation","continue"])
      btn(name).disabled = working || !current();
  };
  function launch(mode: "new" | "variation" | "continue", retryShort = true) {
    if (working || !form.reportValidity()) return;
    stop();
    const values = new FormData(form);
    const n = (key: string) => Number(values.get(key));
    const seed = random() >>> 0;
    const program = mode === "new" ? n("program") : current().program;
    const base = section(String(values.get("style")), seed, "Intro");
    base.bpm = n("tempo");
    base.meter = String(values.get("meter"));
    base.bars = n("bars");
    base.key = Math.max(0, n("key"));
    const previous = current()?.phrase;
    if (mode !== "new" && previous) base.notes[0] = previous.notes[0].slice(-32);
    else base.notes[0] = [{ t:0, d:120, n:(program === 34 ? 36 : 48) + base.key, v:82, a:"normal", i:0 }];
    if (duration(base) * n("repeats") > 100) { status.textContent = "Фраза с повторами длиннее 100 секунд. Сократите число повторов или тактов."; return; }
    const settings = studioSettings(base, 0, program, Math.min(128, base.bars * n("density")), seed);
    settings.backend = studioBackend();
    settings.minNotes = Math.min(settings.count, Math.max(4, base.bars * 2));
    settings.temperature = n("temperature");
    if (mode === "variation") settings.prompt = settings.prompt.slice(0, 8);
    const notes: MidiGenEvent[] = [];
    working = true;
    controls();
    status.textContent = "Запускаю MidiGen…";
    try {
      midiGenWorker ??= new Worker(new URL("./midigen/worker.ts", import.meta.url), { type: "module" });
      midiGenWorker.onmessage = ({ data }) => {
        if (data.type === "status") status.textContent = data.text;
        if (data.type === "note") {
          notes.push(data.event);
          status.textContent = `MidiGen · ${notes.length} / ${settings.count}`;
        }
        if (data.type === "done" || data.type === "error") {
          working = false;
          try {
            if (data.type === "error") { terminateMidiGen(); throw Error(data.text); }
            const stats = data.stats;
            lastEngineReport = `${stats.backend === "gpufp16" ? "GPU FP16 · KV-кеш на GPU" : stats.backend} · запуск ${(stats.loadMs/1000).toFixed(2)} с · фраза ${(stats.generationMs/1000).toFixed(2)} с · ${(stats.count*1000/Math.max(1,stats.generationMs)).toFixed(1)} событий/с`;
            let phrase: Section;
            try {
              phrase = fitIdea(base, notes, n("repeats"));
            } catch (error) {
              if (!retryShort) throw error;
              launch(mode, false);
              return;
            }
            if (n("key") < 0) {
              const [{ key, scale }] = analyzePhrase(phrase.notes[0], phrase.meter).hypotheses;
              phrase.key = key;
              phrase.scale = scale;
            }
            const title = `Идея ${variants.length + 1}`;
            variants.push({ title, phrase, program, source: "MidiGen" });
            history.add(new Option(title, String(variants.length - 1), true, true));
            status.textContent = `${title} · ${phrase.bars} т. · ${lastEngineReport}`;
          } catch (error) { lastEngineReport = status.textContent = String(error); }
          controls();
        }
      };
      midiGenWorker.onerror = error => {
        terminateMidiGen();
        working = false;
        lastEngineReport = status.textContent = error.message || "Процесс MidiGen остановлен браузером";
        controls();
      };
      midiGenWorker.postMessage(settings);
    } catch (error) {
      working = false;
      lastEngineReport = status.textContent = String(error);
      controls();
    }
  }
  form.onsubmit = e => { e.preventDefault(); launch("new"); };
  btn("variation").onclick = () => launch("variation");
  btn("continue").onclick = () => launch("continue");
  btn("stop").onclick = () => { terminateMidiGen(); stop(); working = false; controls(); status.textContent = "Остановлено"; };
  btn("listen").onclick = () => playIdea(current(), false);
  btn("loop").onclick = () => playIdea(current(), true);
  btn("accept").onclick = () => { try { acceptIdea(current(), true); } catch(e) { tell(e); } };
  btn("append").onclick = () => { try { acceptIdea(current(), false); } catch(e) { tell(e); } };
  btn("importIdea").onclick = () => {
    if (working) return;
    const picker = document.createElement("input");
    picker.type = "file";
    picker.accept = ".mid,.midi";
    picker.onchange = async () => {
      try {
        const file = picker.files?.[0];
        if (!file || working || !form.isConnected || !dialog.open) return;
        const [phrase] = readMidi(await file.arrayBuffer());
        phrase.on.fill(false);
        phrase.on[0] = phrase.locked[0] = true;
        const title = file.name;
        variants.push({title,phrase,program:Number(new FormData(form).get("program")),source:"MIDI"});
        history.add(new Option(title,String(variants.length-1),true,true));
        status.textContent = "Импортирована первая секция MIDI";
        controls();
      } catch(error) { status.textContent = String(error); }
    };
    picker.click();
  };
  btn("save").onclick = () => void storeIdea(current()).catch(tell);
  const close = () => { terminateMidiGen(); stop(); ui(); };
  form.closest("dialog")!.addEventListener("close", close, { once: true });
  controls();
}

function playIdea(idea: Idea, loop: boolean) {
  play(false, false, idea.phrase, loop, idea.program).catch(tell);
}

async function libraryDialog() {
  const ideas = await get<Idea[]>("composer-ideas") ?? [];
  modal("Библиотека идей", ideas.length ? ideas.map((idea,i) => `<p>${esc(idea.title)} · ${idea.phrase.bars} т. · ${esc(idea.source)} ${btn("ideaLoad:"+i,"Plus","В новый проект")}</p>`).join("") : "<p>Сохранённых идей пока нет.</p>");
}

function arrangerDialog() {
  const dna = analyzePhrase(s().notes[0], s().meter);
  modal("ARRANGER", `<p>${dna.hypotheses.map(h => esc(keys[h.key] + " " + h.scale)).join(" / ")} · ${dna.density.toFixed(1)} нот/такт</p>
    <div class="row wrap">${btn("accompany:2","Music","Добавить бас") + btn("accompany:3","Drum","Добавить ударные") + btn("accompany:9","Layers","Добавить группу") + btn("accompany:1","Guitar","Вторая гитара") + btn("accompany:4","Piano","Клавишные") + btn("accompany:5","Music","Соло") + btn("develop","ArrowRight","Развить композицию")}</div>`);
}

let proposals: ReturnType<typeof develop> = [];
let proposalSource: Section | undefined;
function developmentDialog() {
  if (!s().notes[0].length) throw Error("Сначала примите музыкальную идею.");
  proposalSource = s();
  proposals = develop(s());
  modal("Развить композицию", proposals.map((v,i) => `<h3>${v.label} · ${v.section.bars} т.</h3><p>${v.detail}</p><div class="row wrap">${btn("proposalPlay:"+i,"Play","Прослушать") + btn("proposalTogether:"+i,"Play","С предыдущей секцией") + btn("proposalInsert:"+i,"Plus","Вставить") + btn("proposalSave:"+i,"Heart","Сохранить")}</div>`).join(""));
}

function engineDialog() {
  modal("AI ENGINE", `<label>Режим <select id="engine-mode"><option value="auto">Auto · ${appleMobile ? "CPU INT8 на iPhone/iPad" : "GPU FP32 → CPU INT8"}</option><option value="gpufp16">GPU FP16 · эксперимент</option><option value="webgpu">GPU FP32 · гибрид</option><option value="int8">CPU INT8</option><option value="wasm">CPU FP32</option></select></label><p role="status">${esc(lastEngineReport)}</p>
    <div class="row wrap">${btn("engineCheck","Settings2","Проверить GPU") + btn("engineTest","Play","Тест генерации") + btn("engineUnload","X","Выгрузить") + btn("engineClear","Trash2","Очистить кеш модели")}</div>`);
  const mode = dialog.querySelector<HTMLSelectElement>("#engine-mode")!;
  mode.value = selectedBackend;
  mode.onchange = () => { selectedBackend = mode.value as Backend; void set("midigen-backend",selectedBackend).catch(tell); };
}

function openMidiGen(track: number) {
  const source = s();
  if (source.locked[track]) throw Error("Сначала снимите замок с гитарной дорожки.");
  if (!source.notes[track].length) throw Error("Сначала добавьте ноты на выбранную гитарную дорожку.");
  const sourceProject = p;
  const sourceNotes = JSON.stringify(source.notes[track]);
  const snapshot = structuredClone(source);
  const program = p.mix[track].program;
  modal("Продолжить рифф · MidiGen", `
    <form class="midigen-form">
      <p>Модель продолжит последние 64 ноты выбранной гитары. При первом запуске скачает 209 МБ весов.</p>
      <div class="grid">
        <label>Новые ноты <input name="count" type="number" min="1" max="128" value="32" required></label>
        <label>Seed <input name="seed" type="number" min="0" max="4294967295" value="${random() >>> 0}" required></label>
      </div>
      <div class="row wrap">
        <button type="submit" class="primary">Сгенерировать</button>
        <button type="button" name="cancel" disabled>Stop</button>
        <button type="button" name="listen" disabled>Послушать в миксе</button>
        <button type="button" name="insert" disabled>Вставить</button>
      </div>
      <p role="status">Готово к запуску</p>
      <small>MidiGen © 2026 Praveen Xavier · <a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener">CC BY-NC 4.0</a> · <a href="https://huggingface.co/dennis-xavier/MidiGen" target="_blank" rel="noopener">Веса и описание модели</a></small>
    </form>`);
  const form = dialog.querySelector<HTMLFormElement>("form")!;
  const button = (selector: string) => form.querySelector<HTMLButtonElement>(selector)!;
  const generate = button("[type=submit]");
  const cancel = button("[name=cancel]");
  const listen = button("[name=listen]");
  const insert = button("[name=insert]");
  const status = form.querySelector('[role="status"]')!;
  let events: MidiGenEvent[] = [];
  let working = false;
  let audition = false;
  const controls = () => {
    generate.disabled = working;
    cancel.disabled = !working && !audition;
    listen.disabled = insert.disabled = working || !events.length;
  };
  const stopWorker = () => {
    midiGenWorker?.terminate();
    midiGenWorker = undefined;
    working = false;
    controls();
  };
  dialog.addEventListener("close", () => {
    if (working) stopWorker();
    if (audition) {
      stop();
      ui();
    }
  }, { once: true });
  cancel.onclick = () => {
    if (audition && !working) {
      stop();
      audition = false;
      controls();
      ui();
      return;
    }
    stopWorker();
    status.textContent = `Остановлено · ${events.length} нот`;
  };
  form.onsubmit = event => {
    event.preventDefault();
    if (working) return;
    if (audition) {
      stop();
      audition = false;
      ui();
    }
    const values = new FormData(form);
    const settings = studioSettings(snapshot, track, program, Number(values.get("count")), Number(values.get("seed")));
    settings.backend = studioBackend();
    events = [];
    working = true;
    status.textContent = "Запускаю MidiGen…";
    controls();
    try {
      midiGenWorker ??= new Worker(new URL("./midigen/worker.ts", import.meta.url), { type: "module" });
      midiGenWorker.onmessage = ({ data }) => {
        if (!working) return;
        if (data.type === "status") status.textContent = data.text;
        if (data.type === "note") {
          events.push(data.event);
          status.textContent = `Генерация · ${events.length} / ${settings.count} нот`;
        }
        if (data.type === "done" || data.type === "error") {
          working = false;
          if (data.type === "error") terminateMidiGen();
          const { count, generationMs, ended } = data.stats || {};
          const bars = count ? appendGuitar(snapshot, track, events).bars - snapshot.bars : 0;
          const length = bars ? ` · секция +${bars} т.` : "";
          status.textContent = data.type === "error"
            ? data.text
            : count
              ? `${count} нот · ${(generationMs / 1000).toFixed(1)} с${length}`
              : ended ? "Модель завершила мотив на первой ноте. Попробуйте другой Seed." : "Нет новых нот.";
          controls();
        }
      };
      midiGenWorker.onerror = event => {
        stopWorker();
        status.textContent = event.message || "Браузер остановил MidiGen.";
      };
      midiGenWorker.postMessage(settings);
    } catch (error) {
      stopWorker();
      status.textContent = String(error);
    }
  };
  listen.onclick = () => {
    if (working || !events.length) return;
    audition = true;
    controls();
    play(false, false, appendGuitar(snapshot, track, events), false).catch(tell);
  };
  insert.onclick = () => {
    const index = p.sections.indexOf(source);
    if (p !== sourceProject || index < 0 || source.locked[track] ||
        source.bpm !== snapshot.bpm || source.meter !== snapshot.meter ||
        JSON.stringify(source.notes[track]) !== sourceNotes) {
      status.textContent = "Исходная партия изменилась. Откройте MidiGen заново.";
      return;
    }
    if (!events.length || working) return;
    checkpoint();
    stop();
    audition = false;
    const result = appendGuitar(source, track, events);
    source.notes[track] = result.notes[track];
    source.bars = result.bars;
    source.on[track] = true;
    prepared.clear();
    si = index;
    changed();
    dialog.close();
    ui();
  };
}

function edit() {
  let a = s();
  modal(
    "Секция " + (si + 1),
    `<div class="grid">${field("Тип", select("kind", a.kind, parts)) + field("Такты", num("bars", a.bars, 1, 128)) + field("Темп", num("bpm", a.bpm, 40, 300)) + field("Размер", select("meter", a.meter, Array.from(new Set([...meters, a.meter])))) + field("Свой размер", entry("meter", a.meter)) + field("Характер", select("mood", a.mood || "По жанру", Object.keys(moods))) + field("Цепкость", range("catchiness", a.catchiness ?? 76)) + field("Энергия", range("energy", a.energy)) + field("Стиль", select("style", a.style, Object.keys(styles))) + field("Второй стиль", select("blend", a.blend, ["", ...Object.keys(styles)])) + field("Seed", num("seed", a.seed, 0, 2147483647)) + field("Ступени от 0", entry("chords", a.chords.join(" ")))}</div><p>Темп меняет длину звучания. Изменение размера, числа тактов, тональности или лада пересобирает свободные партии. Для других параметров нажмите Generate Band.</p><div class="row wrap">${tracks.map((x, i) => btn("on:" + i, ic[i], x, a.on[i] ? "active" : "")).join("")}</div><br>${btn("band", "Dices", "Generate Band", "primary")}`,
  );
}
async function projects() {
  let stored = (await dbkeys()).filter((k) => String(k).startsWith("song:"));
  modal(
    "Проекты",
    field("Название", entry("name", p.name)) +
      '<div class="row wrap">' +
      btn("new", "Plus", "Новый") +
      btn("copy", "Copy", "Копия") +
      btn("import", "FolderOpen", "JSON / MIDI") +
      btn("collection", "Heart", "Риффы") + btn("ideaLibrary","Heart","Библиотека идей") + btn("song","Sparkles","Generate Song") +
      "</div><h3>На устройстве</h3>" +
      (
        await Promise.all(
          stored.map(
            async (k) =>
              '<div class="row">' +
              btn(
                "load:" + String(k).slice(5),
                "Disc3",
                esc((await get<Project>(k)).name),
                "wide",
              ) +
              (k === "song:" + projectId
                ? ""
                : btn("delete:" + String(k).slice(5), "Trash2")) +
              "</div>",
          ),
        )
      ).join("") +
      "<h3>Демо</h3>" +
      demos.map((x, i) => btn("demo:" + i, "FileMusic", x, "wide")).join(""),
  );
}
function songDialog(empty = false) {
  songOptions = {
    empty,
    name: "",
    key: s().key,
    scale: s().scale,
    meter: s().meter,
    style: s().style,
    blend: s().blend,
    bpm: s().bpm,
    seconds: 150,
    seed: random(),
    lyrics: s().lyrics,
    mood: s().mood || "По жанру",
    catchiness: s().catchiness ?? 76,
  };
  modal(
    empty ? "Empty Project" : "Generate Song",
    '<div class="grid">' +
      field("Название", '<input data-f="o:name" placeholder="Untitled">') +
      field(
        "Стиль",
        select("o:style", songOptions.style, Object.keys(styles)),
      ) +
      field(
        "Второй стиль",
        select("o:blend", songOptions.blend, ["", ...Object.keys(styles)]),
      ) +
      field(
        "Характер",
        select("o:mood", songOptions.mood, Object.keys(moods)),
      ) +
      field("Цепкость", range("o:catchiness", songOptions.catchiness)) +
      field("Секунды", num("o:seconds", 150, 5, 600)) +
      field("BPM", num("o:bpm", s().bpm, 40, 300)) +
      field("Seed", num("o:seed", songOptions.seed, 0, 2147483647)) +
      field("Тональность", select("o:key", s().key, keys, true)) +
      field("Лад", select("o:scale", s().scale, Object.keys(scales))) +
      field(
        "Размер",
        select("o:meter", s().meter, [...new Set([...meters, s().meter])]),
      ) +
      (empty
        ? "</div>"
        : '</div><p>Текст для куплетов и припевов. Новая песня сохранится отдельно.</p><textarea data-f="o:lyrics">' +
          esc(songOptions.lyrics) +
          "</textarea>") +
      btn("compose", "Sparkles", "Создать проект", "primary"),
  );
}
function modePrograms(a: Section) {
  p.mix[4].program = [89, 48, 4, 81, 18, 87, 11, 110, 52, 0][a.mode[4]];
}
async function moved(from: number, to: number) {
  stop();
  checkpoint();
  let [a] = p.sections.splice(from, 1);
  p.sections.splice(to, 0, a);
  si = to;
  changed();
  ui();
}
function upload(kind: string) {
  let f = document.createElement("input");
  f.type = "file";
  f.accept = kind === "bank" ? ".sf2,.sf3" : ".json,.mid,.midi";
  f.onchange = () =>
    run(async () => {
      let file = f.files[0];
      if (!file) return;
      stop();
      let data = await file.arrayBuffer();
      if (kind === "bank") {
        bank = await job({ base, bank: data });
        prepared.clear();
        await set("bank", data);
        ui();
        tell("Загружен " + file.name);
        return;
      }
      let q: Project;
      if (file.name.endsWith(".json")) {
        q = JSON.parse(new TextDecoder().decode(data));
        if (
          !Array.isArray(q.sections) ||
          !q.sections.length ||
          q.sections.length > 512 ||
          !Number.isFinite(q.master) ||
          typeof q.name !== "string" ||
          !Array.isArray(q.mix) ||
          q.mix.some((m) =>
            Object.values(m).some(
              (v) => typeof v !== "boolean" && !Number.isFinite(v),
            ),
          ) ||
          q.mix?.length !== 9 ||
          q.sections.some(
            (a) =>
              !Number.isInteger(a.bars) ||
              a.bars < 1 ||
              a.bars > 2000 ||
              !Number.isFinite(a.bpm) ||
              a.bpm > 300 ||
              !keys[a.key] ||
              typeof a.lyrics !== "string" ||
              !Array.isArray(a.params) ||
              a.params.length !== 9 ||
              a.params.some(
                (row) =>
                  !Array.isArray(row) ||
                  row.length !== 12 ||
                  row.some((v) => !Number.isFinite(v)),
              ) ||
              !Object.hasOwn(tunings, a.tuning) ||
              !Object.hasOwn(styles, a.style) ||
              !Object.hasOwn(scales, a.scale) ||
              !Array.isArray(a.chords) ||
              !a.chords.length ||
              a.chords.some((v) => !Number.isInteger(v) || Math.abs(v) > 14) ||
              !Array.isArray(a.notes) ||
              a.notes?.length !== 9 ||
              !styles[a.style] ||
              !parts.includes(a.kind) ||
              !scales[a.scale] ||
              !validMeter(a.meter) ||
              duration(a) > 100 ||
              a.bpm < 40 ||
              !Number.isFinite(duration(a)) ||
              a.notes.some(
                (x, i) =>
                  !Array.isArray(x) ||
                  x.some(
                    (n) =>
                      !Number.isFinite(n.n + n.d + n.t + n.v) ||
                      n.t < 0 ||
                      n.n < 0 ||
                      n.n > 127 ||
                      n.d <= 0 ||
                      ([6, 7].includes(i) && typeof n.syl?.text !== "string"),
                  ),
              ),
          )
        )
          throw Error("Формат проекта не поддерживается");
      } else {
        q = project(file.name);
        q.sections = await job({ list: readMidi(data), ids: order });
      }
      await save();
      activate(q);
    });
  f.click();
}
const validMeter = (v: string) =>
  /^([1-9]|[12][0-9]|3[0-2])\/(2|4|8|16)$/.test(v);
async function action(str: string) {
  let [a, arg, extra] = str.split(":"),
    i = Number(arg),
    z = s();
  if (a === "whole" || a === "local") {
    whole = a === "whole";
    ui();
    return;
  }
  if (a === "idea") return ideaDialog();
  if (a === "ideaLibrary") return libraryDialog();
  if (a === "ideaLoad") {
    const idea = (await get<Idea[]>("composer-ideas"))?.[i];
    if (idea) acceptIdea(idea, true);
    return;
  }
  if (a === "arranger") return arrangerDialog();
  if (a === "develop") return developmentDialog();
  if (a === "engine") return engineDialog();
  if (a === "engineTest") { dialog.close(); return ideaDialog(); }
  if (a === "engineUnload") {
    terminateMidiGen();
    lastEngineReport = "Модель выгружена";
    dialog.querySelector('[role="status"]')!.textContent = lastEngineReport;
    return;
  }
  if (a === "engineClear") {
    terminateMidiGen();
    await Promise.all([caches.delete("midigen-weights-v1"), caches.delete("midigen-model-v3-int8")]);
    for (const name of (await caches.keys()).filter(n => n.startsWith("riff-forge-"))) {
      const cache = await caches.open(name);
      for (const request of await cache.keys())
        if (new URL(request.url).pathname.includes("midigen-v3-")) await cache.delete(request);
    }
    dialog.querySelector('[role="status"]')!.textContent = "Кеш весов очищен";
    return;
  }
  if (a === "engineCheck") {
    const output = dialog.querySelector('[role="status"]')!;
    try {
      const gpu = (navigator as any).gpu;
      const adapter = await gpu?.requestAdapter();
      if (!adapter) throw Error("GPUAdapter недоступен");
      const device = await adapter.requestDevice();
      try {
        output.textContent = `GPUDevice доступен · shader-f16: ${adapter.features.has("shader-f16") ? "да" : "нет"} · maxBufferSize: ${device.limits.maxBufferSize} байт. Для проверки модели запустите генерацию.`;
      } finally { device.destroy(); }
    } catch(error) { output.textContent = String(error); }
    return;
  }
  if (a === "accompany") {
    if (!z.notes[0].length) throw Error("Сначала добавьте музыкальную основу.");
    const ids = (i === 9 ? [3,2,1,4] : [i]).filter(track => !z.locked[track]);
    if (!ids.length) return;
    const next = structuredClone(z);
    const dna = analyzePhrase(next.notes[0], next.meter);
    const scale = [...scales[next.scale]].map(n => parseInt(n,16));
    next.chords = dna.roots.map(root => {
      if (root === null) return 0;
      const interval = (root - next.key + 12) % 12;
      return scale.reduce((best, value, index) => Math.abs(value-interval) < Math.abs(scale[best]-interval) ? index : best,0);
    });
    if (!next.chords.length) next.chords = [0];
    for (const track of ids) { next.on[track] = true; next.rev[track]++; }
    const [result] = await job({ list: [next], ids });
    checkpoint();
    stop();
    p.sections[si] = result;
    changed(); ui();
    return;
  }
  if (a.startsWith("proposal")) {
    const candidate = proposals[i];
    if (!candidate) return;
    if (a === "proposalTogether") {
      if (!proposalSource) return;
      const pair = structuredClone(proposalSource);
      const offset = ticks(pair);
      pair.bars += candidate.section.bars;
      if (duration(pair) > 100) throw Error("Две секции длиннее 100 секунд.");
      pair.notes = pair.notes.map((notes, track) => [
        ...(pair.on[track] ? notes : []),
        ...(candidate.section.on[track] ? candidate.section.notes[track].map(n => ({...n,t:n.t+offset})) : []),
      ]);
      pair.on = pair.notes.map(notes => !!notes.length);
      void play(false,false,pair,false).catch(tell);
      return;
    }
    if (a === "proposalPlay") { void play(false,false,candidate.section,false).catch(tell); return; }
    if (a === "proposalSave") return storeIdea({title:candidate.label, phrase:candidate.section, program:p.mix[0].program,source:"Arranger"});
    const sourceIndex = p.sections.indexOf(proposalSource);
    if (sourceIndex < 0) throw Error("Исходная секция изменилась.");
    checkpoint();
    stop();
    p.sections.splice(sourceIndex + 1,0,structuredClone(candidate.section));
    si = sourceIndex + 1;
    changed(); ui();
    return;
  }
  if (a === "empty") return songDialog(true);
  if (a === "midigen") return openMidiGen(i);
  if (
    [
      "inherit",
      "gen",
      "mutate",
      "lock",
      "lockAll",
      "clear",
      "on",
      "sing",
    ].includes(a)
  ) {
    if (a === "sing" && !z.lyrics.trim()) throw Error("Введите текст");
    if (a === "sing") i = 6;
    checkpoint();
    const targets =
      whole && ["gen", "mutate", "sing"].includes(a) ? p.sections : [z];
    for (const part of targets) {
      if (a === "lockAll") {
        part.locked.fill(!part.locked.every(Boolean));
        continue;
      }
      if (a === "lock") {
        part.locked[i] = !part.locked[i];
        continue;
      }
      if (part.locked[i]) continue;
      if (a === "on") {
        part.on[i] = !part.on[i];
        if (dialog.open) edit();
        enqueue(part, i, 0);
        continue;
      }
      if (a === "clear") {
        part.notes[i] = [];
        dirty.get(part)?.delete(i);
        enqueue(part, i, 0);
        continue;
      }
      if (a === "inherit") {
        inherit(part, i);
        if (i === 6 && !part.locked[7]) {
          inherit(part, 7);
          if (part.notes[7].length) enqueue(part, 7, 1);
        }
        if (!part.notes[i].length) continue;
      }
      if (a === "sing" && !part.lyrics.trim()) continue;
      if (a === "gen" || a === "mutate") part.rev[i]++;
      if (a === "gen" || a === "sing") part.on[i] = true;
      enqueue(part, i, a === "mutate" ? 2 : 1);
      if (a === "sing" && !part.locked[7] && (!p.empty || part.on[7]))
        enqueue(part, 7, 1);
    }
    changed();
    ui();
    flush();
    return;
  }
  if (a.startsWith("lab")) return labAction(a, i);
  if (a === "close") {
    dialog.close();
    ui();
    return;
  }
  if (
    [
      "save",
      "json",
      "wav",
      "mp3",
      "midi",
      "projects",
      "compose",
      "load",
      "copy",
      "new",
      "band",
    ].includes(a)
  ) {
    await flush();
    while (running) await new Promise((r) => setTimeout(r, 20));
  }
  if (a === "save") {
    await save();
    tell("Проект сохранён");
    return;
  }
  if (a === "play" || a === "preview") {
    if (a === "preview" && !z.notes[6].length)
      throw Error("Сначала Generate Vocals");
    play(a === "preview").catch(tell);
    return;
  }
  if (a === "jam") {
    if (jam && currentJam) {
      library.push(structuredClone(currentJam));
      await set("riffs", library);
      tell("Секция в коллекции");
      return;
    }
    play(false, true).catch(tell);
    return;
  }
  if (a === "pause") {
    pause();
    return;
  }
  if (a === "loop") {
    loop = !loop;
    ui();
    return;
  }
  if (a === "stop" || a === "home") {
    toast.hidden = true;
    stop();
    if (a === "home") {
      si = 0;
      scroll = 0;
      if ($("#roll")) $("#roll").scrollLeft = 0;
    }
    ui();
    return;
  }
  if (a === "tab") {
    if (tab === 4) stop();
    tab = i;
    ui();
    $("article").scrollTop = 0;
    return;
  }
  if (a === "section" || a === "cell") {
    if (playing && tab === 4) stop();
    si = i;
    paused = 0;
    if (extra !== undefined) {
      let k = +extra;
      tab = [6, 7].includes(k) ? 2 : 1;
      if (tab === 1) ti = k;
    }
    ui();
    return;
  }
  if (a === "track") {
    tab = [6, 7].includes(i) ? 2 : 1;
    if (tab === 1) ti = i;
    ui();
    return;
  }
  if (a === "projects") {
    await save();
    return projects();
  }
  if (a === "edit") return edit();
  if (a === "more")
    return modal(
      z.kind,
      '<div class="row wrap">' +
        btn("left", "ArrowLeft", "Влево") +
        btn("right", "ArrowRight", "Вправо") +
        btn("continue", "Plus", "Continue") +
        btn("variation", "Shuffle", "Вариация") +
        btn("fav", "Heart", "В коллекцию") +
        btn("preset", "Save", "Пресет") +
        btn("collection", "FolderOpen", "Коллекция") +
        btn("lockAll", "Lock", "Замки") +
        btn("sectionMidi","Download","MIDI секции") +
        btn("trackMidi:"+ti,"Download","MIDI дорожки") +
        btn("remove", "Trash2", "Удалить секцию") +
        "</div>",
    );
  if (a === "song") return songDialog();
  if (a === "collection")
    return modal(
      "Коллекция",
      "<h3>Секции</h3>" +
        library
          .map((r, j) =>
            btn(
              "riff:" + j,
              "Heart",
              esc(r.kind + " · " + r.style + " · " + r.seed),
              "wide",
            ),
          )
          .join("") +
        "<h3>Пресеты</h3>" +
        presets
          .map((r, j) =>
            btn(
              "presetLoad:" + j,
              "Layers",
              esc(r.style + " · " + (j + 1)),
              "wide",
            ),
          )
          .join(""),
    );
  if (a === "effects")
    return modal(
      tracks[i],
      '<div class="grid">' +
        ["space", "delay", "chorus", "drive", "comp", "eq"]
          .map((k, j) =>
            field(
              ["Reverb", "Delay", "Chorus", "Distortion", "Compressor", "EQ"][
                j
              ],
              range("mix:" + i + ":" + k, p.mix[i][k], j === 5 ? -100 : 0),
            ),
          )
          .join("") +
        "</div>",
    );
  if (a === "note") {
    noteIndex = i;
    let n = z.notes[6][i];
    return modal(
      n.syl.text,
      '<div class="grid">' +
        field("MIDI", num("note:n", n.n, 25, 90)) +
        field("Старт • 480 PPQ", num("note:t", n.t, 0, ticks(z) - 1)) +
        field("Длина", num("note:d", n.d, 1, ticks(z) - n.t)) +
        "</div>",
    );
  }
  if (a === "export")
    return modal(
      "Экспорт",
      '<div class="row wrap">' +
        btn("wav:-1", "Download", "WAV", "primary") +
        btn("mp3:-1", "Music", "MP3") +
        btn("midi", "Music", "MIDI") +
        btn("json", "Save", "JSON") +
        btn("wav:-2", "Layers", "ZIP · 9 WAV") +
        '</div><p>Отдельные WAV включают эффекты и панораму, без мастер-громкости и Mute / Solo. Длинные ZIP лучше собирать на компьютере.</p><div class="row wrap">' +
        tracks.map((v, j) => btn("wav:" + j, ic[j], v)).join("") +
        "</div>",
    );
  if (a === "accent") {
    let t = document.querySelector("textarea");
    t.setRangeText("́", t.selectionStart, t.selectionEnd, "end");
    t.focus();
    t.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  if (a === "copyTrack") {
    clip = { i, a: structuredClone(z) };
    tell("Скопировано. Выберите секцию и нажмите Layers.");
    return;
  }
  if (a === "mute" || a === "solo") {
    checkpoint();
    p.mix[i][a] = !p.mix[i][a];
    balance();
    changed();
    ui();
    return;
  }
  if (a !== "on") dialog.close();
  if (a === "json")
    return download(
      p.name + ".json",
      new Blob([JSON.stringify(p)], { type: "application/json" }),
    );
  if (a === "sectionMidi" || a === "trackMidi") {
    const exportProject = structuredClone(p);
    exportProject.sections = a === "sectionMidi" ? [structuredClone(z)] : exportProject.sections;
    if (a === "trackMidi") for (const part of exportProject.sections)
      part.on = part.on.map((_,track)=>track === i);
    return download(p.name + (a === "sectionMidi" ? "-section" : "-track-"+(i+1)) + ".mid", midi(exportProject));
  }
  if (a === "midi") return download(p.name + ".mid", midi(p));
  if (a === "bank" || a === "import") return upload(a);
  stop();
  if (a === "resetbank") {
    bank = await job({ base });
    prepared.clear();
    await del("bank");
    ui();
    return;
  }
  if (a === "wav" || a === "mp3") {
    ui();
    let file = await audioFile(p, i, render, (k) =>
      tell("Рендер " + (k + 1) + " / " + p.sections.length, 120000),
    );
    if (a === "mp3") {
      tell("MP3 • 192 кбит/с", 120000);
      const encoder = new Worker(new URL("./mp3.ts", import.meta.url), {
        type: "module",
      });
      try {
        const result = await new Promise<Blob>((ok, no) => {
          encoder.onmessage = (e) =>
            e.data instanceof Blob ? ok(e.data) : no(Error(e.data));
          encoder.onerror = (e) => no(Error(e.message));
          encoder.postMessage(file);
        });
        download(p.name + ".mp3", result);
        tell("MP3 готов");
      } finally {
        encoder.terminate();
      }
      return;
    }
    download(
      p.name + (i >= 0 ? " " + tracks[i] : "") + (i === -2 ? ".zip" : ".wav"),
      file,
    );
    tell("Готово");
    return;
  }
  if (a === "delete") {
    if (confirm("Удалить проект?")) await del("song:" + arg);
    return projects();
  }
  if (["load", "compose", "new", "copy", "demo"].includes(a)) {
    await save();
    if (a === "load") return activate(await get("song:" + arg), arg);
    if (a === "demo") return demo(i);
    if (a === "copy")
      return activate({ ...structuredClone(p), name: p.name + " · копия" });
    let o =
      a === "new"
        ? {
            style: z.style,
            seed: random(),
            seconds: 10,
            bpm: z.bpm,
            lyrics: "",
            blend: "",
          }
        : songOptions;
    let q = project(
      o.name?.trim() || (o.empty ? "Untitled" : "Forge " + o.seed),
    );
    q.seed = o.seed;
    let list = arrange(
      o.style,
      o.bpm,
      o.seconds,
      o.seed,
      o.blend,
      o.lyrics,
      +(o.key ?? z.key),
      o.scale ?? z.scale,
      o.meter ?? z.meter,
    );
    if (o.mood)
      for (const part of list) {
        part.mood = o.mood;
        part.catchiness = o.catchiness;
        part.motif = contour(part.style, q.seed, part.mood);
      }
    if (o.empty) {
      q.empty = true;
      const proto = Object.assign(section(o.style, o.seed), {
        bpm: o.bpm,
        meter: o.meter,
      });
      const unit = duration(proto) / proto.bars;
      let bars = Math.max(1, Math.round(o.seconds / unit));

      for (let j = 0; bars > 0; j++) {
        const part = structuredClone(list[Math.min(j, list.length - 1)]);
        part.bpm = o.bpm;
        part.meter = o.meter;
        part.lyrics = "";
        part.bars = Math.min(
          bars,
          Math.max(1, Math.floor(60 / unit)),
          Math.max(1, Math.round(bars / Math.max(1, list.length - j))),
        );
        bars -= part.bars;
        q.sections.push(part);
      }
    } else q.sections = await job({ list, ids: order });
    q.mix[4].program = [89, 48, 4, 81, 18, 87, 11, 110, 52, 0][list[0].mode[4]];
    activate(q);
    return;
  }
  if (a === "left" || a === "right")
    return moved(
      si,
      clamp(si + (a === "left" ? -1 : 1), 0, p.sections.length - 1),
    );
  if (a === "undo" || a === "redo") {
    let [from, to] = a === "undo" ? [back, ahead] : [ahead, back];
    if (from.length) {
      to.push(p);
      p = from.pop();
      si = Math.min(si, p.sections.length - 1);
    }
  } else {
    checkpoint();
    if (a === "fav") {
      library.push(structuredClone(z));
      await set("riffs", library);
      tell("Сохранено в коллекцию");
    }
    if (a === "preset") {
      let { style, blend, params, mode, tuning, energy } = z;
      presets.push(
        structuredClone({ style, blend, params, mode, tuning, energy }),
      );
      await set("presets", presets);
      tell("Пресет сохранён");
    }
    if (a === "presetLoad") {
      Object.assign(z, structuredClone(presets[i]));
      await regen(order);
    }
    if (a === "paste" && !z.locked[i]) {
      if (!clip || clip.i !== i || ticks(clip.a) !== ticks(z))
        throw Error("Скопируйте ту же дорожку с равным числом долей");
      z.notes[i] = structuredClone(clip.a.notes[i]);
    }
    if (a === "extend") {
      if (z.locked[i]) throw Error("Партия заблокирована");
      let next = structuredClone(z);
      next.rev[i]++;
      next.motif = next.motif.slice(4).concat(next.motif.slice(0, 4));
      let [continuation] = await job({ list: [next], ids: [i] });
      p.sections.splice(++si, 0, continuation);
    }
    if (a === "band") await regen(order);
    if (a === "remove" && p.sections.length > 1) {
      p.sections.splice(si, 1);
      si = Math.max(0, si - 1);
    }
    if (["duplicate", "continue", "variation", "add", "riff"].includes(a)) {
      let n = structuredClone(a === "riff" ? library[i] : z);
      if (a === "add") {
        n = section(z.style, random(), "Custom");
        Object.assign(n, {
          key: z.key,
          bpm: z.bpm,
          scale: z.scale,
          meter: z.meter,
          motif: z.motif,
        });
      }
      if (a === "continue") {
        n.motif = n.motif.slice(4).concat(n.motif.slice(0, 4));
        n.chords = n.chords.slice(2).concat(n.chords.slice(0, 2));
      }
      if (a === "add") tracks.forEach((_, j) => inherit(n, j));
      if (!["duplicate", "riff"].includes(a) && !(p.empty && a === "add")) {
        n.rev = n.rev.map((x) => x + 1);
        [n] = await job({ list: [n], ids: order, mutate: a === "variation" });
      }
      p.sections.splice(++si, 0, n);
    }
  }
  ui();
  changed();
  if (a === "add") edit();
}
async function run(fn: () => Promise<any>) {
  if (busy) {
    tell("Дождитесь окончания операции");
    return;
  }
  busy = true;
  try {
    await fn();
  } catch (e) {
    console.error(e);
    tell(e, 7000);
    ui();
  } finally {
    busy = false;
  }
}
document.onclick = (e) => {
  let b = (e.target as HTMLElement).closest<HTMLElement>("[data-a]");
  if (b) run(() => action(b.dataset.a));
};
document.oninput = (e) => {
  let el = e.target as HTMLInputElement;
  if (el.type === "range") {
    el.nextElementSibling.textContent = el.value;
    let [f, i, k] = el.dataset.f.split(":");
    if (f === "param") {
      if (!el.dataset.drag) {
        checkpoint();
        el.dataset.drag = "1";
      }
      changeTrack(ti, "p:" + i, +el.value);
    }
    if (f === "mix" && ["gain", "pan"].includes(k) && buses[+i]) {
      if (k === "gain")
        buses[+i].g.gain.value = level(p, +i) ? +el.value / 100 : 0;
      else buses[+i].pan.pan.value = +el.value / 100;
    }
  }
};
document.onchange = (e) =>
  run(async () => {
    let el = e.target as HTMLInputElement;
    if (!el.dataset.f) return;
    let [f, i, k] = el.dataset.f.split(":"),
      a = s();
    let v: any =
      el.type === "number" || el.type === "range"
        ? clamp(Math.round(+el.value), +el.min, +el.max)
        : el.value;
    if (f === "param" && el.dataset.drag) {
      delete el.dataset.drag;
      return;
    }
    if (f === "param" || f === "mode" || f === "tuning") {
      checkpoint();
      changeTrack(ti, f === "param" ? "p:" + i : f, f === "tuning" ? v : +v);
      if (f === "mode" && ti === 4 && whole) modePrograms(a);
      return;
    }
    const vocal = {
      vMode: "mode",
      vAgg: "p:1",
      vDensity: "p:4",
      harmony: "mode",
      pitch: f,
      vibrato: f,
      rough: f,
      expression: f,
      voice: f,
      backVoice: f,
    };
    if (Object.hasOwn(vocal, f)) {
      checkpoint();
      changeTrack(["backVoice", "harmony"].includes(f) ? 7 : 6, vocal[f], +v);
      return;
    }
    if (f === "mix") {
      checkpoint();
      p.mix[+i][k] = +v;
      balance();
      changed();
      if (!["gain", "pan"].includes(k)) {
        for (const part of p.sections)
          if (part.notes[+i].length) enqueue(part, +i, 0);
        flush();
      }
      return;
    }
    if (f === "lab") return labChange(i, v);
    if (f === "labSeconds") {
      labSeconds = v;
      return;
    }
    if (f === "section") return action("section:" + v);
    if (f === "o") {
      songOptions[i] = v;
      return;
    }
    if (
      !["name", "master", "lyrics"].includes(f) &&
      !(f === "mix" && ["gain", "pan"].includes(k))
    )
      stop();
    checkpoint();
    try {
      if (f === "name") p.name = v || "Untitled";
      else if (f === "master") p.master = v;
      else if (f === "note") {
        if (a.locked[6]) throw Error("Вокал заблокирован");
        let n = a.notes[6][noteIndex];
        n[i] = v;
        n.d = Math.min(n.d, ticks(a) - n.t);
        if (
          n.t <= (a.notes[6][noteIndex - 1]?.t ?? -1) ||
          n.t >= (a.notes[6][noteIndex + 1]?.t ?? ticks(a))
        )
          throw Error("Сохраните порядок слогов");
      } else if (f === "chords") {
        let c = v.trim().split(/\s+/).map(Number);
        if (c.some((x) => !Number.isInteger(x) || Math.abs(x) > 14))
          throw Error("Ступени от −14 до 14");
        a.chords = c;
      } else a[f] = typeof a[f] === "number" ? +v : v;
      if (!validMeter(a.meter) || duration(a) > 100)
        throw Error(
          "Размер 1–32 / 2, 4, 8, 16. Максимум 100 секунд на секцию.",
        );
      if (
        ["bars", "meter"].includes(f) &&
        a.locked.some(
          (l, j) => l && a.notes[j].some((n) => n.t + n.d > ticks(a)),
        )
      )
        throw Error("Укорочение обрежет заблокированную партию");
      if (f === "style" || f === "mood") {
        a.motif = contour(a.style, a.seed, a.mood);
      }
      if (f === "style") {
        let q = section(v);
        for (let t of [3, 4]) if (!a.locked[t]) a.mode[t] = q.mode[t];
      }
      if (
        [
          "scale",
          "key",
          "bars",
          "meter",
          "style",
          "mood",
          "catchiness",
          "tuning",
          "chords",
          "mode",
        ].includes(f)
      ) {
        if (a.locked.some(Boolean))
          tell("Заблокированные ноты сохранены. Проверьте гармонию.");
        const ids = p.empty ? order.filter((i) => a.notes[i].length) : order;
        if (ids.length) await regen(ids, false);
      }
      balance();
      changed();
      if (f !== "lyrics" && f !== "name") ui();
    } catch (err) {
      p = back.pop();
      throw err;
    }
  });
let dragging = -1;
document.ondragstart = (e) => {
  dragging = +(e.target as HTMLElement).closest(".col")?.id.slice(3);
};
document.ondragover = (e) => e.preventDefault();
document.ondrop = (e) => {
  e.preventDefault();
  let col = (e.target as HTMLElement).closest(".col");
  if (col && dragging >= 0) moved(dragging, +col.id.slice(3));
  dragging = -1;
};
document.addEventListener(
  "touchstart",
  (e) => {
    let col = (e.target as HTMLElement).closest(".col");
    dragging = col ? +col.id.slice(3) : -1;
  },
  { passive: true },
);
document.addEventListener("touchend", (e) => {
  let t = e.changedTouches[0],
    col = document.elementFromPoint(t.clientX, t.clientY)?.closest(".col");
  if (col && dragging >= 0 && +col.id.slice(3) !== dragging)
    moved(dragging, +col.id.slice(3));
  dragging = -1;
});
async function registerUpdates() {
  const service = navigator.serviceWorker;
  let previous = service.controller;
  let refreshing = false;
  service.addEventListener("controllerchange", () => {
    const upgraded = previous && service.controller && previous !== service.controller;
    previous = service.controller;
    if (!upgraded || refreshing) return;
    refreshing = true;
    const reload = async () => {
      if (playing || busy || running || dialog.open) {
        setTimeout(() => void reload(), 1000);
        return;
      }
      try {
        await save();
        location.reload();
      } catch (error) {
        refreshing = false;
        changed();
        tell(error);
      }
    };
    void reload();
  });
  const registration = await service.register("./sw.js", { updateViaCache: "none" });
  const check = () => { if (!document.hidden) void registration.update().catch(() => {}); };
  document.addEventListener("visibilitychange", check);
  window.addEventListener("online", check);
  setInterval(check, 15 * 60 * 1000);
  check();
}

async function init() {
  tell("RIFF FORGE • загрузка банка…", 30000);
  let custom = await get("bank");
  try {
    bank = await job({ base, bank: custom });
  } catch {
    bank = await job({ base });
  }
  selectedBackend = await get<Backend>("midigen-backend") ?? "auto";
  pins = (await get("labPins")) || [];
  let prefs = await get("labRatings");
  if (prefs) {
    ratings = prefs.ratings;
    tastes = prefs.tastes;
  }
  library = (await get("riffs")) || [];
  presets = (await get("presets")) || [];
  let key = await get("last"),
    q = await get<Project>("song:" + key);
  if (q) activate(q, key);
  else await demo(0);
  toast.hidden = true;
  if (import.meta.env.PROD && "serviceWorker" in navigator && location.protocol !== "file:")
    registerUpdates().catch(console.error);
}
init().catch((e) => {
  console.error(e);
  tell(e, 60000);
});
