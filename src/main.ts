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
  p = q;
  projectId = key;
  si = ti = tab = scroll = 0;
  back = [];
  ahead = [];
  changed();
  ui();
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
  timeline: { start: number; end: number; index: number; a: Section }[] = [];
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
  if (!ctx) {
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
      if (ctx.state !== "running" && playing) pause();
    };
  }
  return ctx.resume();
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
    pos = a ? Math.max(0, ctx.currentTime - a.start) : 0;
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
async function play(voice = false, infinite = false, audition?: Section) {
  let offset = voice || audition ? 0 : paused;
  stop();
  let run = token;
  preview = voice;
  jam = infinite;
  playing = true;
  currentJam = null;
  let ready = audio();
  balance();
  ui();
  try {
    await ready;
  } catch (error) {
    stop();
    ui();
    throw error;
  }
  let i = si,
    start = 0,
    a = audition || s(),
    count = 0;
  tell("Синтез • " + a.kind, 12000);
  try {
    while (run === token) {
      let pcm: Float32Array[] = await render(a);
      if (run !== token) return;
      if (count === 0) toast.hidden = true;
      if (start && start < ctx.currentTime) tell("Буферизация • " + a.kind);
      start = Math.max(ctx.currentTime + 0.035, start);
      let end = start + pcm[0].length / 32000 - offset;
      timeline.push({ start: start - offset, end, index: i, a });
      pcm.forEach((v, j) => {
        if (!a.on[j] || !a.notes[j].length || (voice && ![6, 7].includes(j)))
          return;
        let b = ctx.createBuffer(1, v.length, 32000);
        b.getChannelData(0).set(v);
        let src = ctx.createBufferSource();
        src.buffer = b;
        src.connect(buses[j].g);
        sources.add(src);
        src.onended = () => {
          src.disconnect();
          sources.delete(src);
        };
        src.start(start, offset);
      });
      pcm = null;
      start = end;
      offset = 0;
      count++;
      if (
        audition
          ? !labLoop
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
  } finally {
    if (run === token) {
      stop();
      ui();
    }
  }
}
function progress() {
  if (p) {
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
<div class="panel"><div class="row wrap"><h2>${tracks[ti]}</h2>${select("mode", a.mode[ti], modes[ti], true)}${ti === 0 ? select("tuning", a.tuning, Object.keys(tunings)) : ""}${actions(ti)}</div>
<canvas data-wave="${si}:${ti}" class="big"></canvas>
<div class="grid">${(ti === 0 ? knobs : knobs.filter((_, k) => (({ 1: [1, 10], 2: [1, 2, 4, 10, 11], 3: [1, 4, 10], 4: [1, 10], 5: [0, 1, 2, 3, 5, 9, 10, 11], 8: [1] })[ti] || []).includes(k))).map((k) => field(ti === 5 && k === "Сложность" ? "Виртуозность" : ti === 5 && k === "Независимость" ? "Прогрессивность" : k, range("param:" + knobs.indexOf(k), a.params[ti][knobs.indexOf(k)]))).join("")}</div></div>`;
}
function actions(i: number) {
  return (
    btn("gen:" + i, "RefreshCw", "Regenerate", "primary") +
    btn("mutate:" + i, "Shuffle", "Mutate") +
    btn("extend:" + i, "ArrowRight", "Continue") +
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
  return `<div class="split"><div class="panel"><header><h2>CHIMERA</h2>${select("lang", a.lang, ["RU", "EN"])}${select("voice", a.voice, voices, true)}</header>
<textarea data-f="lyrics" placeholder="${a.lang === "RU" ? "Текст этой секции…" : "Lyrics for this section…"}">${esc(a.lyrics)}</textarea>
<p>${a.lang === "RU" ? "Ударение после гласной • Байка́л. Дефис делит слоги." : "Use hyphens for syllables. One phrase per line."}</p>
<div class="row wrap">${btn("sing", "Mic", "Generate Vocals", "primary") + btn("gen:6", "Dices", "Regenerate Melody") + btn("preview", "Play", "Preview") + btn("lock:6", a.locked[6] ? "Lock" : "LockOpen")}</div>
<div class="row wrap">${a.notes[6].map((n, j) => btn("note:" + j, "", esc(n.syl.text) + " · " + keys[sungPitch(a, 6, n.n) % 12] + (Math.floor(sungPitch(a, 6, n.n) / 12) - 1), "syll")).join("")}</div></div>
<div class="panel"><header>${select("vMode", a.mode[6], modes[6], true)}${btn("on:7", "Mic", "Backing", a.on[7] ? "active" : "")}</header>
<div class="grid">${field("Бэк-вокал", select("backVoice", a.backVoice, voices, true)) + field("Гармония", select("harmony", a.mode[7], modes[7], true)) + field("Высота", range("pitch", a.pitch, -12, 12)) + field("Вибрато", range("vibrato", a.vibrato)) + field("Агрессия", range("vAgg", a.params[6][1])) + field("Хрипота", range("rough", a.rough)) + field("Экспрессия", range("expression", a.expression)) + field("Плотность", range("vDensity", a.params[6][4])) + field("Громкость", range("mix:6:gain", p.mix[6].gain))}</div>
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
  let nav = `<nav><strong>${icon("AudioLines")}RIFF <em>FORGE</em></strong>${btn("labEnter", "", "RIFF LAB", tab === 4 ? "chosen" : "labBtn")}${labels.map((v, j) => btn("tab:" + j, "", v, tab === j ? "chosen" : "")).join("")}<span></span>${tab === 4 ? btn("tab:0", "X") : btn("projects", "FolderOpen") + btn("save", "Save") + btn("export", "Download")}</nav>`;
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
<article><header class="title"><div class="row">${btn("projects", "Disc3", esc(p.name), "name")}${btn("undo", "Undo2") + btn("redo", "Redo2")}</div><div class="row">${btn("jam", "Jam", jam ? "Save jam" : "Jam", jam ? "active" : "") + btn("song", "Sparkles", "Generate Song", "primary")}</div></header>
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
      btn("collection", "Heart", "Риффы") +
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
function songDialog() {
  songOptions = {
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
    "Generate Song",
    '<div class="grid">' +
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
      field("Тональность", esc(keys[s().key] + " · " + s().scale)) +
      '</div><p>Текст для куплетов и припевов. Новая песня сохранится отдельно.</p><textarea data-f="o:lyrics">' +
      esc(songOptions.lyrics) +
      "</textarea>" +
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
  if (a.startsWith("lab")) return labAction(a, i);
  if (a === "close") {
    dialog.close();
    ui();
    return;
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
    if (playing) stop();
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
  if (a === "midi") return download(p.name + ".mid", midi(p));
  if (a === "bank" || a === "import") return upload(a);
  stop();
  if (a === "resetbank") {
    bank = await job({ base });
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
    let q = project("Forge " + o.seed);
    q.seed = o.seed;
    let list = arrange(
      o.style,
      o.bpm,
      o.seconds,
      o.seed,
      o.blend,
      o.lyrics,
      z.key,
      z.scale,
      z.meter,
    );
    if (o.mood)
      for (const part of list) {
        part.mood = o.mood;
        part.catchiness = o.catchiness;
        part.motif = contour(part.style, q.seed, part.mood);
      }
    q.sections = await job({ list, ids: order });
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
    if (a === "lockAll") z.locked.fill(!z.locked.every(Boolean));
    if (a === "lock") z.locked[i] = !z.locked[i];
    if (a === "on") {
      z.on[i] = !z.on[i];
      if (dialog.open) edit();
    }
    if (a === "clear" && !z.locked[i]) z.notes[i] = [];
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
    if (a === "gen" || a === "mutate") await regen([i], true, a === "mutate");
    if (a === "sing") {
      if (z.locked[6]) throw Error("Снимите замок с вокала");
      if (!z.lyrics.trim()) throw Error("Введите текст");
      await regen([6, 7], false);
      s().on[6] = true;
    }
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
      if (!["duplicate", "riff"].includes(a)) {
        n.rev = n.rev.map((x) => x + 1);
        [n] = await job({ list: [n], ids: order, mutate: a === "variation" });
      }
      p.sections.splice(++si, 0, n);
    }
  }
  ui();
  changed();
  if (a === "add") edit();
  if (a === "sing") {
    tell("CHIMERA • синтез…", 30000);
    render(s())
      .then(() => tell("Вокал готов"))
      .catch(tell);
  }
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
    if (f === "mix" && ["gain", "pan"].includes(k) && buses[+i]) {
      if (k === "gain") buses[+i].g.gain.value = +el.value / 100;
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
      else if (f === "mix") p.mix[+i][k] = +v;
      else if (f === "param") a.params[ti][+i] = +v;
      else if (f === "mode") {
        a.mode[ti] = +v;
        if (ti === 4) modePrograms(a);
      } else if (f === "vMode") a.mode[6] = +v;
      else if (f === "harmony") a.mode[7] = +v;
      else if (f === "vAgg") a.params[6][1] = +v;
      else if (f === "vDensity") a.params[6][4] = +v;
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
        await regen(f === "mode" ? [ti] : order, false);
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
async function init() {
  tell("RIFF FORGE • загрузка банка…", 30000);
  let custom = await get("bank");
  try {
    bank = await job({ base, bank: custom });
  } catch {
    bank = await job({ base });
  }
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
  if (import.meta.env.PROD && "serviceWorker" in navigator)
    navigator.serviceWorker.register("./sw.js").catch(tell);
}
init().catch((e) => {
  console.error(e);
  tell(e, 60000);
});
