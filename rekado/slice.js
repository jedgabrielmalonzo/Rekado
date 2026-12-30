// Cuts a closed triangle soup with the plane n·p = d and caps both halves.
// part = { skin:{p:[],n:[]}, flesh:{p:[],n:[]} }  (flat xyz positions + normals)
// ponytail: caps are a fan from the centroid, so deeply concave cross-sections overlap slightly;
// swap in earcut if an ingredient ever needs a C-shaped section.
const empty = () => ({ skin: { p: [], n: [] }, flesh: { p: [], n: [] } });

export function slicePart(part, n, d) {
  const front = empty(), back = empty(), seg = [];
  for (const key of ['skin', 'flesh']) {
    const P = part[key].p, N = part[key].n, side = j => { const s = P[j] * n[0] + P[j + 1] * n[1] + P[j + 2] * n[2] - d; return Math.abs(s) < 1e-6 ? 1e-6 : s; };
    for (let i = 0; i < P.length; i += 9) {
      const S = [side(i), side(i + 3), side(i + 6)], pos = (S[0] > 0) + (S[1] > 0) + (S[2] > 0);
      if (pos === 3 || !pos) { const o = (pos ? front : back)[key]; for (let j = i; j < i + 9; j++) { o.p.push(P[j]); o.n.push(N[j]); } continue; }   // most triangles miss the blade
      const v = S.map((s, k) => { const j = i + k * 3; return { s, p: [P[j], P[j + 1], P[j + 2]], n: [N[j], N[j + 1], N[j + 2]] }; });
      const k = v.findIndex(q => (q.s > 0) === (pos === 1));     // the vertex alone on its side
      const a = v[k], b = v[(k + 1) % 3], c = v[(k + 2) % 3];
      const ab = mix(a, b), ac = mix(a, c);
      const lone = pos === 1 ? front : back, pair = pos === 1 ? back : front;
      push(lone[key], a, ab, ac);
      push(pair[key], ab, b, c); push(pair[key], ab, c, ac);
      seg.push([ab.p, ac.p]);
    }
  }
  if (seg.length > 2) {
    const c = [0, 0, 0];
    for (const [a, b] of seg) for (let i = 0; i < 3; i++) c[i] += (a[i] + b[i]) / (2 * seg.length);
    const neg = n.map(x => -x);
    for (const [a, b] of seg) { cap(front.flesh, c, a, b, neg); cap(back.flesh, c, a, b, n); }
  }
  return [front, back];
}
function mix(a, b) {
  const t = a.s / (a.s - b.s), l = (x, y) => x.map((q, i) => q + (y[i] - q) * t);
  return { p: l(a.p, b.p), n: l(a.n, b.n) };
}
function push(o, ...vs) { for (const v of vs) { o.p.push(...v.p); o.n.push(...v.n); } }
function cap(o, c, a, b, n) {
  const u = a.map((x, i) => x - c[i]), w = b.map((x, i) => x - c[i]);
  const x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const ok = x[0] * n[0] + x[1] * n[1] + x[2] * n[2] > 0;
  o.p.push(...c, ...(ok ? a : b), ...(ok ? b : a)); o.n.push(...n, ...n, ...n);
}
export const volume = part => {
  let v = 0;
  for (const k of ['skin', 'flesh']) { const P = part[k].p;
    for (let i = 0; i < P.length; i += 9) { const [a, b, c, d, e, f, g, h, j] = P.slice(i, i + 9);
      v += (a * (e * j - f * h) - b * (d * j - f * g) + c * (d * h - e * g)) / 6; } }
  return v;
};

// Heaps chopped food in a bowl so nothing sinks into its neighbour, through the side or over the rim.
// The bowl is a height map: every piece tries a few turns and spots, and lands where its top ends up lowest.
// turns(piece) = [{ P }], its triangles turned a few ways, flat xyz around its middle; floor(r) = the inside of the bowl.
// Returns the pieces that fit below top(piece), each with .at = [x, y, z] and .turn = the one it landed in.
export function heap(pieces, turns, floor, rim, top) {
  const R = 24, u = rim / R, W = 2 * R + 3, mid = (R + 1) * (W + 1), dist = i => Math.hypot(i % W - R - 1, Math.floor(i / W) - R - 1) * u;
  const H = Float32Array.from({ length: W * W }, (_, i) => dist(i) > rim + 1e-3 ? Infinity : floor(dist(i)));   // one blocked cell all around keeps pieces off the rim
  return pieces.filter(o => {
    let best = { top: top(o) };
    for (const turn of turns(o)) {
      const P = turn.P, lo = new Float32Array(W * W).fill(Infinity), hi = new Float32Array(W * W).fill(-Infinity), cells = []; let peak = -Infinity;
      for (let i = 0; i < P.length; i += 9) {
        const ax = P[i], ay = P[i + 1], az = P[i + 2], bx = P[i + 3], by = P[i + 4], bz = P[i + 5], cx = P[i + 6], cy = P[i + 7], cz = P[i + 8];
        const n = Math.ceil(Math.max(Math.abs(ax - bx), Math.abs(az - bz), Math.abs(bx - cx), Math.abs(bz - cz), Math.abs(cx - ax), Math.abs(cz - az)) / u) || 1;
        for (let j = 0; j < n; j++) for (let k = 0; k < n - j; k++) {   // dots close enough to leave no gaps
          const a = (j + 1 / 3) / n, b = (k + 1 / 3) / n, c = 1 - a - b, y = a * ay + b * by + c * cy, q = mid + Math.round((a * ax + b * bx + c * cx) / u) + W * Math.round((a * az + b * bz + c * cz) / u);
          if (lo[q] === Infinity) cells.push(q);
          if (y < lo[q]) lo[q] = y;
          if (y > hi[q]) hi[q] = y;
          if (y > peak) peak = y;
        }
      }
      for (let s = 0; s < 60; s++) {
        const a = Math.random() * 7, r = s && Math.sqrt(Math.random()) * R, x = Math.round(Math.cos(a) * r), z = Math.round(Math.sin(a) * r), d = z * W + x; let y = -Infinity;
        for (const q of cells) { y = Math.max(y, (H[q + d] ?? Infinity) - lo[q]); if (y + peak >= best.top) break; }
        if (y + peak < best.top) best = { top: y + peak, at: [x * u, y, z * u], turn, d, cells, hi };
      }
    }
    if (!best.at) return false;
    for (const q of best.cells) H[q + best.d] = best.at[1] + best.hi[q];
    return Object.assign(o, { at: best.at, turn: best.turn });
  });
}
