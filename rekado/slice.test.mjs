// node slice.test.mjs — a cut must conserve volume and leave both halves watertight.
import assert from 'node:assert';
import { slicePart, volume, heap } from './slice.js';
import { SphereGeometry } from './three.min.js';
const g = new SphereGeometry(1, 24, 16).toNonIndexed();
const ball = { skin: { p: [...g.attributes.position.array], n: [...g.attributes.normal.array] }, flesh: { p: [], n: [] } };
const V = volume(ball); assert(V > 3.9);
let pieces = [ball];
for (const [n, d] of [[[1, 0, 0], .2], [[0, 0, 1], -.1], [[.6, 0, .8], .05], [[.6, .8, 0], .1]]) {
  pieces = pieces.flatMap(p => slicePart(p, n, d)).filter(p => p.skin.p.length + p.flesh.p.length);
  const sum = pieces.reduce((s, p) => s + volume(p), 0);
  assert(Math.abs(sum - V) < 1e-3, `volume drifted: ${sum} vs ${V}`);
  assert(pieces.every(p => volume(p) > 0));
}
assert(pieces.length > 8);
// food heaped in a bowl must not sink into its neighbour, go through the bowl or hang over the rim
const floor = r => r * r * .4, P = ball.skin.p.map(x => x * .3), pile = heap(Array.from({ length: 30 }, () => ({})), () => [{ P }], floor, 1.2, () => 1.4);
assert(pile.length > 8 && pile.length < 30, `heaped ${pile.length}`);
for (const { at: [x, y, z] } of pile) {
  assert(Math.hypot(x, z) + .3 < 1.26, 'over the rim'); assert(y - .3 > floor(Math.hypot(x, z)) - .1, 'through the bowl'); assert(y + .3 < 1.41, 'too high');
  assert(pile.every(({ at: q }) => q[0] === x && q[1] === y && q[2] === z || Math.hypot(q[0] - x, q[1] - y, q[2] - z) > .5), 'sunk into its neighbour');
}
console.log('ok', pieces.length, 'pieces,', pile.length, 'heaped');
