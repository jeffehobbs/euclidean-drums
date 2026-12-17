// app.js — UI wiring: state, track rows, transport, visualizations, URL state.
import {
  euclidRotated, notation, bitString, intervalVector, necklaceId, bjorklundSteps, rotate,
} from './euclid.js';
import { INSTRUMENTS, createEngine } from './audio.js';
import { PRESETS, PRESET_DEFAULTS } from './presets.js';
import { drawPolygon } from './viz.js';

const ORDER = ['kick', 'snare', 'hat', 'ohat', 'clap', 'tom', 'cowbell', 'shaker'];
const N_MIN = 2, N_MAX = 32;

// ---- state ------------------------------------------------------------------
const state = {
  tracks: ORDER.map((id) => ({
    id, n: 8, k: 4, rot: 0, pattern: null, muted: true, solo: false, vol: 0.8,
    fx: { delayOn: false, div: 2, mix: 0.3, verb: 0 },
  })),
  bpm: 100,
  focus: 'kick',
};

const trackById = (id) => state.tracks.find((t) => t.id === id);
function recompute(track) {
  track.k = Math.max(0, Math.min(track.k, track.n));
  track.rot = ((track.rot % track.n) + track.n) % track.n;
  track.pattern = euclidRotated(track.k, track.n, track.rot);
}
state.tracks.forEach(recompute);

const engine = createEngine(() => state.tracks);

// ---- dom helpers -------------------------------------------------------------
const $ = (sel) => document.querySelector(sel);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ---- transport ----------------------------------------------------------------
const playBtn = $('#play');
const bpmSlider = $('#bpm');
const bpmNum = $('#bpmNum');
const masterSlider = $('#master');
const presetSel = $('#preset');
const presetBlurb = $('#presetBlurb');

function setPlayingUI(playing) {
  playBtn.textContent = playing ? '■ Stop' : '▶ Play';
  playBtn.classList.toggle('playing', playing);
  document.body.classList.toggle('running', playing);
}

function togglePlay() {
  if (engine.running) {
    engine.stop();
    setPlayingUI(false);
  } else {
    engine.ensureContext();
    engine.bpm = state.bpm;
    engine.start();
    setPlayingUI(true);
  }
}

playBtn.addEventListener('click', togglePlay);
bpmSlider.addEventListener('input', () => {
  state.bpm = Number(bpmSlider.value);
  engine.bpm = state.bpm;
  bpmNum.textContent = String(state.bpm);
  pushHash();
});
masterSlider.addEventListener('input', () => engine.setMasterVolume(Number(masterSlider.value)));

// ---- presets -------------------------------------------------------------------
function fillPresetSelect() {
  presetSel.appendChild(el('option', '', '— choose a rhythm —')).value = '';
  for (const p of PRESETS) {
    const o = el('option', '', p.name);
    o.value = p.name;
    presetSel.appendChild(o);
  }
}

function applyPreset(name, { silent = false } = {}) {
  const preset = PRESETS.find((p) => p.name === name);
  if (!preset) return;
  const inPreset = new Map(preset.tracks.map((t) => [t.id, t]));
  for (const track of state.tracks) {
    const spec = inPreset.get(track.id);
    if (spec) {
      track.n = spec.n;
      track.k = spec.k;
      track.rot = spec.rot;
      track.muted = false;
      track.solo = false;
      track.vol = PRESET_DEFAULTS.vol;
      track.fx = { ...PRESET_DEFAULTS.fx, ...(spec.fx || {}) };
      recompute(track);
      rebuildRow(track);
      engine.setFX(track.id, track.fx);
    } else {
      track.muted = true;
      track.solo = false;
    }
    syncRowControls(track);
  }
  presetBlurb.textContent = preset.blurb;
  if (!silent) pushHash();
  updateViz();
}

presetSel.addEventListener('change', () => {
  if (presetSel.value) applyPreset(presetSel.value);
});

// ---- randomize ------------------------------------------------------------------
$('#randomize').addEventListener('click', () => {
  const active = [];
  for (const track of state.tracks) {
    track.n = 3 + Math.floor(Math.random() * (N_MAX - 4)); // 3..30
    track.k = 1 + Math.floor(Math.random() * track.n);
    track.rot = Math.floor(Math.random() * track.n);
    recompute(track);
    rebuildRow(track);
    track.muted = true;
    track.solo = false;
    syncRowControls(track);
    active.push(track);
  }
  // shuffle in a random subset
  for (let i = active.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [active[i], active[j]] = [active[j], active[i]];
  }
  const count = 3 + Math.floor(Math.random() * 2);
  active.slice(0, count).forEach((t) => { t.muted = false; });
  presetSel.value = '';
  presetBlurb.textContent = 'Randomized — every loop is a new necklace.';
  pushHash();
  updateViz();
});

// ---- track rows -------------------------------------------------------------------
const tracksEl = $('#tracks');
const rowRefs = new Map(); // id -> { root, grid, cells, mBtn, sBtn, vol, nVal, kVal, rVal }

function stepper(label, value, min, max, onStep) {
  const wrap = el('div', 'stepper');
  wrap.appendChild(el('span', 'stepper-label', label));
  const minus = el('button', 'step-btn', '−');
  const val = el('span', 'step-val', String(value));
  const plus = el('button', 'step-btn', '+');
  minus.addEventListener('click', () => onStep(-1));
  plus.addEventListener('click', () => onStep(1));
  wrap.append(minus, val, plus);
  return { wrap, val };
}

function buildRow(track) {
  const inst = INSTRUMENTS[track.id];
  const root = el('div', 'track-row');
  root.dataset.id = track.id;
  root.style.setProperty('--tc', inst.color);

  // head: color dot + name (click = focus + audition)
  const head = el('button', 'track-head');
  head.appendChild(el('span', 'dot'));
  head.appendChild(el('span', 'track-name', inst.label));
  head.title = `Focus ${inst.label} in the visualizer`;
  head.addEventListener('click', () => {
    setFocus(track.id);
    engine.audition(track.id);
  });

  // mute / solo
  const mBtn = el('button', 'ms-btn mute', 'M');
  mBtn.title = 'Mute';
  const sBtn = el('button', 'ms-btn solo', 'S');
  sBtn.title = 'Solo';
  mBtn.addEventListener('click', () => { track.muted = !track.muted; syncRowControls(track); pushHash(); });
  sBtn.addEventListener('click', () => { track.solo = !track.solo; syncAllSolo(); pushHash(); });

  // volume
  const vol = el('input', 'vol');
  vol.type = 'range';
  vol.min = '0'; vol.max = '1'; vol.step = '0.05';
  vol.value = String(track.vol);
  vol.title = 'Volume';
  vol.addEventListener('input', () => { track.vol = Number(vol.value); });

  // steppers
  const nStep = stepper('steps', track.n, N_MIN, N_MAX, (d) => {
    track.n = Math.max(N_MIN, Math.min(N_MAX, track.n + d));
    track.k = Math.min(track.k, track.n);
    track.rot = ((track.rot % track.n) + track.n) % track.n;
    recompute(track);
    rebuildRow(track);
    syncRowControls(track);
    pushHash();
    updateViz();
  });
  const kStep = stepper('hits', track.k, 0, track.n, (d) => {
    track.k = Math.max(0, Math.min(track.n, track.k + d));
    recompute(track);
    rebuildRow(track);
    syncRowControls(track);
    pushHash();
    updateViz();
  });
  const rStep = stepper('shift', track.rot, 0, track.n - 1, (d) => {
    track.rot = ((track.rot + d) % track.n + track.n) % track.n;
    recompute(track);
    rebuildRow(track);
    syncRowControls(track);
    pushHash();
    updateViz();
  });

  // step grid
  const grid = el('div', 'grid');
  grid.title = 'Click a cell to preview the sound';
  grid.addEventListener('click', (e) => {
    if (e.target.classList.contains('cell')) engine.audition(track.id);
  });

  // FX: toggle button + expandable delay/reverb strip
  const fxBtn = el('button', 'fx-btn', 'FX');
  fxBtn.title = 'Delay & reverb for this track';

  const dBtn = el('button', 'fx-toggle', 'Delay');
  dBtn.title = 'Tempo-synced delay on/off';
  const dTime = el('select', 'fx-select');
  for (const [lab, v] of [['1/16', 1], ['1/8', 2], ['1/8·', 3], ['1/4', 4], ['1/4·', 6]]) {
    const o = el('option', '', lab);
    o.value = String(v);
    dTime.appendChild(o);
  }
  const dMix = el('input', 'fx-range');
  dMix.type = 'range'; dMix.min = '0'; dMix.max = '0.6'; dMix.step = '0.05';
  dMix.title = 'Delay level';
  const vSend = el('input', 'fx-range');
  vSend.type = 'range'; vSend.min = '0'; vSend.max = '0.8'; vSend.step = '0.05';
  vSend.title = 'Reverb send';

  const applyFx = () => {
    engine.setFX(track.id, track.fx);
    syncRowControls(track);
    pushHash();
  };
  dBtn.addEventListener('click', () => { track.fx.delayOn = !track.fx.delayOn; applyFx(); });
  dTime.addEventListener('change', () => { track.fx.div = Number(dTime.value); applyFx(); });
  dMix.addEventListener('input', () => { track.fx.mix = Number(dMix.value); applyFx(); });
  vSend.addEventListener('input', () => { track.fx.verb = Number(vSend.value); applyFx(); });

  const fxStrip = el('div', 'fx-strip');
  fxStrip.hidden = true;
  const dGroup = el('div', 'fx-group');
  dGroup.append(el('span', 'fx-label', 'Delay'), dBtn, dTime, dMix);
  const vGroup = el('div', 'fx-group');
  vGroup.append(el('span', 'fx-label', 'Reverb'), vSend);
  fxStrip.append(dGroup, vGroup);

  fxBtn.addEventListener('click', () => {
    fxStrip.hidden = !fxStrip.hidden;
    fxBtn.classList.toggle('open', !fxStrip.hidden);
  });

  const controls = el('div', 'track-controls');
  controls.append(mBtn, sBtn, vol, nStep.wrap, kStep.wrap, rStep.wrap, fxBtn);

  root.append(head, controls, fxStrip, grid);
  tracksEl.appendChild(root);

  const refs = {
    root, grid, mBtn, sBtn, vol, fxBtn, dBtn, dTime, dMix, vSend,
    nVal: nStep.val, kVal: kStep.val, rVal: rStep.val,
    cells: [], lastCell: -1,
  };
  rowRefs.set(track.id, refs);
  rebuildRow(track);
  syncRowControls(track);
}

function rebuildRow(track) {
  const refs = rowRefs.get(track.id);
  if (!refs) return;
  refs.grid.innerHTML = '';
  refs.cells = [];
  for (let i = 0; i < track.n; i++) {
    const c = el('span', 'cell' + (track.pattern[i] ? ' hit' : ''));
    if (i % 4 === 0) c.classList.add('bar');
    refs.grid.appendChild(c);
    refs.cells.push(c);
  }
  refs.grid.style.setProperty('--n', String(track.n));
}

function syncRowControls(track) {
  const refs = rowRefs.get(track.id);
  if (!refs) return;
  refs.root.classList.toggle('muted', track.muted);
  refs.root.classList.toggle('soloed', track.solo);
  refs.root.classList.toggle('focused', state.focus === track.id);
  refs.mBtn.classList.toggle('on', track.muted);
  refs.sBtn.classList.toggle('on', track.solo);
  refs.vol.value = String(track.vol);
  refs.nVal.textContent = String(track.n);
  refs.kVal.textContent = String(track.k);
  refs.rVal.textContent = String(track.rot);
  const fx = track.fx || {};
  refs.dBtn.classList.toggle('on', !!fx.delayOn);
  refs.dTime.value = String(fx.div ?? 2);
  refs.dMix.value = String(fx.mix ?? 0.3);
  refs.vSend.value = String(fx.verb ?? 0);
  refs.fxBtn.classList.toggle('active', !!fx.delayOn || (fx.verb ?? 0) > 0);
}

function syncAllSolo() {
  for (const t of state.tracks) syncRowControls(t);
}

function setFocus(id) {
  state.focus = id;
  for (const t of state.tracks) syncRowControls(t);
  updateViz();
  pushHash();
}

// ---- visualizer panel ---------------------------------------------------------
const polyCanvas = $('#polyCanvas');
const trackTitle = $('#trackTitle');
const trackInfo = $('#trackInfo');
const bjorklundEl = $('#bjorklund');
const necklaceEl = $('#necklace');

let polyFlash = 0;

function updateViz() {
  const track = trackById(state.focus);
  const inst = INSTRUMENTS[track.id];
  trackTitle.textContent = `${inst.label} · E(${track.k},${track.n})`;
  trackTitle.style.setProperty('--tc', inst.color);
  const iv = intervalVector(track.pattern);
  const ivText = iv.length ? `IOIs (${iv.join(' ')})` : 'no onsets';
  trackInfo.textContent = `${notation(track.pattern)}  ·  ${ivText}  ·  necklace ${necklaceId(track.pattern)}`;
  renderBjorklund(track);
  renderNecklace(track);
}

function renderBjorklund(track) {
  bjorklundEl.innerHTML = '';
  if (track.k === 0 || track.k === track.n) {
    bjorklundEl.appendChild(el(
      'p', 'bjk-empty',
      track.k === 0 ? 'No pulses to distribute — every step is a rest.' : 'Every step is a hit — nothing to distribute.'
    ));
    return;
  }
  const steps = bjorklundSteps(track.k, track.n);
  steps.forEach((s, i) => {
    const row = el('div', 'bjk-step');
    row.appendChild(el('span', 'bjk-note', `${i + 1}. ${s.note}`));
    const chips = el('div', 'bjk-chips');
    for (const g of s.groups) {
      chips.appendChild(el('span', 'bjk-chip' + (g.includes('1') ? ' one' : ' zero'), `[${g}]`));
    }
    row.appendChild(chips);
    bjorklundEl.appendChild(row);
  });
}

function renderNecklace(track) {
  necklaceEl.innerHTML = '';
  const base = euclidRotated(track.k, track.n, 0);
  for (let r = 0; r < track.n; r++) {
    const pat = rotate(base, r);
    const row = el('button', 'neck-row' + (r === track.rot ? ' current' : ''));
    row.title = `Rotation ${r} — click to use`;
    const mini = el('div', 'neck-grid');
    for (const v of pat) mini.appendChild(el('span', 'cell mini' + (v ? ' hit' : '')));
    row.appendChild(mini);
    row.appendChild(el('span', 'neck-num', String(r)));
    row.addEventListener('click', () => {
      track.rot = r;
      recompute(track);
      rebuildRow(track);
      syncRowControls(track);
      pushHash();
      updateViz();
    });
    necklaceEl.appendChild(row);
  }
}

// ---- URL hash state ------------------------------------------------------------
function fxPart(t) {
  const fx = t.fx || {};
  const isDefault =
    !fx.delayOn && (fx.div ?? 2) === 2 &&
    Math.abs((fx.mix ?? 0.3) - 0.3) < 0.001 && Math.abs(fx.verb ?? 0) < 0.001;
  if (isDefault) return '';
  return `|${fx.delayOn ? 1 : 0}~${fx.div ?? 2}~${(fx.mix ?? 0.3).toFixed(2)}~${(fx.verb ?? 0).toFixed(2)}`;
}

function pushHash() {
  const d = state.tracks
    .map((t) => `${t.id}:${t.k}/${t.n}/${t.rot}:${t.muted ? 1 : 0}${fxPart(t)}`)
    .join(',');
  history.replaceState(null, '', `#d=${d}&bpm=${state.bpm}&f=${state.focus}`);
}

function readHash() {
  const h = location.hash.slice(1);
  if (!h) return false;
  const params = new URLSearchParams(h);
  const d = params.get('d');
  if (!d) return false;
  let ok = false;
  for (const part of d.split(',')) {
    const [head, fxStr] = part.split('|');
    const m = head.match(/^(\w+):(\d+)\/(\d+)\/(\d+):([01])$/);
    if (!m) continue;
    const track = trackById(m[1]);
    if (!track) continue;
    track.n = Math.max(N_MIN, Math.min(N_MAX, Number(m[3])));
    track.k = Math.max(0, Math.min(track.n, Number(m[2])));
    track.rot = Number(m[4]);
    track.muted = m[5] === '1';
    if (fxStr) {
      const [dOn, div, mix, verb] = fxStr.split('~');
      track.fx = {
        delayOn: dOn === '1',
        div: Math.max(1, Number(div) || 2),
        mix: Number(mix) || 0,
        verb: Number(verb) || 0,
      };
    }
    recompute(track);
    ok = true;
  }
  if (!ok) return false;
  state.bpm = Math.max(30, Math.min(240, Number(params.get('bpm')) || 100));
  const f = params.get('f');
  if (f && trackById(f)) state.focus = f;
  return true;
}

// ---- render loop ------------------------------------------------------------------
const hitTimers = new Map();

function frame() {
  requestAnimationFrame(frame);

  // Audio events that have come due -> flash rows + polygon.
  for (const ev of engine.drainEvents()) {
    const refs = rowRefs.get(ev.trackId);
    if (refs) {
      refs.root.classList.add('hit');
      clearTimeout(hitTimers.get(ev.trackId));
      hitTimers.set(ev.trackId, setTimeout(() => refs.root.classList.remove('hit'), 110));
    }
    if (ev.trackId === state.focus) polyFlash = 1;
  }

  // Playhead cells (only touch the DOM when the active cell changes).
  const ph = engine.playhead();
  for (const track of state.tracks) {
    const refs = rowRefs.get(track.id);
    if (!refs) continue;
    const cell = ph != null ? Math.floor(ph) % track.n : -1;
    if (cell !== refs.lastCell) {
      if (refs.lastCell >= 0 && refs.cells[refs.lastCell]) {
        refs.cells[refs.lastCell].classList.remove('now');
      }
      if (cell >= 0 && refs.cells[cell]) refs.cells[cell].classList.add('now');
      refs.lastCell = cell;
    }
  }

  // Polygon view for the focused track.
  polyFlash *= 0.88;
  if (polyFlash < 0.02) polyFlash = 0;
  const track = trackById(state.focus);
  const localStep = ph != null ? ((ph % track.n) + track.n) % track.n : null;
  drawPolygon(polyCanvas, track.pattern, {
    color: INSTRUMENTS[track.id].color,
    step: localStep,
    flash: polyFlash,
    title: `E(${track.k},${track.n})`,
  });
}

// ---- keyboard -----------------------------------------------------------------------
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement ? document.activeElement.tagName : '';
  if (e.code === 'Space' && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(tag)) {
    e.preventDefault();
    togglePlay();
  }
});

// ---- init ------------------------------------------------------------------------------
fillPresetSelect();
for (const t of state.tracks) buildRow(t);
if (!readHash()) {
  applyPreset('Tresillo', { silent: true });
  presetSel.value = 'Tresillo';
}
for (const t of state.tracks) { rebuildRow(t); syncRowControls(t); }
for (const t of state.tracks) engine.setFX(t.id, t.fx);
bpmSlider.value = String(state.bpm);
bpmNum.textContent = String(state.bpm);
masterSlider.value = '0.9';
updateViz();
pushHash();
requestAnimationFrame(frame);