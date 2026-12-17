// GMD v1.0.0 MIDI only. Retain recurring one-bar performances, never audio.
import { readFileSync as read, writeFileSync } from "node:fs";
import { parseMidi } from "midi-file";
const dir = process.argv[2];
if (
  !read(dir + "/LICENSE", "utf8").includes(
    "creativecommons.org/licenses/by/4.0/",
  )
)
  throw Error("Check GMD licence");
const groups = {},
  used = {};
for (const row of read(dir + "/info.csv", "utf8")
  .trim()
  .split(/\r?\n/)
  .slice(1)) {
  const [, , , style, tempo, type, meter, file] = row.split(","),
    genre = style.split("/")[0];
  if (
    !["rock", "punk", "funk", "jazz"].includes(genre) ||
    meter !== "4-4" ||
    !["beat", "fill"].includes(type)
  )
    continue;
  const midi = parseMidi(read(dir + "/" + file)),
    bars = new Map();
  for (const track of midi.tracks) {
    let t = 0;
    for (const e of track) {
      t += e.deltaTime;
      if (e.type !== "noteOn" || !e.velocity) continue;
      const n = e.noteNumber,
        pitch = [35, 36].includes(n)
          ? 36
          : [37, 38, 40].includes(n)
            ? 38
            : [22, 26, 42, 44].includes(n)
              ? 42
              : [46, 51, 53, 59, 45, 47, 48, 50, 43, 41, 49].includes(n)
                ? n
                : 0;
      if (!pitch) continue;
      const tick = Math.round((t * 480) / midi.header.ticksPerBeat),
        q = Math.round(tick / 120),
        b = Math.floor(q / 16),
        key = q % 16;
      if (!bars.has(b)) bars.set(b, new Map());
      const bar = bars.get(b),
        id = key * 128 + pitch;
      if ((bar.get(id)?.[2] || 0) < e.velocity)
        bar.set(id, [key, pitch, e.velocity, tick - q * 120]);
    }
  }
  const group = genre + (type === "fill" ? "Fill" : "");
  const pool = (groups[group] ??= new Map());
  for (const bar of bars.values()) {
    const events = [...bar.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const notes = events.map((x) => x[1]);
    if (
      type === "beat" &&
      (!notes.includes(36) ||
        !notes.includes(38) ||
        events.length < 8 ||
        events.length > 28 ||
        events.at(-1)[0] < 12)
    )
      continue;
    if (
      type === "fill" &&
      events.filter(
        ([k, n]) => k >= 8 && [38, 41, 43, 45, 47, 48, 50].includes(n),
      ).length < 3
    )
      continue;
    const key = events.map((x) => x.slice(0, 2).join(":")).join(",");
    const obj = pool.get(key) || { events, file, count: 0, tempo: +tempo };
    obj.count++;
    pool.set(key, obj);
  }
}
const data = {};
for (const [group, pool] of Object.entries(groups)) {
  const chosen = [],
    sources = new Set();
  for (const item of [...pool.values()].sort((a, b) => b.count - a.count)) {
    if (sources.has(item.file)) continue;
    sources.add(item.file);
    chosen.push([item.tempo, ...item.events.flat()]);
    if (chosen.length === (group.endsWith("Fill") ? 8 : 16)) break;
  }
  if (chosen.length) {
    data[group] = chosen;
    used[group] = [...sources];
  }
}
writeFileSync(process.argv[3], JSON.stringify(data));
console.log(
  Object.fromEntries(Object.entries(used).map(([k, v]) => [k, v.length])),
  new Set(Object.values(used).flat()).size,
);
