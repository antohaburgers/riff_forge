import "./style.css";
import { Sequencer, WorkletSynthesizer } from "spessasynth_lib";
import soundfontUrl from "../../public/TimGM6mb.sf2?url";
import processorUrl from "spessasynth_lib/dist/spessasynth_processor.min.js?url";
import { midi, motif, type Event } from "./events";
import type { Backend, Settings } from "./inference";

const get = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const read = (id: string) => get<HTMLInputElement>(id).value;
const status = get("status");
const notes = get("notes");
const time = get("time");
const load = get("load");
const offline = get("offline");
const generate = get<HTMLButtonElement>("generate");
const stop = get<HTMLButtonElement>("stop");
const play = get<HTMLButtonElement>("play");
const download = get<HTMLButtonElement>("download");
let worker: Worker | undefined;
let prompt: Event[] = [];
let continuation: Event[] = [];
let busy = false;
let cachedWeights = false;
let shellReady = false;
let audio: AudioContext | undefined;
let player: Promise<Sequencer> | undefined;
let playback = 0;
let playing = false;

function offlineStatus() {
  offline.textContent = shellReady && cachedWeights
    ? "Готово к работе офлайн в этом браузере."
    : cachedWeights ? "Веса сохранены. Подготавливаю страницу для офлайна." : "";
}

function controls() {
  generate.disabled = busy;
  stop.disabled = !busy && !playing;
  play.disabled = busy || !continuation.length;
  download.disabled = play.disabled;
}

function haltAudio() {
  playback++;
  playing = false;
  void player?.then(value => value.pause(), () => {});
  controls();
}

function finish(text: string) {
  status.textContent = text;
  busy = false;
  controls();
}

function openWorker() {
  const active = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  active.onmessage = ({ data }) => {
    if (data.type === "note") {
      continuation.push(data.event);
      notes.textContent = String(continuation.length);
    } else if (data.type === "status") {
      status.textContent = data.text;
    } else if (data.type === "done") {
      const { stats } = data;
      load.textContent = stats.loadMs ? `${(stats.loadMs / 1000).toFixed(2)} с` : "Уже загружена";
      time.textContent = `${(stats.generationMs / 1000).toFixed(2)} с`;
      cachedWeights = stats.cached;
      offlineStatus();
      const state = data.cancelled ? "Остановлено" : stats.ended ? "Модель завершила фразу" : "Готово";
      const saved = cachedWeights ? "" : " · браузер не сохранил веса для офлайна";
      finish(`${state} · ${stats.backend.toUpperCase()}${saved}`);
    } else if (data.type === "error") {
      finish(data.text);
    }
  };
  active.onerror = event => {
    finish(event.message || "Браузер завершил процесс MidiGen.");
    active.terminate();
    worker = undefined;
  };
  return active;
}

document.querySelector("form")!.onsubmit = event => {
  event.preventDefault();
  if (busy) return;
  try {
    prompt = motif(read("motif"), Number(read("instrument")));
    haltAudio();
    continuation = [];
    busy = true;
    notes.textContent = "0";
    load.textContent = time.textContent = "—";
    status.textContent = "Запускаю MidiGen";
    controls();
    worker ??= openWorker();
    const settings: Settings = {
      prompt, base: new URL("./", location.href).href,
      count: Number(read("count")), temperature: Number(read("temperature")),
      topP: Number(read("topP")), seed: Number(read("seed")), backend: read("backend") as Backend,
    };
    worker.postMessage(settings);
  } catch (error) {
    finish(String(error));
  }
};

stop.onclick = () => {
  if (busy) {
    worker?.postMessage("stop");
    status.textContent = "Останавливаю генерацию";
  }
  haltAudio();
};

play.onclick = async () => {
  haltAudio();
  const turn = playback;
  try {
    audio ??= new AudioContext();
    playing = true;
    controls();
    const resume = audio.resume();
    const context = audio;
    player ??= (async () => {
      await context.audioWorklet.addModule(processorUrl);
      const synth = new WorkletSynthesizer(context);
      const response = await fetch(soundfontUrl);
      if (!response.ok) throw Error("Не удалось загрузить SoundFont.");
      await synth.soundBankManager.addSoundBank(await response.arrayBuffer(), "midigen");
      await synth.isReady;
      synth.connect(context.destination);
      const sequencer = new Sequencer(synth);
      sequencer.eventHandler.addEvent("songEnded", "midigen", () => {
        playing = false;
        controls();
      });
      return sequencer;
    })().catch(error => { player = undefined; throw error; });
    const [sequencer] = await Promise.all([player, resume]);
    if (turn !== playback) return;
    sequencer.loadNewSongList([{ binary: midi([...prompt, ...continuation]).buffer, fileName: "MidiGen.mid" }]);
    sequencer.play();
  } catch (error) {
    if (turn === playback) {
      haltAudio();
      status.textContent = String(error);
    }
  }
};

download.onclick = () => {
  const url = URL.createObjectURL(new Blob([midi([...prompt, ...continuation])], { type: "audio/midi" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `midigen-${read("seed")}.mid`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  const markReady = () => {
    shellReady = navigator.serviceWorker.controller?.scriptURL === new URL("./sw.js", location.href).href;
    offlineStatus();
  };
  navigator.serviceWorker.addEventListener("controllerchange", markReady);
  navigator.serviceWorker.register("./sw.js").then(markReady).catch(error => {
    offline.textContent = `Офлайн-страница недоступна: ${error}`;
  });
}
