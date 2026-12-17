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
    // 808-style pair (~perfect fifth), but polished: click-free attack,
    // gentle detune for body, and a lowpass after the bandpass to shave the
    // square waves' harsh fizz.
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2640;
    bp.Q.value = 1.6;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 6800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vel * 0.5, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    bp.connect(lp).connect(g).connect(dest);
    [[562, -4], [845, 4]].forEach(([f, det]) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = f;
      osc.detune.value = det;
      const og = ctx.createGain();
      og.gain.value = 0.5;
      osc.connect(og).connect(bp);
      osc.start(t);
      osc.stop(t + 0.3);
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

  // ---- per-track FX: tempo-synced delay + shared reverb bus -----------------
  const fxNodes = new Map(); // track id -> { gain, delay?, delaySend?, verbSend? }
  let verbConv = null;

  /** Procedural stereo impulse response: noise with an exponential tail. */
  function makeReverbIR(seconds = 1.9, decay = 2.8) {
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    return buf;
  }

  function ensureVerb() {
    if (verbConv) return;
    verbConv = ctx.createConvolver();
    verbConv.buffer = makeReverbIR();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 5600; // keep the tail dark
    const ret = ctx.createGain();
    ret.gain.value = 0.5;
    verbConv.connect(lp).connect(ret).connect(master);
  }

  function delaySeconds(div16ths) {
    const step = 60 / bpm / 4; // one 16th note
    return Math.min(3, step * (div16ths || 2));
  }

  /**
   * Input node for a track's voice. Fans out to the dry master path plus,
   * when enabled, a tempo-synced delay and the shared reverb bus. Called on
   * every scheduled tick, so FX state changes apply live.
   */
  function routeFor(track) {
    ensureContext();
    let nodes = fxNodes.get(track.id);
    if (!nodes) {
      const gain = ctx.createGain();
      gain.gain.value = track.vol ?? 0.8;
      gain.connect(master);
      nodes = { gain };
      fxNodes.set(track.id, nodes);
    }
    nodes.gain.gain.value = track.vol ?? 0.8;

    const fx = track.fx || {};

    if (fx.delayOn) {
      if (!nodes.delay) {
        const send = ctx.createGain();
        send.gain.value = 0;
        const delay = ctx.createDelay(3);
        const fb = ctx.createGain();
        fb.gain.value = 0.32;
        nodes.gain.connect(send);
        send.connect(delay);
        delay.connect(fb).connect(delay);
        delay.connect(master);
        nodes.delay = delay;
        nodes.delaySend = send;
      }
      nodes.delaySend.gain.value = fx.mix ?? 0.3;
      nodes.delay.delayTime.setTargetAtTime(delaySeconds(fx.div), ctx.currentTime, 0.08);
    } else if (nodes.delaySend) {
      nodes.delaySend.gain.value = 0;
    }

    if ((fx.verb ?? 0) > 0) {
      ensureVerb();
      if (!nodes.verbSend) {
        const send = ctx.createGain();
        send.gain.value = 0;
        nodes.gain.connect(send);
        send.connect(verbConv);
        nodes.verbSend = send;
      }
      nodes.verbSend.gain.value = fx.verb;
    } else if (nodes.verbSend) {
      nodes.verbSend.gain.value = 0;
    }

    return nodes.gain;
  }

  /** Re-time all active delays after a tempo change. */
  function refreshDelays() {
    if (!ctx) return;
    for (const track of getTracks()) {
      const nodes = fxNodes.get(track.id);
      if (nodes && nodes.delay && track.fx && track.fx.delayOn) {
        nodes.delay.delayTime.setTargetAtTime(delaySeconds(track.fx.div), ctx.currentTime, 0.05);
      }
    }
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
      voice(ctx, routeFor(track), time, 0.95);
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
    voice(ctx, routeFor(track), ctx.currentTime + 0.001, 0.95);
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
    set bpm(v) {
      bpm = Math.max(30, Math.min(240, v));
      refreshDelays();
    },
    get ctx() { return ctx; },
    setMasterVolume(v) { if (master) master.gain.value = v; },
    /**
     * Update a track's FX state: { delayOn, div (delay time in 16ths),
     * mix (delay wet 0..1), verb (reverb send 0..1) }. Applied immediately
     * if the track's audio chain already exists; otherwise stored for the
     * next tick/audition.
     */
    setFX(id, fx) {
      const track = getTracks().find((t) => t.id === id);
      if (!track) return;
      track.fx = { ...(track.fx || {}), ...fx };
      if (ctx && fxNodes.has(id)) routeFor(track);
    },
  };
}