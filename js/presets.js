// Curated presets. Each track entry: { id, k, n, rot } — rotation is a left
// shift of the base Euclidean pattern (which always starts with a hit).
// Rhythm facts sourced from Toussaint, "Euclidean Rhythms in World Music" (Banff 2005)
// and the Wikipedia article on Euclidean rhythms.

export const PRESETS = [
  {
    name: "Tresillo",
    blurb: "The Cuban cell behind habanera, “Hound Dog” and reggaetón — E(3,8) against straight eighths.",
    tracks: [
      { id: "kick", k: 3, n: 8, rot: 0 },   // x . . x . . x .
      { id: "hat", k: 4, n: 8, rot: 0 },    // x . x . x . x .
      { id: "shaker", k: 6, n: 8, rot: 2 }, // x x x . x x x .
    ],
  },
  {
    name: "Take Five",
    blurb: "Brubeck’s 5/4 classic — E(2,5) x . . x . phasing against 8-step hats.",
    tracks: [
      { id: "kick", k: 2, n: 5, rot: 2 },   // x . . x .
      { id: "hat", k: 4, n: 8, rot: 0 },    // x . x . x . x .
      { id: "cowbell", k: 3, n: 7, rot: 0, fx: { delayOn: true, div: 3, mix: 0.22, verb: 0.1 } }, // x . x . x . .
    ],
  },
  {
    name: "Bossa Nova",
    blurb: "E(5,16) rotated to the side-stick pattern (onsets 1-4-7-10-13) over straight eighths.",
    tracks: [
      { id: "kick", k: 5, n: 16, rot: 6, fx: { verb: 0.08 } },  // x . . x . . x . . . x . . x . .
      { id: "shaker", k: 8, n: 16, rot: 0 }, // x . x . x . x . x . x . x . x .
      { id: "clap", k: 2, n: 16, rot: 4, fx: { verb: 0.3 } },   // backbeats on 2 and 4
    ],
  },
  {
    name: "Ewe Bell",
    blurb: "The Ghanaian bell pattern E(7,12) — x . x x . x . x x . x . — with a quarter-note kick.",
    tracks: [
      { id: "cowbell", k: 7, n: 12, rot: 0, fx: { verb: 0.18 } }, // x . x x . x . x x . x .
      { id: "kick", k: 3, n: 12, rot: 0 },    // x . . . x . . . x . . .
      { id: "tom", k: 5, n: 12, rot: 3 },     // x . x . . x . x . x . .
    ],
  },
  {
    name: "Aksak · Rondo a la Turk",
    blurb: "Turkish 9/8 grouped 2+2+2+3 — E(4,9) x . x . x . x . . over a triplet-feel hat.",
    tracks: [
      { id: "kick", k: 4, n: 9, rot: 0 },    // x . x . x . x . .
      { id: "hat", k: 3, n: 9, rot: 0 },     // x . . x . . x . .
      { id: "shaker", k: 5, n: 9, rot: 2 },  // x . x . x . x x .
    ],
  },
  {
    name: "Ruchenitza",
    blurb: "Bulgarian dance in 7/8 — E(3,7) x . x . x . . with an even-odd hat.",
    tracks: [
      { id: "kick", k: 3, n: 7, rot: 0 },    // x . x . x . .
      { id: "hat", k: 4, n: 7, rot: 0 },     // x . x . x . x
      { id: "tom", k: 2, n: 7, rot: 0 },     // x . . x . . .
    ],
  },
  {
    name: "Cinquillo",
    blurb: "The Cuban cinquillo E(5,8) — x . x x . x x . — locked with straight eighths.",
    tracks: [
      { id: "kick", k: 5, n: 8, rot: 0 },    // x . x x . x x .
      { id: "hat", k: 4, n: 8, rot: 0 },     // x . x . x . x .
      { id: "clap", k: 2, n: 8, rot: 2 },    // . . x . . . x .
    ],
  },
  {
    name: "Four on the Floor",
    blurb: "Disco’s engine (I Feel Love): kick on every quarter, open hat on the offbeat, clap on 2 & 4.",
    tracks: [
      { id: "kick", k: 4, n: 16, rot: 0 },   // x . . . x . . . x . . . x . . .
      { id: "ohat", k: 4, n: 16, rot: 2, fx: { verb: 0.15 } },   // . . x . . . x . . . x . . . x .
      { id: "clap", k: 2, n: 16, rot: 4, fx: { verb: 0.2 } },    // . . . . x . . . . . . . x . . .
      { id: "hat", k: 8, n: 16, rot: 0 },    // x . x . x . x . x . x . x . x .
    ],
  },
  {
    name: "Promenade",
    blurb: "Mussorgsky’s Pictures at an Exhibition — E(5,11) in 11 steps, a famously lopsided loop.",
    tracks: [
      { id: "kick", k: 5, n: 11, rot: 0, fx: { verb: 0.08 } },   // x . x . x . x . x . .
      { id: "hat", k: 4, n: 11, rot: 3 },    // x . . x . . x . x . .
      { id: "snare", k: 3, n: 11, rot: 4, fx: { verb: 0.25 } },  // x . . . x . . x . . .
    ],
  },
];

// Default per-preset track options applied by the app when a preset loads.
// Individual tracks may override `fx` (see above).
export const PRESET_DEFAULTS = {
  vol: 0.8,
  muted: false,
  solo: false,
  fx: { delayOn: false, div: 2, mix: 0.3, verb: 0 },
};