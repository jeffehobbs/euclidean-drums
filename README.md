# EUCLID — Euclidean Rhythm Drum Machine

A drum machine that plays **Euclidean rhythms**: distribute *k* beats as evenly as
possible over *n* steps, and you get some of the most durable grooves in world
music — the Cuban tresillo, the Ghanaian Ewe bell, Turkish aksak, bossa nova's
side-stick pattern, Brubeck's *Take Five*.

Every sound is **synthesized live with the Web Audio API** — no samples, no
build step, no dependencies. Just static files, hosted on GitHub Pages.

![Euclid — polygon view, Bjorklund steps and necklace rotations](docs/screenshot.png)

## What's inside

- **8 synthesized tracks** — kick, snare, hi-hat, open hat, clap, tom, cowbell,
  shaker — each an independent Euclidean loop with its own length, pulse count
  and rotation. Different loop lengths phase against each other on a shared
  16th-note clock, so polyrhythms emerge for free.
- **World-music presets** — Tresillo, Take Five, Bossa Nova, Ewe Bell,
  Aksak / *Rondo a la Turk*, Ruchenitza, Cinquillo, Four on the Floor,
  Promenade (*Pictures at an Exhibition*).
- **Polygon visualization** — the representation from Godfried Toussaint's
  paper: *n* points on a circle, onsets connected in temporal order, with
  inter-onset-interval labels on each chord and a hand that follows the beat.
- **Bjorklund's algorithm, step by step** — watch the pulses and rests get
  distributed round-robin into the final pattern.
- **Necklace view** — every rotation of the focused rhythm, one click to use.
  Rotations are the same *necklace* with a different start — that's how
  *Take Five* is just a shifted E(2,5).
- **Per-track FX** — tempo-synced delay (1/16 to 1/4-dotted, with feedback)
  and a shared procedural reverb (convolution over a generated impulse
  response) with a per-drum send. Hit **FX** on any row.
- **Shareable state** — the whole kit (patterns, mutes, FX, tempo, focus)
  lives in the URL hash. Copy the address bar to share your groove.

![Playing](docs/screenshot-playing.png)

## The idea

E(k, n) places k onsets among n steps so they're as evenly spread as possible.
The classic generation method is **Bjorklund's algorithm**: start with k pulses
and n−k rests as single-bit groups, then repeatedly distribute the smaller kind
of group after the larger kind, round-robin, until one kind remains.
Concatenate, and you have the rhythm.

It's the same construction as Bresenham's line algorithm and the Euclidean
algorithm for GCD — which is why the patterns are *maximally even*: the gaps
between onsets never differ by more than one step.

Notation used throughout: `x` = beat, `.` = rest. The tresillo is
E(3,8) = `x . . x . . x .`.

## Run it locally

Any static file server works:

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` directly from disk won't work — ES modules require http(s).)

## Controls

| Control | What it does |
| --- | --- |
| ▶ Play / Space | start/stop the sequencer |
| steps / hits / shift | loop length *n*, pulses *k*, rotation |
| M / S | mute / solo a track |
| click a track name | focus it in the visualizer (and audition it) |
| click a grid cell | preview that track's sound |
| 🎲 Randomize | new random loops for every track |
| FX | per-track delay (tempo-synced) + reverb send |
| Preset | load a curated world-music groove |

## Credits & reading

- Godfried T. Toussaint, *[Euclidean Rhythms in World Music](https://cgm.cs.mcgill.ca/~godfried/publications/banff.pdf)* (Banff, 2005)
- *[Euclidean rhythm](https://en.wikipedia.org/wiki/Euclidean_rhythm)* — Wikipedia
- E(5,13) = `x . . x . x . . x . x . .` — the rhythm Mussorgsky's *Promenade* is built on

## License

MIT — see [LICENSE](LICENSE).