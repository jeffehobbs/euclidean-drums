// audio.js — synthesized drum voices (Web Audio API) + lookahead scheduler.
// All sounds are generated procedurally; no samples.
// Scheduling follows the "lookahead" pattern: a 25 ms interval schedules
// notes up to ~120 ms ahead against the precise AudioContext clock.

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD = 0.12; // seconds

export const INSTRUMENTS = {
  kick:   { label: 'Kick',       color: '#ff5470' },
  snare:  { label: 'Snare',      color: '#ffb454' },
  hat:    { label: 'Hi-hat',     color: '#4cc9f0' },
  ohat:   { label: 'Open hat',   color: '#80ffdb' },
  clap:   { label: 'Clap',       color: '#c77dff' },
  tom:    { label: 'Tom',        color: '#f9c74f' },
  cowbell:{ label: 'Cowbell',    color: '#90e0ef' },
  shaker: { label: 'Shaker',     color: '#b8f2e6' },
};

function makeNoiseBuffer(ctx) {
  const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

// ---- Synth voices ---------------------------------------------------------
// Each voice: (ctx, dest, time, vel)

const voices = {
  kick(ctx, dest, t, vel) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, t);
    osc.frequency.exponentialRampToValueAtTime(44, t + 0.11);
    g.gain.setValueAtTime(vel, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.5);
    // click transient
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 4000;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(vel * 0.35, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.02);
    nb.connect(hp).connect(ng).connect(dest);
    nb.start(t);
    nb.stop(t + 0.03);
  },

  snare(ctx, dest, t, vel) {
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1800;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.8, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    nb.connect(bp).connect(g).connect(dest);
    nb.start(t);
    nb.stop(t + 0.2);
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(196, t);
    osc.frequency.exponentialRampToValueAtTime(150, t + 0.08);
    const og = ctx.createGain();
    og.gain.setValueAtTime(vel * 0.55, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(og).connect(dest);
    osc.start(t);
    osc.stop(t + 0.1);
  },

  hat(ctx, dest, t, vel) {
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 7500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    nb.connect(hp).connect(g).connect(dest);
    nb.start(t);
    nb.stop(t + 0.06);
  },

  ohat(ctx, dest, t, vel) {
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.45, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    nb.connect(hp).connect(g).connect(dest);
    nb.start(t);
    nb.stop(t + 0.4);
  },

  clap(ctx, dest, t, vel) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 1.4;
    const master = ctx.createGain();
    master.gain.value = vel;
    bp.connect(master).connect(dest);
    const bursts = [0, 0.011, 0.023, 0.041];
    bursts.forEach((off, i) => {
      const nb = ctx.createBufferSource();
      nb.buffer = makeNoiseBuffer(ctx);
      const g = ctx.createGain();
      const dur = i === bursts.length - 1 ? 0.16 : 0.022;
      g.gain.setValueAtTime(0.9, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + dur);
      nb.connect(g).connect(bp);
      nb.start(t + off);
      nb.stop(t + off + dur + 0.01);
    });
  },

  tom(ctx, dest, t, vel) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(210, t);
    osc.frequency.exponentialRampToValueAtTime(88, t + 0.18);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.9, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.35);
  },

  cowbell(ctx, dest, t, vel) {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2640; // ~580/850 pair, 808-style
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vel * 0.55, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    bp.connect(g).connect(dest);
    [562, 845].forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = f;
      osc.connect(bp);
      osc.start(t);
      osc.stop(t + 0.32);
    });
  },

  shaker(ctx, dest, t, vel) {
    const nb = ctx.createBufferSource();
    nb.buffer = makeNoiseBuffer(ctx);
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 5600;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel * 0.4, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    nb.connect(hp).connect(g).connect(dest);
    nb.start(t);
    nb.stop(t + 0.09);
  },
};

// ---- Engine ---------------------------------------------------------------

export function createEngine(getTracks) {
  let ctx = null;
  let master = null;
  let comp = null;
  const trackGains = new Map(); // track id -> GainNode

  let bpm = 100;
  let running = false;
  let timerId = null;
  let nextTickTime = 0;
  let globalStep = 0; // 16th-note counter since start
  let lastTickTime = 0;

  const events = []; // {time, trackId, step, globalStep} for visual sync

  function ensureContext() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12;
      comp.ratio.value = 4;
      comp.attack.value = 0.003;
      comp.release.value = 0.1;
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function gainFor(track) {
    ensureContext();
    if (!trackGains.has(track.id)) {
      const g = ctx.createGain();
      g.gain.value = track.vol ?? 0.8;
      g.connect(master);
      trackGains.set(track.id, g);
    } else {
      trackGains.get(track.id).gain.value = track.vol ?? 0.8;
    }
    return trackGains.get(track.id);
  }

  function tickDur() {
    return 60 / bpm / 4; // one 16th note
  }

  function scheduleTick(time) {
    const tracks = getTracks();
    const anySolo = tracks.some((t) => t.solo);
    for (const track of tracks) {
      if (track.muted || (anySolo && !track.solo)) continue;
      const n = track.n;
      const pos = globalStep % n;
      if (!track.pattern[pos]) continue;
      const voice = voices[track.id];
      if (!voice) continue;
      voice(ctx, gainFor(track), time, 0.95);
      events.push({ time, trackId: track.id, step: pos, globalStep });
    }
  }

  function scheduler() {
    while (nextTickTime < ctx.currentTime + SCHEDULE_AHEAD) {
      scheduleTick(nextTickTime);
      lastTickTime = nextTickTime;
      nextTickTime += tickDur();
      globalStep++;
    }
    // prune old events (keep last second)
    while (events.length && events[0].time < ctx.currentTime - 1) events.shift();
  }

  function start() {
    ensureContext();
    if (running) return;
    running = true;
    globalStep = 0;
    nextTickTime = ctx.currentTime + 0.08;
    lastTickTime = nextTickTime;
    timerId = setInterval(scheduler, LOOKAHEAD_MS);
    scheduler();
  }

  function stop() {
    running = false;
    if (timerId !== null) clearInterval(timerId);
    timerId = null;
    events.length = 0;
    globalStep = 0;
  }

  /** Play a voice immediately (for previewing sounds). */
  function audition(id) {
    ensureContext();
    const voice = voices[id];
    if (!voice) return;
    const tracks = getTracks();
    const track = tracks.find((t) => t.id === id) || { id, vol: 0.8 };
    voice(ctx, gainFor(track), ctx.currentTime + 0.001, 0.95);
  }

  /**
   * Continuous playhead position in 16th notes (fractional), or null when
   * stopped. Use for smooth playhead animation.
   */
  function playhead() {
    if (!running || !ctx) return null;
    const elapsed = ctx.currentTime - lastTickTime;
    return globalStep - 1 + Math.min(1, Math.max(0, elapsed / tickDur()));
  }

  /** Drain events whose time has arrived; returns array (may be empty). */
  function drainEvents() {
    if (!ctx) return [];
    const due = [];
    while (events.length && events[0].time <= ctx.currentTime) {
      due.push(events.shift());
    }
    return due;
  }

  return {
    ensureContext,
    start,
    stop,
    audition,
    playhead,
    drainEvents,
    get running() { return running; },
    get bpm() { return bpm; },
    set bpm(v) { bpm = Math.max(30, Math.min(240, v)); },
    get ctx() { return ctx; },
    setMasterVolume(v) { if (master) master.gain.value = v; },
  };
}