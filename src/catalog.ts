// Modular Riffs 667a957, Jason Burns, MIT. See NOTICES.txt.
export const plans = [
  {
    id: "rock-anthem",
    name: "Rock anthem",
    mode: "major",
    styles: ["rock", "metal", "synthwave", "country", "folk"],
    sections: {
      intro: "I V",
      verse: "I IV V IV",
      prechorus: "vi IV",
      chorus: "I V vi IV",
      bridge: "IV V vi I",
      outro: "I:2",
    },
    structure: [
      "intro",
      "verse",
      "prechorus",
      "chorus",
      "verse",
      "prechorus",
      "chorus",
      "bridge",
      "chorus",
      "outro",
    ],
    loop: ["verse", "prechorus", "chorus"],
  },
  {
    id: "cinematic-epic",
    name: "Cinematic minor epic",
    mode: "minor",
    styles: ["cinematic", "metal", "trance"],
    sections: {
      intro: "i:2 VI:2",
      verse: "i VI III VII",
      build: "iv VII III VI",
      chorus: "VI VII i:2",
      bridge: "III VII i V7",
      outro: "i:4",
    },
    structure: [
      "intro",
      "verse",
      "chorus",
      "build",
      "chorus",
      "bridge",
      "chorus",
      "outro",
    ],
    loop: ["verse", "chorus", "build"],
  },
  {
    id: "andalusian",
    name: "Andalusian cadence",
    mode: "minor",
    styles: ["metal", "cinematic", "folk", "rock"],
    sections: {
      intro: "i VII",
      verse: "i VII VI V7",
      chorus: "i VII VI V7",
      bridge: "III VII i V7",
      outro: "i:2",
    },
    structure: [
      "intro",
      "verse",
      "chorus",
      "verse",
      "chorus",
      "bridge",
      "chorus",
      "outro",
    ],
    loop: ["verse", "chorus"],
  },
];
export const MOTIFS = [
  // ---- sparse (2–3 notes) ----
  {
    tier: "sparse",
    shape: "rise",
    rhythm: [
      { step: 0, dur: 8 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 2],
  },
  {
    tier: "sparse",
    shape: "fall",
    rhythm: [
      { step: 0, dur: 12 },
      { step: 12, dur: 4 },
    ],
    degrees: [2, 0],
  },
  {
    tier: "sparse",
    shape: "neighbor",
    rhythm: [
      { step: 0, dur: 6 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 1],
  },
  {
    tier: "sparse",
    shape: "leapfill",
    rhythm: [
      { step: 0, dur: 8 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 4],
  },
  {
    tier: "sparse",
    shape: "pedal",
    rhythm: [
      { step: 0, dur: 6 },
      { step: 8, dur: 6 },
    ],
    degrees: [0, 0],
  },
  {
    tier: "sparse",
    shape: "sigh",
    rhythm: [
      { step: 0, dur: 8 },
      { step: 8, dur: 8 },
    ],
    degrees: [2, -1],
  },
  {
    tier: "sparse",
    shape: "arch3",
    rhythm: [
      { step: 0, dur: 6 },
      { step: 6, dur: 2 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 2, 1],
  },

  // ---- medium (3–4 notes) ----
  {
    tier: "medium",
    shape: "arch",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 4, dur: 4 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 2, 1],
  },
  {
    tier: "medium",
    shape: "risefill",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 4, dur: 4 },
      { step: 8, dur: 4 },
      { step: 12, dur: 4 },
    ],
    degrees: [0, 1, 2, 3],
  },
  {
    tier: "medium",
    shape: "gapfill",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 4, dur: 4 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 4, 2],
  },
  {
    tier: "medium",
    shape: "wave",
    rhythm: [
      { step: 0, dur: 6 },
      { step: 6, dur: 2 },
      { step: 8, dur: 6 },
      { step: 14, dur: 2 },
    ],
    degrees: [0, 1, 2, 1],
  },
  {
    tier: "medium",
    shape: "callresp",
    rhythm: [
      { step: 0, dur: 3 },
      { step: 4, dur: 4 },
      { step: 8, dur: 4 },
      { step: 12, dur: 4 },
    ],
    degrees: [0, 2, 0, -1],
  },
  {
    tier: "medium",
    shape: "turn",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 6, dur: 2 },
      { step: 8, dur: 4 },
      { step: 12, dur: 4 },
    ],
    degrees: [0, 1, 0, -1],
  },
  {
    tier: "medium",
    shape: "descend",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 4, dur: 4 },
      { step: 8, dur: 4 },
      { step: 12, dur: 4 },
    ],
    degrees: [3, 2, 1, 0],
  },
  {
    tier: "medium",
    shape: "cambiata",
    rhythm: [
      { step: 0, dur: 4 },
      { step: 4, dur: 4 },
      { step: 8, dur: 8 },
    ],
    degrees: [0, 2, -1],
  },

  // ---- busy (6 notes) ----
  {
    tier: "busy",
    shape: "runup",
    rhythm: [
      { step: 0, dur: 2 },
      { step: 2, dur: 2 },
      { step: 4, dur: 4 },
      { step: 8, dur: 2 },
      { step: 10, dur: 2 },
      { step: 12, dur: 4 },
    ],
    degrees: [0, 1, 2, 3, 4, 5],
  },
  {
    tier: "busy",
    shape: "archbusy",
    rhythm: [
      { step: 0, dur: 3 },
      { step: 3, dur: 3 },
      { step: 6, dur: 2 },
      { step: 8, dur: 3 },
      { step: 11, dur: 3 },
      { step: 14, dur: 2 },
    ],
    degrees: [0, 1, 2, 3, 2, 1],
  },
  {
    tier: "busy",
    shape: "zigzag",
    rhythm: [
      { step: 0, dur: 2 },
      { step: 4, dur: 2 },
      { step: 6, dur: 2 },
      { step: 8, dur: 4 },
      { step: 12, dur: 2 },
      { step: 14, dur: 2 },
    ],
    degrees: [0, 2, 1, 3, 2, 4],
  },
  {
    tier: "busy",
    shape: "pentriff",
    rhythm: [
      { step: 0, dur: 2 },
      { step: 2, dur: 2 },
      { step: 4, dur: 4 },
      { step: 8, dur: 2 },
      { step: 10, dur: 2 },
      { step: 12, dur: 4 },
    ],
    degrees: [0, 2, 4, 2, 0, -1],
  },
  {
    tier: "busy",
    shape: "descfill",
    rhythm: [
      { step: 0, dur: 3 },
      { step: 3, dur: 3 },
      { step: 6, dur: 2 },
      { step: 8, dur: 3 },
      { step: 11, dur: 3 },
      { step: 14, dur: 2 },
    ],
    degrees: [4, 3, 2, 1, 0, -1],
  },
  {
    tier: "busy",
    shape: "neighbusy",
    rhythm: [
      { step: 0, dur: 2 },
      { step: 4, dur: 2 },
      { step: 6, dur: 2 },
      { step: 8, dur: 4 },
      { step: 12, dur: 2 },
      { step: 14, dur: 2 },
    ],
    degrees: [0, 1, 0, -1, 0, 1],
  },
];

export function theme(style: string, seed: number) {
  const pool = MOTIFS.filter((m) =>
    /Doom/.test(style)
      ? m.tier === "sparse"
      : /Death|Technical|Thrash|Power/.test(style)
        ? m.tier === "busy"
        : m.tier === "medium",
  );
  return pool[(Math.imul(seed, 2654435761) >>> 0) % pool.length];
}
export function roots(scale: string, section: string, style: string) {
  const plan = plans.find(
    (p) =>
      p.id ===
      (scale === "Major"
        ? "rock-anthem"
        : /Folk|Progressive Rock/.test(style)
          ? "andalusian"
          : "cinematic-epic"),
  );
  return plan.sections[section].split(" ").flatMap((token) => {
    const [roman, count] = token.split(":");
    return Array(Number(count || 1)).fill(
      ["I", "II", "III", "IV", "V", "VI", "VII"].indexOf(
        roman.toUpperCase().replace("7", ""),
      ),
    );
  }) as number[];
}
// RiffFoundry drums_locked: accent layer, pulse, syncopation then eighths.
// Quantize only for matching, retain the original timing of the guitar.
export function kicks(
  notes: { t: number; v: number }[],
  start: number,
  density: number,
  r: () => number,
) {
  const selected = new Map<number, number>();
  const target = 4 + Math.round(4 * density);
  for (const x of notes) {
    const k = Math.round((x.t - start) / 120);
    if (x.v >= 110 || k % 4 === 0 || (k % 2 && r() < 0.6 * density))
      selected.set(k, x.t);
  }
  for (const x of notes) {
    const k = Math.round((x.t - start) / 120);
    if (selected.size < target && k % 2 === 0) selected.set(k, x.t);
  }
  return [...selected.values()];
}

// Polyrhythmix group_to_event_grid / flatten_group, restricted to aligned
// subdivisions. A rest advances time even across a bar line.
export function groupGrid(
  pattern: string,
  unit: number,
  start: number,
  end: number,
) {
  const hits: { t: number; index: number }[] = [];
  let index = 0;
  for (let t = start; t < end; t += unit) {
    const state = pattern[((t - start) / unit) % pattern.length];
    if (state === "x") hits.push({ t, index: index++ });
  }
  return hits;
}
