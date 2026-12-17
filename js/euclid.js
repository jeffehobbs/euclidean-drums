// euclid.js — Euclidean rhythm generation + analysis utilities.
// E(k, n): distribute k onsets as evenly as possible over n steps (k <= n).
// Implementation follows Bjorklund's grouping algorithm exactly as described
// in Toussaint, "Euclidean Rhythms in World Music" (2005), so the base
// pattern matches the paper's canonical notation:
//   E(3,8)  = x . . x . . x .   (tresillo)
//   E(5,8)  = x . x x . x x .   (cinquillo)
//   E(5,13) = 1 0 0 1 0 1 0 0 1 0 1 0 0

/**
 * Generate the base Euclidean pattern E(k, n) as an array of 0/1, length n.
 * The pattern is maximally even and starts with a hit (for k >= 1).
 */
export function euclid(k, n) {
  return bjorklundMerge(k, n).pattern;
}

/** Rotate a pattern left by `r` positions (r taken mod n). */
export function rotate(pattern, r) {
  const n = pattern.length;
  if (n === 0) return pattern;
  r = ((r % n) + n) % n;
  return pattern.slice(r).concat(pattern.slice(0, r));
}

/** Pattern with rotation applied: E(k,n) rotated left by r. */
export function euclidRotated(k, n, r) {
  return rotate(euclid(k, n), r);
}

/** Format a pattern as "x . . x . ." notation. */
export function notation(pattern) {
  return pattern.map((v) => (v ? 'x' : '.')).join(' ');
}

/** Compact "1001010" string. */
export function bitString(pattern) {
  return pattern.join('');
}

/**
 * Interval vector: gaps between consecutive onsets, in cyclic order,
 * starting from the first onset. E(3,8) tresillo -> [3,3,2].
 */
export function intervalVector(pattern) {
  const idx = [];
  pattern.forEach((v, i) => v && idx.push(i));
  if (idx.length < 2) return idx.length === 1 ? [pattern.length] : [];
  const gaps = [];
  for (let i = 0; i < idx.length; i++) {
    const next = idx[(i + 1) % idx.length];
    gaps.push((next - idx[i] + pattern.length) % pattern.length || pattern.length);
  }
  return gaps;
}

/** Canonical necklace id: lexicographically smallest rotation (rotation class). */
export function necklaceId(pattern) {
  let best = null;
  for (let r = 0; r < pattern.length; r++) {
    const s = bitString(rotate(pattern, r));
    if (best === null || s < best) best = s;
  }
  return best;
}

/**
 * Bjorklund's grouping algorithm, exposed as a sequence of steps for the
 * "How it works" visualization. Reproduces the paper's worked example:
 *
 * E(5,13):
 *   [1][1][1][1][1][0][0][0][0][0][0][0][0]
 *   -> [10][10][10][10][10] [0][0][0]
 *   -> [100][100][100] [10][10]
 *   -> [10010][10010] [100]
 *   -> concatenated [1001010010100]
 *
 * Each round places every group of one type after a successive group of the
 * other type, round-robin; groups that don't get a partner carry over to the
 * next round. The process stops when the carry-over is a single sequence (or
 * runs out). Returns [{ groups: string[], note: string }...] where the final
 * step holds the full concatenation.
 */
export function bjorklundSteps(k, n) {
  return bjorklundMerge(k, n).steps;
}

/** Shared core: run the merge, recording steps; return { steps, pattern }. */
function bjorklundMerge(k, n) {
  k = Math.max(0, Math.min(k, n));
  n = Math.max(0, n | 0);
  const steps = [];
  if (n === 0) return { steps, pattern: [] };

  if (k === 0) {
    steps.push({ groups: new Array(n).fill('0'), note: 'No pulses — all rests.' });
    return { steps, pattern: new Array(n).fill(0) };
  }
  if (k === n) {
    steps.push({ groups: new Array(n).fill('1'), note: 'Every step is a hit.' });
    return { steps, pattern: new Array(n).fill(1) };
  }

  // Start: k one-bit pulse groups followed by (n-k) zero-bit rest groups.
  // Each round, every group of the "distributed" type is placed after a
  // successive group of the other type; unpaired groups carry over and their
  // type becomes the distributed type next round. Stop when the carry-over
  // is a single sequence (or runs out) — Bjorklund's stopping rule.
  let groups = new Array(k).fill('1').concat(new Array(n - k).fill('0'));
  let distType = '0';
  steps.push({
    groups: groups.slice(),
    note: `Start: ${k} pulses and ${n - k} rests, one bit per group.`,
  });

  let lastDisplay = groups;
  while (true) {
    const A = groups.filter((g) => g !== distType);
    const B = groups.filter((g) => g === distType);
    if (A.length === 0 || B.length === 0) break;

    const count = Math.min(A.length, B.length);
    const merged = [];
    for (let i = 0; i < A.length; i++) {
      merged.push(A[i] + (i < B.length ? B[i] : ''));
    }
    // Unpaired groups: when A is longer they are already inside `merged`.
    const carryFromA = A.length > B.length;
    const carry = carryFromA ? A.slice(count) : B.slice(count);
    const display = carryFromA ? merged : merged.concat(carry);

    lastDisplay = display;
    steps.push({
      groups: display,
      note:
        carry.length === 0
          ? `Place each [${distType}] after successive [${A[0]}] groups — none left over.`
          : carry.length === 1
            ? `Place each [${distType}] after successive [${A[0]}] groups — the remainder is a single sequence, so stop.`
            : `Place each [${distType}] after successive [${A[0]}] groups — ${carry.length} carry over to the next round.`,
    });

    if (carry.length <= 1) break;
    groups = display;
    distType = carry[0];
  }

  const finalBits = lastDisplay.join('');
  steps.push({ groups: [finalBits], note: 'Concatenate left to right.' });
  return { steps, pattern: finalBits.split('').map(Number) };
}

/**
 * Onset positions on a circle for the polygon view: point i sits at
 * angle 2*PI*i/n; onsets are the pattern's 1 positions. Returns the
 * positions in cyclic onset order (used for drawing chords + IOI labels).
 */
export function polygonOnsets(pattern) {
  const n = pattern.length;
  const pts = [];
  pattern.forEach((v, i) => {
    if (v) {
      const a = (2 * Math.PI * i) / n - Math.PI / 2; // start at top
      pts.push({ i, angle: a, x: Math.cos(a), y: Math.sin(a) });
    }
  });
  return pts;
}