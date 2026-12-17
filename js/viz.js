// viz.js — canvas visualizations. The hero view is the paper's polygon
// representation: n points on a circle, onsets connected in temporal order,
// inter-onset-interval (IOI) labels on each chord, and a rotating hand that
// tracks the playhead.

import { polygonOnsets, intervalVector, bitString } from './euclid.js';

/** Size a canvas to its CSS box × devicePixelRatio. Returns ctx (CSS-pixel space). */
function fitCanvas(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w === 0 || h === 0) return null;
  const pw = Math.round(w * dpr);
  const ph = Math.round(h * dpr);
  if (canvas.width !== pw || canvas.height !== ph) {
    canvas.width = pw;
    canvas.height = ph;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}

const TAU = Math.PI * 2;
const angleAt = (step, n) => (TAU * step) / n - Math.PI / 2; // step 0 at top

/**
 * Draw the Euclidean polygon for a pattern.
 * opts: {
 *   color: css color for onsets/chords/hand,
 *   step: fractional current position in the loop (0..n), or null when stopped,
 *   flash: 0..1 recent-hit intensity at the hand,
 *   title: center label, e.g. "E(3,8)"
 * }
 */
export function drawPolygon(canvas, pattern, opts = {}) {
  const ctx = fitCanvas(canvas);
  if (!ctx) return;
  const n = pattern.length;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) / 2 - 26;
  if (n === 0 || R <= 10) return;

  const color = opts.color || '#4cc9f0';
  const onsets = polygonOnsets(pattern); // cyclic order, starts at first hit
  const gaps = intervalVector(pattern);
  const px = (a) => cx + R * Math.cos(a);
  const py = (a) => cy + R * Math.sin(a);

  // --- ring of step ticks ---
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const a = angleAt(i, n);
    const isHit = pattern[i];
    const r0 = R - (isHit ? 0 : 5);
    ctx.strokeStyle = isHit ? 'rgba(255,255,255,0.0)' : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.moveTo(cx + r0 * Math.cos(a), cy + r0 * Math.sin(a));
    ctx.lineTo(cx + (R + 6) * Math.cos(a), cy + (R + 6) * Math.sin(a));
    ctx.stroke();
  }
  // faint full circle
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, TAU);
  ctx.stroke();

  // --- chords between consecutive onsets + IOI labels ---
  if (onsets.length >= 2) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    onsets.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.angle), py(p.angle)) : ctx.lineTo(px(p.angle), py(p.angle))));
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 1;

    // IOI numbers at chord midpoints, nudged toward center
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < onsets.length; i++) {
      const a = onsets[i].angle;
      const b = onsets[(i + 1) % onsets.length].angle;
      // midpoint along the shorter arc, pulled inward
      let da = b - a;
      while (da <= -Math.PI) da += TAU;
      while (da > Math.PI) da -= TAU;
      const mid = a + da / 2;
      const chordLen = 2 * R * Math.abs(Math.sin(da / 2));
      const sag = Math.sqrt(Math.max(0, R * R - (chordLen / 2) * (chordLen / 2)));
      const mr = Math.max(0, sag - 14); // keep labels inside the polygon
      const lx = cx + mr * Math.cos(mid);
      const ly = cy + mr * Math.sin(mid);
      ctx.fillStyle = 'rgba(10,12,16,0.9)';
      const label = String(gaps[i]);
      const tw = ctx.measureText(label).width;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(lx - tw / 2 - 4, ly - 9, tw + 8, 18, 5);
      else ctx.rect(lx - tw / 2 - 4, ly - 9, tw + 8, 18);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(label, lx, ly + 0.5);
    }
  } else if (onsets.length === 1) {
    // single onset: IOI label near the dot
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.textAlign = 'center';
    ctx.fillText(String(gaps[0] ?? n), px(onsets[0].angle) * 0.82 + cx * 0.18, py(onsets[0].angle) * 0.82 + cy * 0.18);
  }

  // --- onset dots ---
  const flash = opts.flash || 0;
  for (const p of onsets) {
    const r = 5 + flash * 3;
    ctx.beginPath();
    ctx.arc(px(p.angle), py(p.angle), r, 0, TAU);
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10 + flash * 18;
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // --- rotating hand ---
  if (opts.step != null) {
    const a = angleAt(opts.step, n);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px(a), py(a));
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px(a), py(a), 4 + flash * 2, 0, TAU);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }

  // --- center label ---
  if (opts.title) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '700 15px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(opts.title, cx, cy - 9);
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.font = '500 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(bitString(pattern).replace(/1/g, 'x').replace(/0/g, '.'), cx, cy + 10);
  }
}

/**
 * Mini step-grid renderer for canvases (used for the rotation/necklace
 * preview strips). opts: { color, cell = 12, gap = 2 }
 * Returns the pixel width used.
 */
export function drawMiniGrid(canvas, pattern, opts = {}) {
  const ctx = fitCanvas(canvas);
  if (!ctx) return 0;
  const n = pattern.length;
  const cell = opts.cell || 12;
  const gap = opts.gap || 2;
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * (window.devicePixelRatio || 1));
  canvas.height = Math.round(h * (window.devicePixelRatio || 1));
  ctx.setTransform(window.devicePixelRatio || 1, 0, 0, window.devicePixelRatio || 1, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const total = n * (cell + gap) - gap;
  const x0 = Math.max(0, (w - total) / 2);
  const y0 = (h - cell) / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (cell + gap);
    ctx.fillStyle = pattern[i] ? opts.color || '#4cc9f0' : 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y0, cell, cell, 3);
    else ctx.rect(x, y0, cell, cell);
    ctx.fill();
  }
  return total;
}