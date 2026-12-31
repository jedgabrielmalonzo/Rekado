import * as THREE from './three.min.js';
import { slicePart, heap } from './slice.js';
import { CAST, DISHES, PROPS, paint } from './food.js';
import { initSound, awake, mute, volume, suspend, fx, snd, speak, hush, level } from './sound.js';
import { VOICE } from './voice.js';
import { makeKubo } from './kubo.js';
import { makeStory } from './story.js';
import { makeCrockery } from './crockery.js';
import { bake } from './bake.js';
await Promise.all(['9px Londrina', '700 9px Grandstander'].map(f => document.fonts.load(f))).catch(() => {});   // the labels painted on canvases below need them

const $ = id => document.getElementById(id), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const UP = V(0, 1, 0);
// Tuning knobs
const T = { swing: .13, bonus: 5.5, drain: 2.2, missCost: .5, reward: 38, maxPieces: 44, evade: .42, regen: .04 };

// ---------- renderer & kitchen ----------
const gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); gl.debug.checkShaderErrors = false;   // asking after every shader makes the browser wait for it
document.body.prepend(gl.domElement);
// a phone may drop all graphics while the game is in the background. Then load the page again: the progress is saved, only the dish in work starts over
gl.domElement.addEventListener('webglcontextrestored', () => performance.now() > 1e4 && location.reload());
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap;
gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#3a2412');
const cam = new THREE.PerspectiveCamera(50, 1, .1, 80);
{ // soft studio environment for reflections
  const s = new THREE.Scene(); s.background = new THREE.Color('#5b4636');
  for (const [x, y, z, w, h, k] of [[-4, 6, 2, 5, 5, 9], [5, 4, 4, 2, 5, 4], [0, 3, -7, 8, 2, 2]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff0d8').multiplyScalar(k), side: 2 }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  scene.environment = new THREE.PMREMGenerator(gl).fromScene(s, .04).texture; scene.environmentIntensity = .55;
}
const hemi = new THREE.HemisphereLight('#ffeccc', '#7a3d1a', 1.1); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff0d2', 2.7); sun.position.set(-6, 11, 3); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 26 });
sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 4; scene.add(sun);

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; return t;
}
const std = (o) => new THREE.MeshStandardMaterial({ roughness: .5, ...o });
function add(geo, mat, x, y, z, par = scene, cast = true) { geo.attributes.raw ??= geo.attributes.position; const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = true; par.add(m); return m; }
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);

const wood = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#87451c'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const y = Math.random() * h, x = Math.random() * w, l = rnd(60, 420);
    g.strokeStyle = pick(['#5f2c0e', '#a9652f', '#73380f', '#b97a42', '#4d220a']); g.globalAlpha = rnd(.08, .32); g.lineWidth = rnd(.6, 3);
    g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + rnd(-5, 5), x + l * .6, y + rnd(-5, 5), x + l, y + rnd(-3, 3)); g.stroke(); }
  g.globalAlpha = .55; g.fillStyle = '#4e2208'; for (let y = 0; y < h; y += 256) g.fillRect(0, y, w, 3);
}, 3, 2.8);
add(new THREE.BoxGeometry(30, .6, 18), std({ map: wood, roughness: .42 }), 0, -.3, 3.8, scene, false);
const back = new THREE.Group(); scene.add(back);   // the wall steps back in the opening so Nanay can stand behind the table
// kalendaryo from the neighbourhood hardware store
add(new THREE.PlaneGeometry(1.9, 2.5), std({ roughness: .9, map: canvasTex(380, 500, (g) => {
  g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 380, 500); g.fillStyle = '#d8201a'; g.fillRect(0, 0, 380, 120);
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '58px Londrina, sans-serif'; g.fillText('DISYEMBRE', 190, 84);
  g.font = '25px Londrina, sans-serif'; for (let d = 1; d <= 31; d++) { const k = d + 1; g.fillStyle = k % 7 ? '#2a0f0a' : '#d8201a'; g.fillText(d, 45 + (k % 7) * 48, 172 + (k / 7 | 0) * 54); }
  g.strokeStyle = '#d8201a'; g.lineWidth = 5; g.beginPath(); g.arc(45 + (32 % 7) * 48, 163 + (32 / 7 | 0) * 54, 25, 0, 7); g.stroke();
}) }), 3.1, 3.4, -5.1, back);
// the giant spoon and fork every dining room owns
const big = new THREE.Group(); back.add(big); const apart = makeKubo({ add, std, lathe, canvasTex, back, day: big });
{ const m = std({ color: '#6b3412', roughness: .35 }), sp = new THREE.Group(), fk = new THREE.Group();
  add(new THREE.SphereGeometry(.62, 24, 16).scale(1, 1.35, .22), m, 0, 1.5, 0, sp); add(new THREE.CapsuleGeometry(.13, 2.6, 6, 12), m, 0, -.6, 0, sp);
  add(new THREE.CapsuleGeometry(.13, 2.6, 6, 12), m, 0, -.6, 0, fk); add(new THREE.BoxGeometry(1.05, .5, .16), m, 0, .95, 0, fk);
  for (let i = -1; i < 2; i++) add(new THREE.CapsuleGeometry(.1, 1.1, 4, 10), m, i * .42, 1.7, 0, fk);
  sp.position.set(-1.6, 3.5, -5); fk.position.set(.1, 3.5, -5); big.add(sp, fk); }
bake(back, [big, ...apart]);
// kaldero: chopped food flies in here
const POT = V(-4.6, 0, -3.5), potG = new THREE.Group();
{ const m = std({ color: '#b9bfc4', metalness: .85, roughness: .32, side: 2 }), g = potG;
  add(lathe([[0, .05], [1.05, .05], [1.3, .4], [1.35, 1.25], [1.5, 1.32], [1.5, 1.4], [1.28, 1.38], [1.22, .4], [0, .2]]), m, 0, 0, 0, g);
  add(new THREE.CircleGeometry(1.25, 32).rotateX(-Math.PI / 2), std({ color: '#c8741c', roughness: .12 }), 0, 1, 0, g);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(.26, .07, 8, 18), std({ color: '#2a2422' }), s * 1.55, 1.05, 0, g).rotation.x = Math.PI / 2;
  g.position.copy(POT); scene.add(g); }
const stew = new THREE.Group(); potG.add(stew);   // what has been chopped so far, floating in the broth
const solids = [{ x: POT.x, z: POT.z, r: 1.5, h: 1.42, hard: 1 }, ...makeCrockery({ add, std, lathe, canvasTex, buildGeo })];   // things on the table: the knife cannot pass through the pot and smashes the rest
{ const pool = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2);
  for (const o of solids.slice(1)) { bake(o.g).scale.setScalar(o.s); scene.add(o.g); o.spill = add(pool, std({ color: o.juice, roughness: .05, transparent: true, opacity: .8 }), 0, .014, 0, scene, false); o.spill.scale.set(o.wet, 1, o.wet * .75); o.spill.visible = false; } }
{ const t = canvasTex(256, 256, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#d8201a99'; for (let i = 0; i < 256; i += 64) { g.fillRect(i, 0, 28, 256); g.fillRect(0, i, 256, 28); } }, 2, 2);
  const m = add(new THREE.BoxGeometry(3.4, .05, 3), std({ map: t, roughness: .95 }), -6.6, .03, 2.4, scene, false); m.rotation.y = .35; }

// ---------- pieces: anything the knife can cut ----------
const pieces = [], props = [], flying = [], M4 = new THREE.Matrix4();
function buildGeo(p) {
  const n = p.skin.p.length / 3, g = new THREE.BufferGeometry();
  const pos = new Float32Array(p.skin.p.length + p.flesh.p.length), nor = new Float32Array(pos.length);
  pos.set(p.skin.p); pos.set(p.flesh.p, p.skin.p.length); nor.set(p.skin.n); nor.set(p.flesh.n, p.skin.p.length);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('raw', g.attributes.position); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (n) g.addGroup(0, n, 0); if (p.flesh.p.length) g.addGroup(n, p.flesh.p.length / 3, 1);
  return g;
}
function makePiece(parts, s, pos, quat) {
  const lo = [1 / 0, 1 / 0, 1 / 0], hi = lo.map(q => -q);
  for (const p of parts) for (const k of ['skin', 'flesh']) { const P = p[k].p; for (let i = 0, a = 0; i < P.length; i++, a = a === 2 ? 0 : a + 1) { const q = P[i]; if (q < lo[a]) lo[a] = q; if (q > hi[a]) hi[a] = q; } }
  const box = new THREE.Box3(V(...lo), V(...hi)), c = box.getCenter(V()), g = new THREE.Group(), inner = new THREE.Group();
  inner.scale.setScalar(s); inner.position.copy(c).multiplyScalar(-s); g.add(inner);
  for (const p of parts) { const m = new THREE.Mesh(buildGeo(p), p.mats); m.castShadow = m.receiveShadow = true; inner.add(m); }
  g.quaternion.copy(quat); g.position.copy(pos).add(c.clone().multiplyScalar(s).applyQuaternion(quat)); scene.add(g);
  const size = box.getSize(V()).multiplyScalar(s);
  const o = { parts, g, inner, s, c, r: Math.max(size.x, size.z) / 2, v: V(), vy: 0, tq: quat.clone(), rest: 0 }; settle(o); return o;
}
function settle(o) { // height at which the piece rests on the board in its target pose
  let lo = 0; const e = M4.makeRotationFromQuaternion(o.tq).elements, [a, b, c] = [e[1], e[5], e[9]], d = a * o.c.x + b * o.c.y + c * o.c.z;
  for (const p of o.parts) for (const k of ['skin', 'flesh']) { const P = p[k].p; for (let i = 0; i < P.length; i += 9) lo = Math.min(lo, P[i] * a + P[i + 1] * b + P[i + 2] * c - d); }
  o.rest = -lo * o.s;
}
function drop(o) { o.g.removeFromParent(); o.g.traverse(m => m.geometry?.dispose()); }
// cut piece o with the blade (centre k, unit direction d, half length h). Returns [a,b] or null.
function cutPiece(o, k, d, h) {
  const N = V(d.z, 0, -d.x), rel = V().subVectors(o.g.position, k);
  if (Math.abs(rel.dot(d)) > h + o.r * .7 || Math.abs(rel.dot(N)) > o.r * 1.5) return null;
  o.g.updateMatrixWorld(true);
  const pl = new THREE.Plane().setFromNormalAndCoplanarPoint(N, k).applyMatrix4(o.inner.matrixWorld.clone().invert());
  const n = pl.normal.toArray(), dd = -pl.constant, A = [], B = [];
  let lo = 0, hi = 0;
  for (const p of o.parts) for (const key of ['skin', 'flesh']) { const P = p[key].p; for (let i = 0; i < P.length; i += 3) { const s = P[i] * n[0] + P[i + 1] * n[1] + P[i + 2] * n[2] - dd; if (s < lo) lo = s; if (s > hi) hi = s; } }
  if (lo * o.s > -.06 || hi * o.s < .06) return null;
  for (const p of o.parts) { const [f, b] = slicePart(p, n, dd); for (const [q, L] of [[f, A], [b, B]]) if (q.skin.p.length + q.flesh.p.length) L.push({ ...q, mats: p.mats }); }
  const base = o.inner.getWorldPosition(V()), q = o.g.quaternion.clone();
  const out = [[A, 1], [B, -1]].map(([L, s]) => {
    const w = makePiece(L, o.s, base, q);
    w.tq.premultiply(new THREE.Quaternion().setFromAxisAngle(V().crossVectors(N.clone().multiplyScalar(-s), UP).normalize(), rnd(.25, .5))).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, rnd(-.2, .2)));
    settle(w); w.v.copy(N).multiplyScalar(s * rnd(2.2, 3.4)).addScaledVector(d, rnd(-.8, .8)); w.vy = rnd(1.5, 3); w.far = o.far; return w;
  });
  drop(o); return out;
}
function tickPieces(L, dt) {
  for (let i = 0; i < L.length; i++) { const o = L[i], p = o.g.position;
    p.addScaledVector(o.v, dt); o.v.multiplyScalar(Math.exp(-6 * dt)); o.vy -= 22 * dt; p.y += o.vy * dt;
    if (p.y < o.rest) { p.y = o.rest; o.vy = o.vy < -3 ? -o.vy * .25 : 0; }
    o.g.quaternion.slerp(o.tq, 1 - Math.exp(-9 * dt));
    if (o.far) p.z = Math.max(p.z, -4.7); else { p.x = clamp(p.x, -ARENA.x - .8, ARENA.x + .8); p.z = clamp(p.z, -ARENA.z - .6, ARENA.z + .6); }
    if (L === pieces) for (let j = i + 1; j < L.length; j++) { const q = L[j].g.position, dx = q.x - p.x, dz = q.z - p.z, m = (o.r + L[j].r) * .55, dd = Math.hypot(dx, dz);
      if (dd < m && dd > .001) { const k = (m - dd) / dd * Math.min(1, 5 * dt); p.x -= dx * k; p.z -= dz * k; q.x += dx * k; q.z += dz * k; } }
  }
}

// ---------- breakables turn into shards, which are props like any other and can be cut again ----------
function smash(o) {
  o.broken = true; o.g.visible = false; o.spill.visible = true; fx(o.clay ? 'clay' : 'glass'); S.shake = Math.max(S.shake, .4); const c = V(o.x, o.h * .4, o.z);
  splash(c, o.juice, 26, 1.1); splash(c, o.chip || '#f4fbff', 14, 1.3); pop('Crash!', c, 'r');
  for (const P of o.shards ??= o.bits()) { const [x, y, z, yaw] = P.spot || [0, 0, 0, 0], w = makePiece(P, o.s, V(x, y, z).multiplyScalar(o.s).add(V(o.x, 0, o.z)), new THREE.Quaternion().setFromAxisAngle(UP, yaw)), a = rnd(0, 6.28);
    w.tq.setFromAxisAngle(V(Math.cos(a), 0, Math.sin(a)), rnd(...P.lie || o.lie)).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, yaw + rnd(-.6, .6))); settle(w);
    w.v.subVectors(w.g.position, c).setY(0).normalize().multiplyScalar(rnd(2, 5)); w.vy = rnd(2, 5); w.far = 1; props.push(w); if (w.r < .5) w.g.traverse(m => m.castShadow = false); }   // splinters need no shadow
}
function mend() { if (!solids.some(o => o.broken)) return; for (const o of solids) if (o.broken) o.broken = o.spill.visible = false; stand(); dress(); }
function stand() { for (const o of solids) if (o.g) o.g.visible = !o.out && !o.broken && !(S.finale && o.jar); }   // the jars would stand in front of the titas

// ---------- juice, scars ----------
const JN = 260, juice = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), std({ roughness: .15 }), JN), jp = Array.from({ length: JN }, () => ({ t: 0, p: V(), v: V(), s: 0 }));
juice.frustumCulled = false; scene.add(juice); let ji = 0;
const col = new THREE.Color(); for (let i = 0; i < JN; i++) { juice.setColorAt(i, col); juice.setMatrixAt(i, M4.makeScale(0, 0, 0)); }
function splash(p, color, n, pow = 1) { col.set(color); for (let i = 0; i < n; i++) { const j = jp[ji], a = rnd(0, 6.28), f = rnd(1, 5) * pow; j.p.copy(p); j.p.y += .3; j.v.set(Math.cos(a) * f, rnd(2, 7) * pow, Math.sin(a) * f); j.s = rnd(.03, .1); j.t = rnd(.6, 1.3); juice.setColorAt(ji, col); ji = (ji + 1) % JN; } juice.instanceColor.needsUpdate = juice.visible = true; }
const SN = 140, scars = new THREE.InstancedMesh(new THREE.PlaneGeometry(.045, 2.5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2e1204', transparent: true, opacity: .62, depthWrite: false }), SN); let si = 0;
scars.frustumCulled = false; scene.add(scars); for (let i = 0; i < SN; i++) scars.setMatrixAt(i, M4.makeScale(0, 0, 0));
function scar(k, yaw) { M4.makeRotationY(yaw).setPosition(k.x, .006 + si * .00004, k.z); scars.setMatrixAt(si, M4); si = (si + 1) % SN; scars.instanceMatrix.needsUpdate = true; }

// ---------- the player's arm ----------
const knife = new THREE.Group(), skin = paint(`return mix(vec3(.27,.105,.045),vec3(.35,.15,.07),ns(p*3.));`, .62); scene.add(knife);
{ const sh = new THREE.Shape(); sh.moveTo(-1.25, .3); sh.quadraticCurveTo(-.95, .02, -.5, 0); sh.lineTo(1.2, 0); sh.lineTo(1.25, .62); sh.lineTo(-.7, .62); sh.quadraticCurveTo(-1.1, .55, -1.25, .3);
  const blade = add(new THREE.ExtrudeGeometry(sh, { depth: .03, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 1 }), std({ color: '#dfe6ea', metalness: .9, roughness: .22 }), 0, 0, 0, knife);
  blade.geometry.translate(0, 0, -.015); blade.geometry.rotateY(-Math.PI / 2);   // tip points away from the player
  const h = std({ color: '#4a1d0a', roughness: .4 }), brass = std({ color: '#e0b040', metalness: .8, roughness: .3 });
  add(new THREE.CapsuleGeometry(.17, 1.25, 6, 14).rotateX(Math.PI / 2), h, 0, .42, 1.95, knife); add(new THREE.CylinderGeometry(.2, .2, .1, 16).rotateX(Math.PI / 2), brass, 0, .42, 1.3, knife);
  const hand = new THREE.Group(); hand.position.set(0, .42, 2); knife.add(hand);
  add(new THREE.SphereGeometry(.42, 20, 16).scale(.95, .8, 1.15), skin, .14, .16, .12, hand);
  const wrap = (pts, r) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))); add(new THREE.TubeGeometry(cv, 24, r, 10), skin, 0, 0, 0, hand); for (const p of [cv.getPoint(0), cv.getPoint(1)]) add(new THREE.SphereGeometry(r, 12, 10), skin, p.x, p.y, p.z, hand); };   // fingers go under the handle and up its far side
  for (let i = 0; i < 4; i++) { const z = -.33 + i * .235, r = [.118, .124, .12, .105][i]; wrap([[.24, -.08, z], [.02, -.29, z], [-.26, -.15, z], [-.27, .1, z + .01]], r); }
  wrap([[.3, .2, -.02], [.16, .33, -.22], [-.06, .3, -.42], [-.19, .22, -.56]], .118);
  const arm = add(new THREE.CapsuleGeometry(.34, 8, 8, 18).translate(0, 4.2, 0), skin, .16, .16, .3, hand); arm.quaternion.setFromUnitVectors(UP, V(.32, .42, .85).normalize());
  const band = add(new THREE.TorusGeometry(.38, .06, 8, 28).rotateX(Math.PI / 2).translate(0, .72, 0), std({ color: '#ffc61a', roughness: .6 }), .16, .16, .3, hand); band.quaternion.copy(arm.quaternion);
  const band2 = add(new THREE.TorusGeometry(.38, .06, 8, 28).rotateX(Math.PI / 2).translate(0, .85, 0), std({ color: '#d8201a', roughness: .6 }), .16, .16, .3, hand); band2.quaternion.copy(arm.quaternion); bake(knife);
}
const HALF = 1.25; let lift = 1.7;
// the slipper
const slip = new THREE.Group(); { const sole = k => { const h = new THREE.Shape(); h.moveTo(0, 1.5 * k); h.bezierCurveTo(.75 * k, 1.5 * k, .82 * k, .6, .56 * k, -.1); h.bezierCurveTo(.42 * k, -.6, .62 * k, -1.5 * k, 0, -1.5 * k); h.bezierCurveTo(-.62 * k, -1.5 * k, -.42 * k, -.6, -.56 * k, -.1); h.bezierCurveTo(-.82 * k, .6, -.75 * k, 1.5 * k, 0, 1.5 * k); return h; };
  const blue = std({ color: '#1f5fd0', roughness: .55 }), white = std({ color: '#f6f3e8', roughness: .85 }), ex = { depth: .13, bevelEnabled: false, curveSegments: 24 };
  add(new THREE.ExtrudeGeometry(sole(1), ex), blue, 0, 0, 0, slip); add(new THREE.ExtrudeGeometry(sole(.95), ex), white, 0, 0, .1, slip);
  for (const q of [-1, 1]) add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, .85, .2), V(q * .42, .55, .75), V(q * .56, -.25, .15)), 20, .085, 10), blue, 0, 0, 0, slip); add(new THREE.SphereGeometry(.13, 14, 10), blue, 0, .85, .24, slip);
  bake(slip); slip.visible = false; scene.add(slip); }

// ---------- state ----------
const ARENA = { x: 4.6, z: 2.6 };
const S = { mode: 'title', lv: 0, cast: [], i: 0, pat: 100, pts: 0, t: 0, targets: [], swing: null, cd: 0, slow: 0, shake: 0, chops: 0, hits: 0, cuts: 0, total: 0, bonus: 0, yaw: 0, timers: [], paused: false, camT: V(0, 0, -.3), zoom: 0 };
const aim = V(1.5, 0, .5); const save = { open: 0, best: [], at: null, mute: false, vol: {} }, store = () => { try { localStorage.rekado = JSON.stringify(save); } catch {} }; try { save.best[4] = +localStorage.rekadoBest || 0; Object.assign(save, JSON.parse(localStorage.rekado || '{}')); } catch {}   // rekadoBest: the record from when Sinigang was the only dish
const after = (s, f) => S.timers.push({ s, f });

function spawn(def, fake, from) {
  const p = makePiece(def.build(), def.s, V(), new THREE.Quaternion());
  const t = { def, p, fake, pos: from ? from.clone() : V(rnd(-1.5, 1.5), 0, rnd(-1, .6)), v: V(), y: from ? 0 : 7, vy: 0, yaw: 0, tyaw: 0, sta: 1, hp: def.hp || 1, react: -1, flee: V(), sq: 1, sv: 0, roll: 0, dodges: 0, taunt: 0, next: rnd(1.5, 2.5), hop: 0, air: 0 };
  p.g.rotation.order = 'YXZ'; S.targets.push(t); return t;
}
const real = () => S.targets.find(t => !t.fake);
// how far the body reaches from its centre along direction (nx,nz)
function reach(t, nx, nz) { const c = Math.cos(t.yaw), s = Math.sin(t.yaw); return Math.hypot(t.def.a * (nx * c - nz * s), t.def.b * (nx * s + nz * c)) * t.def.s; }

// ---------- opening ----------
const story = makeStory({ scene, cam, add, std, lathe, canvasTex, skin, slip, speak, hush, level, fx, splash, calm, wall: back, done: endStory,
  cue: n => { if (n === 'knock') fx('knock'); if (n === 'midnight') { snd.story = false; fx('horn'); const [, st] = tally5(); $('hny').innerHTML = `<div class="sign d">Happy New Year!</div><div class="t">★ ${st} of ${DISHES.length * 3} stars</div>`; $('hny').classList.remove('hide'); } if (n === 'plates') $('hny').classList.add('hide'); },
  chunks: function* (lv, bowl) { const out = [], ids = DISHES[lv].cast.filter(id => id !== 'BANGUS'); let fish;   // chop each ingredient for real, then heap the pieces in the bowl
    for (const id of ids) { const c = CAST.find(q => q.id === id), L = [makePiece(c.build(), c.s * .5, V(), new THREE.Quaternion())]; for (let i = 0; i < 5; i++) { const a = i * 1.1; cutInto(L, L[0].g.position.clone().add(V(rnd(-.12, .12), 0, rnd(-.12, .12))), V(Math.sin(a), 0, Math.cos(a)), 8); } out.push(...L); yield; }
    out.sort((a, b) => b.r - a.r + rnd(-.1, .1));
    if (lv === 4) out.push(fish = makePiece(CAST.find(q => q.id === 'BANGUS').build(), .52, V(), new THREE.Quaternion()));   // the fish goes last, whole, on top of a low bed of vegetables
    const turns = o => Array.from({ length: o === fish ? 1 : 4 }, () => { const q = new THREE.Quaternion().setFromEuler(o === fish ? new THREE.Euler(.35, .15, 0) : new THREE.Euler(rnd(-1.2, 1.2), rnd(0, 6), rnd(-1.2, 1.2))), L = o.parts.flatMap(p => [p.skin.p, p.flesh.p]), P = new Float32Array(L.reduce((n, l) => n + l.length, 0)), e = new THREE.Matrix4().compose(V(), q, V(o.s, o.s, o.s)).elements; let n = 0;
      for (const l of L) for (let i = 0; i < l.length; i += 3) { const x = l[i] - o.c.x, y = l[i + 1] - o.c.y, z = l[i + 2] - o.c.z; for (let k = 0; k < 3; k++) P[n++] = e[k] * x + e[k + 4] * y + e[k + 8] * z; } return { q, P }; });
    const kept = heap(out, turns, r => r < .6 ? .06 : r < 1.12 ? .06 + (r - .6) * .69 : .42 + (r - 1.12) * 1.1, 1.22, o => o === fish ? 2 : fish ? .7 : 1.1);
    yield; const pile = new THREE.Group(); for (const o of out) if (kept.includes(o)) { o.g.position.set(...o.at); o.g.quaternion.copy(o.turn.q); pile.add(o.g); } else drop(o);
    const tint = [, '#a8622e', '#dcbf80', '#f6d9a4', '#f4e4c4'][lv], pan = new Map(), cook = m => { if (!pan.has(m)) { const k = m.clone(); k.onBeforeCompile = m.onBeforeCompile; k.customProgramCacheKey = m.customProgramCacheKey; k.color.multiply(new THREE.Color(tint)); k.roughness = .22; pan.set(m, k); } return pan.get(m); };   // same pieces, simmered in the sauce
    pile.traverse(m => { if (m.isMesh) m.material = [m.material].flat().map(cook); }); bowl.add(bake(pile)); },
  food: tray => [[0, -1.2, .75, 0], [1, -.05, 1.15, 0], [2, 1.2, .8, 0], [3, 1.35, -.45, .5], [4, -1.35, -.35, 1.1], [5, 0, -.5, .12]].map(([i, x, z, yaw]) => {
    const o = makePiece(CAST[i].build(), CAST[i].s * .66, V(), new THREE.Quaternion().setFromAxisAngle(UP, yaw)); o.g.position.set(x, .14 + o.rest, z); tray.add(o.g); return () => drop(o); }) });
const lids = shut => document.body.classList.toggle('shut', shut);
function startStory() {
  if (S.mode !== 'title') return; initSound(); snd.story = .1; hush(); S.mode = 'blink'; $('title').classList.add('hide'); lids(true);
  after(.3, () => { S.targets.forEach(t => drop(t.p)); S.targets = []; potG.visible = false; back.position.z = -3; S.slipT = undefined; S.mode = 'story'; $('story').classList.remove('hide'); story.start(); lids(false); });
}
const peek = location.hostname === 'localhost' && new URLSearchParams(location.search).get('ending');   // localhost/?ending=15 or ?ending=11 plays that ending without cooking
// Nanay's badge and the logo beside a result. Her face says how it went: 0 delighted, 1 pleased, 2 not impressed, 3 slipper in hand
const brand = m => `<div class="brand" style="--m:${m}"><i role="img" aria-label="Nanay is ${['delighted', 'pleased', 'not impressed', 'holding her tsinelas'][m]}"></i><img src="logo.webp" width="1200" height="666" alt="REKADODGE"></div>`;
const tally5 = () => { if (peek) return [DISHES.length, peek === '15' ? 15 : 11]; const done = DISHES.map((d, i) => i <= save.open && save.best[i] ? starsOf(i, save.best[i]) : 0); return [done.filter(Boolean).length, done.reduce((a, b) => a + b, 0)]; };
const night = on => { sun.intensity = on ? 1.7 : 2.7; hemi.intensity = on ? .85 : 1.1; hemi.color.set(on ? '#ffd9a8' : '#ffeccc'); };
// The Media Noche ending.
function startEnding() {
  if (S.mode !== 'title' && S.mode !== 'end') return; initSound(); snd.story = .05; hush(); S.mode = 'blink'; S.timers = []; S.finale = true; $('title').classList.add('hide'); $('end').classList.add('hide'); lids(true);
  after(.3, () => { clearBoard(); slip.visible = false; potG.visible = false; props.forEach(o => o.g.visible = false); back.position.z = -3; big.visible = false; stand(); S.slipT = undefined; night(true); S.mode = 'story'; $('story').classList.remove('hide'); story.startEnding(tally5()[1] === DISHES.length * 3); lids(false); });
}
function finale() {
  const [, st] = tally5(), pts = save.best.reduce((a, b) => a + (b || 0), 0), all = st === DISHES.length * 3;
  potG.visible = false; $('end').innerHTML = brand(0) + `<div class="card"><h2>The end</h2><p>${all ? 'Every tita on the street has now heard how well you cook.' : 'Nobody will ever call your cooking salty again. Not in this house.'}</p><div class="big">★ ${st}<small> / ${DISHES.length * 3}</small></div><p>${all ? 'A perfect Media Noche!' : 'Get all 15 stars to see the other ending.'}</p>
  <table><tr><td>Dishes served</td><td>${tally5()[0]} / ${DISHES.length}</td></tr><tr><td>Total score</td><td>${pts.toLocaleString()}</td></tr><tr><td>Music</td><td>Bahay Kubo, folk song</td></tr><tr><td>Titas' entrance</td><td>Panis Ka Na, by YOUNGSTA</td></tr><tr><td>Made for</td><td>App Builders PH Game Jam 2026</td></tr></table>
  <div class="row"><button id="home">Main menu</button><button id="replay" class="alt">Watch again</button>${SHARE}</div></div>`;
  $('end').classList.remove('hide'); $('home').onclick = home; $('replay').onclick = () => startEnding(); sharing({ m: 0, h: 'Media Noche served', big: `${st} / ${DISHES.length * 3}`, sub: all ? 'stars. A perfect Media Noche!' : 'stars for my Media Noche', dare: 'Can you cook all five?' }); $('home').focus({ preventScroll: true });
}
function endStory() {
  if (S.mode !== 'story') return;
  if (S.finale) { S.mode = 'blink'; hush(); $('story').classList.add('hide'); $('hny').classList.add('hide'); lids(true);
    return after(.3, () => { story.stop(); snd.story = S.finale = false; stand(); hush(); night(false); potG.visible = big.visible = true; props.forEach(o => o.g.visible = true); back.position.z = 0; slip.scale.setScalar(1); S.mode = 'end'; for (let i = 0; i < 60; i++) camera(.1); finale(); lids(false); }); }
  S.mode = 'blink'; hush(); $('story').classList.add('hide'); lids(true);
  after(.3, () => { story.stop(); snd.story = false; potG.visible = true; back.position.z = 0; slip.scale.setScalar(1); startGame(); S.camT.set(0, 0, 0); for (let i = 0; i < 60; i++) camera(.1); lids(false); });
}

function clearBoard() { mend(); potG.visible = true; [...pieces, ...S.targets.map(t => t.p), ...flying].forEach(drop); pieces.length = flying.length = 0; for (const g of [...stew.children]) drop({ g }); S.targets = [];
  for (let i = 0; i < SN; i++) scars.setMatrixAt(i, M4.makeScale(0, 0, 0)); scars.instanceMatrix.needsUpdate = true; document.body.classList.remove('cry'); }
function startGame(lv = 0, at) {   // at: where a saved dish was left
  S.lv = lv; S.cast = DISHES[lv].cast.map(id => CAST.find(c => c.id === id)); initSound(); clearBoard();
  Object.assign(S, { mode: 'intro', i: 0, pat: 100, pts: 0, targets: [], timers: [], chops: 0, hits: 0, cuts: 0, total: 0, swing: null, slow: 0, log: [] });
  if (at) { Object.assign(S, at); refill(); } dress(); S.cried = false;
  slip.visible = false; $('nsay').classList.remove('on'); $('title').classList.add('hide'); $('end').classList.add('hide'); $('hud').classList.remove('hide'); $('list').classList.remove('hide'); $('pts').textContent = 0; list();
  const d = DISHES[lv]; $('banner').innerHTML = `<div class="k">Level ${lv + 1} of ${DISHES.length}</div><div class="sign n d">${d.id}</div><div class="t">${d.en}</div>`; $('banner').classList.remove('hide'); $('tag').classList.add('hide'); after(Math.max(2.6, nanay('d' + lv) + .3), intro);
}
const HEART = '<svg viewBox="0 0 32 30"><path class="o" d="M16 27C5 19 3 14 3 10a6.6 6.6 0 0 1 13-2.200a6.600 6.600 0 0 1 13 2.200c0 4-2 9-13 17z"/><path class="f" d="M16 27C5 19 3 14 3 10a6.6 6.6 0 0 1 13-2.200a6.600 6.600 0 0 1 13 2.200c0 4-2 9-13 17z"/><path class="s" d="M7 11c0-2 1.200-3.400 3-3.600"/></svg>';
let lives = '';
function hearts(max, n) { if (lives === max + '/' + n) return; lives = max + '/' + n; const h = $('hearts'); h.innerHTML = Array.from({ length: max }, (_, i) => HEART.replace('<svg', `<svg class="${i < n ? '' : i === n ? 'gone new' : 'gone'}"`)).join(''); h.setAttribute('aria-label', max ? `${n} of ${max} lives left` : ''); }   // boss lives
const FEEL = ['happy', 'calm', 'annoyed', 'angry', 'furious'], CALM = [80, 58, 36, 18];   // her mood drops a step at each of these
let felt = 0;
function feel() { let m = CALM.filter(v => S.pat < v).length; if (m < felt && S.pat < CALM[m] + 3) m = felt; if (m === felt) return;   // +3 so she does not flicker at an edge
  felt = m; const f = $('face'); $('nanay').dataset.m = m; f.setAttribute('aria-label', 'Nanay is ' + FEEL[m]); f.firstChild.style.backgroundPosition = `${m * 25}% 0, 0 0`; f.classList.remove('jolt'); void f.offsetWidth; f.classList.add('jolt'); }
function list() { $('list').innerHTML = S.cast.map((c, i) => `<span class="${i < S.i ? 'ok' : i === S.i ? 'on' : ''}" role="img" title="${c.id}" aria-label="${c.id}${i < S.i ? ', done' : i === S.i ? ', now' : ''}"><i style="background-position:${CAST.indexOf(c) / (CAST.length - 1) * 100}% 0"></i></span>`).join(''); }
function dress() { // choppable clutter at the edges of the board
  props.forEach(drop); props.length = 0; const X = Math.min(ARENA.x + .4, 5), put = (n, s, x, z, yaw) => props.push(makePiece(PROPS[n](), s, V(x, 1, z), new THREE.Quaternion().setFromAxisAngle(UP, yaw)));
  put('calamansi', .36, X, -1.5, 0); put('calamansi', .33, X - .7, -2.1, 1); put('calamansi', .34, X + .1, -2.3, 2);
  put('scallion', .8, -X + .3, 1.9, .5); put('scallion', .8, -X + .7, 2.3, .3); put('siling', .42, X - .5, 2.1, -.6); put('siling', .4, X - .1, 1.6, -1.1);
}
const cooked = () => { bake(stew); for (const g of [...stew.children]) if (!g.isMesh) g.removeFromParent(); };   // what has landed in the pot never moves by itself again
function intro() {
  cooked(); const d = S.cast[S.i]; S.mode = 'intro'; S.zoom = 0; S.yaw = 0; snd.hot = false;
  save.at = Object.fromEntries(['lv', 'i', 'pat', 'pts', 'chops', 'hits', 'cuts', 'total', 'log'].map(k => [k, S[k]])); store();
  list();
  $('banner').innerHTML = `<div class="k">Ingredient ${S.i + 1} of ${S.cast.length}</div><div class="sign n">${d.id}</div><div class="t">${d.tip}</div>`; $('banner').classList.remove('hide');
  S.targets = []; const t = spawn(d);
  after(Math.max(1.7, nanay(d.id) + .1), () => { $('banner').classList.add('hide'); $('tag').classList.remove('hide'); S.mode = 'play'; S.t = 0; S.c0 = S.chops; say(t, d.say[0]); });
}
let sayT = 0, room = [150, 0, 0];   // the bubble stays below her patience, and left of the round buttons where it is as high as they are
function say(t, txt) {
  if (t.fake) return; const b = $('say'), r = $('btns').getBoundingClientRect(); b.textContent = txt; b.classList.add('on'); sayT = 1.7; fx('taunt');
  const h = b.offsetHeight + 16; room = [$('nanay').getBoundingClientRect().bottom + h, r.bottom + h, r.left - 6 - b.offsetWidth / 2];
}
let cloud = [0, 0];   // right and bottom edge of the cloud with her words: the CHOP! sign and an ingredient's bubble stay out of it
function nanay(k) { const n = $('nsay'), len = speak(k), b = $('nanay').getBoundingClientRect(); n.textContent = VOICE[k].t; n.classList.remove('on'); cloud = [b.left + n.offsetLeft + n.offsetWidth, b.top + n.offsetTop + n.offsetHeight]; n.classList.add('on'); after(Math.max(2.2, len + .5), () => n.textContent === VOICE[k].t && n.classList.remove('on')); return len; }
const proj = V();
function pop(txt, p, cls = '') { if ($('pops').childElementCount > 9) $('pops').firstChild.remove(); proj.copy(p); proj.y += .8; proj.project(cam); const e = document.createElement('div'); e.className = 'pop ' + cls; e.textContent = txt;
  e.style.left = clamp((proj.x + 1) * 50, 12, 88) + '%'; e.style.top = clamp((1 - proj.y) * 50, 16, 88) + '%'; e.onanimationend = () => e.remove(); $('pops').append(e); }

// ---------- chopping ----------
function chop() {
  if (S.mode === 'story' && !S.paused) return story.next();
  if (S.paused || S.cd > 0 || (S.mode !== 'play' && S.mode !== 'bonus')) return;
  S.swing = { t: 0, k: aim.clone(), hit: false }; S.cd = .27; S.chops++; fx('swing');
  if (S.mode === 'play') S.targets.forEach(t => threaten(t, S.swing.k));
}
const bladeDir = () => V(-Math.sin(S.yaw), 0, -Math.cos(S.yaw));
function threaten(t, k) {
  const d = bladeDir(), n = V(d.z, 0, -d.x), rel = V().subVectors(t.pos, k), side = rel.dot(n), along = rel.dot(d);
  if (Math.abs(side) > reach(t, n.x, n.z) + .9 || Math.abs(along) > HALF + reach(t, d.x, d.z) + .4 || t.react > 0) return;
  const tired = 1 - t.sta;
  t.react = lerp(.02, .15, tired * tired) + (t.taunt > 0 ? .05 : 0);
  let sg = Math.abs(side) < .08 ? pick([-1, 1]) : Math.sign(side);
  const spd = lerp(5, t.def.spd, Math.sqrt(t.sta)), wall = Math.abs(t.pos.x + n.x * sg * 1.6) > ARENA.x || Math.abs(t.pos.z + n.z * sg * 1.6) > ARENA.z;
  t.leap = wall && t.sta > .3; if (t.leap) sg = -sg;                      // cornered: jump over the blade
  t.flee.copy(n).multiplyScalar(sg * spd).addScaledVector(d, rnd(-3, 3));
  t.align = Math.atan2(-d.z, d.x);                                        // long bodies turn parallel to the blade
  t.sta = Math.max(0, t.sta - (t.leap ? 1.4 : 1) / t.def.dodges);
}
function impact() {
  const k = S.swing.k, d = bladeDir(), n = V(d.z, 0, -d.x);
  if (S.mode === 'bonus') { bonusCut(k, d); cutProps(k, d); scar(k, S.yaw); S.yaw = pick([0, .75, -.75, .4, -.4, 1.1].filter(y => Math.abs(y - S.yaw) > .3)); return; }
  if (S.mode !== 'play') return;
  let struck = null;
  for (const t of S.targets) { const rel = V().subVectors(t.pos, k); if (t.air > 0 || t.y > 1.1) continue;
    if (Math.abs(rel.dot(n)) < Math.max(.42, reach(t, n.x, n.z) * .82) && Math.abs(rel.dot(d)) < HALF + reach(t, d.x, d.z) * .6) { struck = t; if (!t.fake) break; } }
  scar(k, S.yaw); cutProps(k, d);
  if (!struck && S.swing.smash) return;
  if (!struck) { fx('miss'); S.shake = Math.max(S.shake, .12); S.pat -= T.missCost; splash(V(k.x, 0, k.z), '#c98040', 5, .6); if (Math.random() < .3) pop(pick(['Missed!', 'So close!', 'Nope!', 'Oops!']), k, 's'); return; }
  if (struck.fake) { fx('poof'); splash(struck.pos, '#fff6d8', 26, .8); pop('Fake!', struck.pos, 'r'); S.pat -= 3; removeTarget(struck); return; }
  S.hits++; S.shake = .5; S.slow = .07; fx('hit'); splash(struck.pos, struck.def.juice, 40, 1.2);
  if (--struck.hp > 0) { pop('Hit!', struck.pos, 'r'); struck.sta = 1; struck.v.copy(n).multiplyScalar(pick([-1, 1]) * 16); struck.vy = 7; struck.y = .1; struck.air = .5; S.pat = Math.min(100, S.pat + 14); say(struck, struck.hp > 1 ? 'Daplis lang \'yan!' : 'Isa na lang ba?'); return; }
  finish(struck, k, d);
}
function removeTarget(t) { drop(t.p); S.targets.splice(S.targets.indexOf(t), 1); }
function finish(t, k, d) {
  S.targets.filter(q => q.fake).forEach(q => { splash(q.pos, '#fff6d8', 20); removeTarget(q); });
  document.body.classList.remove('cry'); const p = t.p; pose(t, 1);
  const kk = k.clone(), n = V(d.z, 0, -d.x), off = V().subVectors(p.g.position, k).dot(n); kk.addScaledVector(n, off * .35);  // nudge towards a clean first cut
  p.r *= 1.6; const r = cutPiece(p, kk, d, 3); pieces.push(...(r || [p])); S.targets = [];
  const quick = Math.max(100, Math.round(1500 - S.t * 28)); S.pts += quick; S.log[S.i] = { id: t.def.id, t: S.t };
  pop(S.t < 8 ? 'Perfect!' : 'Gotcha!', p.g.position); after(.25, () => pop('+' + quick, p.g.position, 's'));
  if (cloud[0] > W / 2 - 190) $('nsay').classList.remove('on'); $('tag').classList.add('hide'); $('bonus').classList.remove('hide'); S.mode = 'bonus'; S.bonus = T.bonus; S.rc = 0; S.swing && (S.swing.hit = true); S.zoom = 1; snd.hot = true; tally();
}
function tally() { $('bcnt').textContent = `${S.rc} cuts · ${pieces.length} pieces`; }
function cutInto(L, k, d, cap) { let n = 0; for (const o of [...L]) { if (L.length >= cap) break; const r = cutPiece(o, k, d, HALF); if (r) { L.splice(L.indexOf(o), 1, ...r); n++; } } return n; }
function bonusCut(k, d) {
  const n = cutInto(pieces, k, d, T.maxPieces);
  if (!n) { fx('miss'); S.shake = .1; return; }
  S.rc += n; S.cuts += n; S.pts += n * 60; fx('cut'); S.shake = .2; splash(k, S.cast[S.i].juice, 6 + n * 3, .9); if (n > 2) pop(n > 5 ? 'Wow!' : 'x' + n, k); tally();
}
const cutProps = (k, d) => cutInto(props, k, d, 60);
function endBonus() {
  S.mode = 'toss'; S.total += pieces.length; S.pts += pieces.length * 20; $('bonus').classList.add('hide'); S.pat = Math.min(100, S.pat + T.reward); snd.hot = false; S.zoom = 0;
  [...pieces].sort((a, b) => b.r - a.r).forEach((o, i) => { o.f = -i * .03; o.from = null; o.keep = i < 14;   // the 14 biggest stay in view, the rest sink
    const a = i * 2.4 + S.i, q = 1.02 * Math.sqrt((i % 14 + .5) / 14); o.slot = V(Math.cos(a) * q, 1.03 + S.i * .035 + rnd(0, .05), Math.sin(a) * q); o.fit = Math.min(.6, .34 / o.r); flying.push(o); }); pieces.length = 0;
  after(1.7, () => { S.i++; S.i < S.cast.length ? intro() : win(); });
}

// ---------- endings ----------
const RANKS = [[2300, 3, 'Nanay Approved', 'The titas say you are ready to get married.'], [1950, 2, 'Fiesta Cook', 'The whole barangay will be calling you.'], [1450, 1, 'Carinderia Ready', 'Not bad. There is still some soup left.'], [0, 1, 'Dishwasher Duty', 'The food is cooked, but you are washing the plates.']];   // points per ingredient, stars
const starsOf = (lv, pts) => RANKS.find(r => pts >= r[0] * DISHES[lv].cast.length)[1];
const star = i => peek ? (peek === '15' || !i ? 3 : 2) : i <= save.open && save.best[i] ? starsOf(i, save.best[i]) : 0;
const chips = () => `<div class="dishes">${DISHES.map((d, i) => `<button data-lv="${i}" ${i > save.open ? 'disabled title="Locked"' : ''} aria-label="${d.id}, ${i > save.open ? 'locked' : star(i) + ' of 3 stars'}" class="${i === S.lv ? 'cur' : ''}"><small>${'★'.repeat(star(i)) + '☆'.repeat(3 - star(i))}</small>${d.id}</button>`).join('')}</div>`;
const wire = el => el.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => startGame(+b.dataset.lv));
function panel(h, sub, won) {
  const rec = won && S.pts > (save.best[S.lv] || 0), next = won && DISHES[S.lv + 1], fin = won && !next; if (rec) save.best[S.lv] = S.pts;
  if (next) save.open = Math.max(save.open, S.lv + 1); save.at = null; store();
  potG.visible = false; $('end').innerHTML = brand(won ? 3 - starsOf(S.lv, S.pts) : 3) + `<div class="card"><h2>${h}</h2><p>${sub}</p><div class="big">${S.pts.toLocaleString()}</div><p>${rec ? 'New record!' : 'Your best: ' + (save.best[S.lv] || 0).toLocaleString()}</p>
  <table><tr><td>Dish</td><td>${DISHES[S.lv].id}</td></tr><tr><td>Ingredients chopped</td><td>${S.i} / ${S.cast.length}</td></tr><tr><td>Total cuts</td><td>${S.cuts}</td></tr><tr><td>Pieces in the pot</td><td>${S.total}</td></tr></table>
  <div class="row"><button id="again">${next ? 'Next: ' + next.id : fin ? 'Serve Media Noche' : won ? 'Cook again' : 'Try again'}</button><button id="home" class="alt">Main menu</button>${SHARE}</div></div>`;
  $('end').classList.remove('hide'); $('home').onclick = home; $('again').onclick = () => fin ? startEnding() : startGame(next ? S.lv + 1 : S.lv); const prep = () => story.cook() || after(.05, prep); if (fin) after(1.6, prep);   // sets the festive table, bit by bit, while the result is on screen
  sharing({ m: won ? 3 - starsOf(S.lv, S.pts) : 3, h, big: S.pts.toLocaleString(), sub: `points cooking ${DISHES[S.lv].id}`, n: won ? starsOf(S.lv, S.pts) : 0, dare: won ? 'Can you beat that?' : 'Can you do better?' }); $('again').focus({ preventScroll: true });
}
// the dish that was left half done, if the save still makes sense
const left = () => { const a = save.at; return a && a.lv <= save.open && DISHES[a.lv]?.cast[a.i] ? a : null; };
function refill() { for (let j = 0; j < S.i; j++) { const L = [makePiece(S.cast[j].build(), S.cast[j].s, V(0, 0, 0), new THREE.Quaternion())]; for (const a of [0, 1.57, .8]) cutInto(L, V(rnd(-.1, .1), 0, 0), V(Math.sin(a), 0, Math.cos(a)), 8);   // put back what was already in the pot
  L.forEach((o, i) => { const a = i * 2.4 + j, q = 1.02 * Math.sqrt((i + .5) / L.length); o.g.position.set(Math.cos(a) * q, 1.03 + j * .035, Math.sin(a) * q); o.g.quaternion.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), 1).normalize(); o.g.scale.setScalar(Math.min(.6, .34 / o.r)); stew.add(o.g); }); } }
function home() { // back to the title, with what has been cooked so far
  if (S.paused) pause(false);
  if (S.mode === 'story') { story.stop(); if (S.finale) night(false); snd.story = S.finale = false; stand(); potG.visible = big.visible = true; props.forEach(o => o.g.visible = true); back.position.z = 0; slip.scale.setScalar(1); $('story').classList.add('hide'); $('hny').classList.add('hide'); }
  for (const k of ['banner', 'hud', 'list', 'tag', 'bonus']) $(k).classList.add('hide'); for (const k of ['say', 'nsay']) $(k).classList.remove('on'); Object.assign(S, { swing: null, zoom: 0, yaw: 0, slow: 0 }); snd.hot = false;
  clearBoard(); S.timers = []; S.mode = 'title'; hush(); slip.visible = false; $('end').classList.add('hide'); $('title').classList.remove('hide'); decor(); progress(); $('go').focus({ preventScroll: true });
}
function progress() {
  const a = left(); $('go').disabled = false; $('go').textContent = a ? `Continue ${DISHES[a.lv].id} (${a.i + 1} of ${DISHES[a.lv].cast.length})` : 'Start cooking'; if (peek) $('go').textContent = `Watch the ${peek === '15' ? '15-star' : 'other'} ending`;
  const [n, st] = tally5(), seen = save.open === DISHES.length - 1 && save.best[save.open];
  $('menu').classList.toggle('new', !save.open && !n);   // nothing cooked yet: a phone shows how to play instead of the page
  $('menu').innerHTML = `<div class="paper"><p>${n} of ${DISHES.length} dishes cooked</p>${chips()}<p class="tot">${st} of ${DISHES.length * 3} stars</p>${seen ? '<button id="again2">Watch the ending</button>' : ''}</div>`; wire($('menu')); if (seen) $('again2').onclick = () => startEnding(); $('menu').querySelector('[data-lv]').onclick = startStory;
}
function win() { S.mode = 'end'; hideHud(); fx('win'); after(.7, () => speak('win')); const r = RANKS.find(r => S.pts >= r[0] * S.cast.length), last = S.lv === DISHES.length - 1; panel(r[2], last ? 'Every dish is done, and it is almost midnight.' : r[3], true); }
function lose() {
  S.mode = 'dead'; hideHud(); document.body.classList.remove('cry'); snd.hot = false;
  slip.visible = true; S.slipT = 0;
  after(.75, () => { fx('slap'); S.shake = 1.2; $('flash').animate([{ opacity: .95 }, { opacity: 0 }], 700); after(.5, () => { fx('sad'); speak('lose'); }); after(.9, () => { S.mode = 'end'; panel('Hit by the tsinelas!', 'Nanay ran out of patience and ordered lechon manok instead.') }); });
}
function hideHud() { for (const i of ['hud', 'list', 'tag', 'bonus']) $(i).classList.add('hide'); }

// ---------- target brain ----------
function pose(t, snap) {
  const g = t.p.g; g.scale.set(1, 1, 1); g.rotation.set(0, t.yaw, snap ? 0 : -t.roll);
  g.position.set(t.pos.x, t.p.rest + (snap ? 0 : t.y), t.pos.z);
  if (!snap) { const q = clamp(t.sq, .5, 1.5); g.scale.set(1 / Math.sqrt(q), q, 1 / Math.sqrt(q)); g.position.y = t.p.rest * q + t.y; }
}
function brain(t, dt) {
  const d = t.def, long = d.a > 1.3;
  if (t.react > 0 && (t.react -= dt) <= 0) {                              // the escape
    t.v.copy(t.flee); t.dodges++; t.sv = 7; fx('dodge'); t.taunt = 0;
    if (t.leap) { t.vy = 10; t.y = .05; t.air = .34; } else if (t.y <= 0) { t.vy = 3.4; t.y = .01; }
    if (t.sta > T.evade) t.air = Math.max(t.air, T.swing);               // fresh legs: this one is a clean escape
    if (long) { const m = Math.PI, a = t.align; t.tyaw = a + Math.round((t.yaw - a) / m) * m; t.snap = .3; }
    if (d.cry && t.dodges % 3 === 2) { document.body.classList.add('cry'); fx('tears'); if (!S.cried) { S.cried = true; speak('cry'); } after(1.6, () => document.body.classList.remove('cry')); }
    if (d.dash) { splash(t.pos, '#ff8a1a', 8, .6); t.dash = .16; }
    if (d.clones && !t.fake && S.targets.length < 3 && t.dodges % 4 === 2) { splash(t.pos, '#fff6d8', 24); fx('poof'); for (let i = 0; i < 2; i++) { const c = spawn(d, true, t.pos); c.v.set(rnd(-12, 12), 0, rnd(-9, 9)); c.sta = .7; } }
  }
  if (t.dash > 0 && (t.dash -= dt) <= 0 && t.sta > .5) { t.v.set(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(d.spd * .7); splash(t.pos, '#ff8a1a', 8, .6); }
  t.air = Math.max(0, t.air - dt); t.snap = Math.max(0, (t.snap || 0) - dt);
  t.pos.addScaledVector(t.v, dt); t.v.multiplyScalar(Math.exp(-5.2 * dt));
  const mx = ARENA.x - .3, mz = ARENA.z; if (Math.abs(t.pos.x) > mx) { t.pos.x = clamp(t.pos.x, -mx, mx); t.v.x *= -.5; } if (Math.abs(t.pos.z) > mz) { t.pos.z = clamp(t.pos.z, -mz, mz); t.v.z *= -.5; }
  if (t.y > 0 || t.vy) { t.vy -= 30 * dt; t.y += t.vy * dt; if (t.y <= 0) { if (t.vy < -9) { S.shake = Math.max(S.shake, .2); fx('miss'); } t.y = t.vy = 0; t.sv = -6; } }
  t.sv += (1 - t.sq) * 260 * dt; t.sv *= Math.exp(-11 * dt); t.sq += t.sv * dt;
  if (S.mode === 'play') t.sta = Math.min(1, t.sta + T.regen * dt);
  // idle: wander, hop, look at the knife, talk trash
  if ((t.next -= dt) < 0 && t.y <= 0) { t.next = t.sta < .3 ? rnd(1, 1.8) : rnd(.45, 1.2);
    if (S.mode === 'play' && Math.random() < .28 && sayT <= 0) { say(t, t.sta < .3 ? pick(['Low batt na…', 'Teka, time first!', 'Bumabagal na…']) : pick(d.say)); t.taunt = 1; }
    else if (t.sta > .3) { t.vy = 4; t.y = .01; t.v.add(V(rnd(-4, 4) - (t.home ? (t.pos.x - t.home.x) * .9 : t.pos.x * .5), 0, rnd(-3, 3) - (t.home ? (t.pos.z - t.home.z) * .9 : t.pos.z * .6))); if (long) t.tyaw = t.yaw + rnd(-.8, .8); } }
  if (t.sta < .3) t.sq += Math.sin(S.now * 13) * .012;                     // panting
  if (d.roll) { t.roll += t.v.x * dt / d.s; const r = Math.round(t.roll / 6.2832) * 6.2832; if (Math.abs(t.v.x) < 2) t.roll = lerp(t.roll, r, 1 - Math.exp(-7 * dt)); }
  if (!long) t.tyaw = clamp((aim.x - t.pos.x) * .2, -.6, .6);
  t.yaw = lerp(t.yaw, t.tyaw, 1 - Math.exp(-(t.snap > 0 ? 34 : 5) * dt)); pose(t);
  for (const o of props) { const q = o.g.position, dx = q.x - t.pos.x, dz = q.z - t.pos.z, m = Math.hypot(dx, dz); if (m < 1 + o.r * .4 && m > .01) { o.v.x += dx / m * 30 * dt; o.v.z += dz / m * 30 * dt; } }
}

// two ingredients never share a spot: whoever meets is pushed apart and knocked back. A copy gives way to the real one, so the real one still moves as before
const wide = (t, x, z) => reach(t, x, z) * 1.07 / Math.sqrt(clamp(t.sq, .5, 1.5));
function bump(dt) {
  const L = S.targets; for (let i = 1; i < L.length; i++) for (let j = 0; j < i; j++) {
    const a = L[i], b = L[j]; let x = a.pos.x - b.pos.x, z = a.pos.z - b.pos.z, m = Math.hypot(x, z); if (m < .01) { x = rnd(-1, 1); z = .3; m = Math.hypot(x, z); } x /= m; z /= m;
    const over = wide(a, x, z) + wide(b, x, z) - m; if (over <= 0) continue;
    const k = !a.fake === !b.fake ? .5 : a.fake ? 1 : 0, push = Math.min(over, 14 * dt), hit = Math.max(0, (b.v.x - a.v.x) * x + (b.v.z - a.v.z) * z);
    for (const [t, w] of [[a, k], [b, k - 1]]) { t.pos.x += x * push * w; t.pos.z += z * push * w; t.v.x += x * (hit * 1.8 + 5) * w; t.v.z += z * (hit * 1.8 + 5) * w; }
    if (S.mode !== 'title' || innerHeight < 480 || S.now < (S.bonk || 0)) continue; S.bonk = S.now + .35;   // on a sideways phone the start card hides them
    for (const t of [a, b]) { t.sv = -7; t.next = Math.max(t.next, .5); if (t.y <= 0) { t.vy = 3.6; t.y = .01; } }
    const p = V(b.pos.x + x * wide(b, x, z), a.p.rest, b.pos.z + z * wide(b, x, z)); splash(p, a.def.juice, 7, .6); splash(p, b.def.juice, 7, .6); splash(p, '#fff6d8', 5, .8); p.y = .25; pop(pick(['Bonk!', 'Aray!', 'Boink!', 'Hoy!']), p, 'bonk'); fx('bonk');
  }
}

// ---------- loop ----------
function step(raw) {
  if (S.paused || S.mode === 'blink' && !ready) return;   // eyes stay shut until the next scene is ready
  S.now = (S.now || 0) + raw; S.slow = Math.max(0, S.slow - raw); const dt = raw * (S.slow > 0 ? .15 : 1);
  for (const t of [...S.timers]) if (S.timers.includes(t) && (t.s -= raw) <= 0) { S.timers.splice(S.timers.indexOf(t), 1); t.f(); }
  S.cd -= dt; if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
  if (S.mode === 'play') { S.t += dt; const was = S.pat; S.pat -= (T.drain + S.i * .12) * DISHES[S.lv].heat * dt;
    if (was > 60 && S.pat <= 60) nanay('w1'); if (was > 30 && S.pat <= 30) nanay('w2'); if (was > 12 && S.pat <= 12) nanay('w3'); }
  if (S.mode === 'bonus' && (S.bonus -= dt) <= 0) endBonus();
  [...S.targets].forEach(t => brain(t, dt)); bump(dt);
  if (S.mode === 'play' && S.pat <= 0) lose();
  // knife: it glides over whatever stands on the table, stops on the pot rim, and smashes glass and china
  const under = (k, yaw) => solids.filter(o => !o.broken && !o.out && [-1.1, -.55, 0, .55, 1.1, 2, 2.5].some(q => Math.hypot(k.x + Math.sin(yaw) * q - o.x, k.z + Math.cos(yaw) * q - o.z) < o.r + .1)), top = (L, m) => L.reduce((h, o) => Math.max(h, o.h), m);
  const w = S.swing; lift = lerp(lift, top(under(w ? w.k : aim, S.yaw), 1.45) + .25, 1 - Math.exp(-16 * raw)); let y = lift, tilt = .12;
  if (w) { w.t += dt; const u = w.t / T.swing, hit = under(w.k, S.yaw), low = top(hit.filter(o => o.hard), .06); if (u < 1) y = (tilt = lerp(.12, -.1, u), lerp(lift, low, u * u)) + Math.sin(u * 3.14) * .35; else { if (!w.hit) { for (const o of hit) if (!o.hard) { smash(o); w.smash = true; } w.hit = true; impact(); } const b = clamp((w.t - T.swing - .05) / .13, 0, 1); y = lerp(low, lift, b); tilt = lerp(-.1, .12, b); if (b >= 1) S.swing = null; } }
  const show = S.mode === 'play' || S.mode === 'bonus' || S.mode === 'intro' || S.mode === 'toss'; knife.visible = show;
  const tgt = w && w.t < T.swing + .05 ? w.k : aim, f = 1 - Math.exp(-70 * raw); knife.position.x = lerp(knife.position.x, tgt.x, f); knife.position.z = lerp(knife.position.z, tgt.z, f); knife.position.y = y;
  knife.rotation.set(tilt, lerp(knife.rotation.y, S.yaw, 1 - Math.exp(-22 * raw)), 0, 'YXZ');
  tickPieces(pieces, dt); tickPieces(props, dt);
  for (const o of [...flying]) { if ((o.f += dt * 1.6) < 0) continue; o.from ??= o.g.position.clone(); const u = Math.min(1, o.f); const to = o.slot.clone().add(potG.position); o.g.position.lerpVectors(o.from, to, u); o.g.position.y += Math.sin(u * 3.14) * 3; o.g.rotation.x += dt * 9; o.g.scale.setScalar(lerp(1, o.fit, u)); if (u >= 1) { fx('plop'); splash(V(to.x, 1.1, to.z), '#e8a040', 3, .5); if (o.keep) { o.g.position.copy(o.slot); o.g.traverse(m => m.castShadow = false); stew.add(o.g); } else drop(o); flying.splice(flying.indexOf(o), 1); } }
  if (juice.visible) { let wet = false; for (let i = 0; i < JN; i++) { const j = jp[i]; if (j.t <= 0) continue; wet = true; j.t -= dt; j.v.y -= 20 * dt; j.p.addScaledVector(j.v, dt); if (j.p.y < .02) { j.p.y = .02; j.v.set(0, 0, 0); } const s = j.t <= 0 ? 0 : j.s * Math.min(1, j.t * 3); juice.setMatrixAt(i, M4.makeScale(s, j.v.y ? s : s * .3, s).setPosition(j.p)); } juice.instanceMatrix.needsUpdate = true; juice.visible = wet; }
  if (slip.visible && S.slipT !== undefined) { S.slipT += raw / .75; const u = Math.min(1, S.slipT); slip.position.lerpVectors(V(2.6, 2.2, -4.4), cam.position.clone().addScaledVector(cam.getWorldDirection(V()), 3.4), u * u); slip.rotation.set(u * 14, u * 5, 0); if (u >= 1) { slip.quaternion.copy(cam.quaternion); slip.rotateZ(.4); if (S.mode === 'end') slip.visible = false; } }
  stew.rotation.y += raw * .06; stew.position.y = Math.sin(S.now * 1.6) * .015;
  if (S.mode === 'story' || (S.mode === 'blink' && back.position.z)) story.tick(raw); else camera(raw); hud();
}
const cp = V(), ct = V(), look = V(0, 1, -2);
function camera(dt) {
  const tall = clamp(1.15 - cam.aspect, 0, .65), title = S.mode === 'title' || S.mode === 'end' || S.mode === 'blink', t = real();
  if (title) { cp.set(Math.sin((S.now || 0) * .25) * .7, 5.6 + tall * 3, 9 + tall * 5); ct.set(0, 1, -1.6); }
  else { const f = S.zoom && pieces.length ? pieces[0].g.position : t ? t.pos : V(); S.camT.lerp(V(f.x * .22, 0, f.z * .15), 1 - Math.exp(-4 * dt)); const z = S.zoom ? .86 : 1;
    cp.set(S.camT.x + aim.x * .05, (8.4 + tall * 4.6) * z, (6.9 + tall * 1.6) * z); ct.set(S.camT.x + (S.zoom ? f.x * .3 : 0), 0, -.25 + S.camT.z); }
  const k = 1 - Math.exp(-3.5 * dt); cam.position.lerp(cp, k); look.lerp(ct, k); S.shake *= Math.exp(-7 * dt);
  cam.lookAt(look); if (!calm) { cam.rotateZ(rnd(-1, 1) * S.shake * .03); cam.rotateX(rnd(-1, 1) * S.shake * .035); } cam.updateMatrixWorld();
}
let shown = 0;
function hud() {
  if (['title', 'end', 'story', 'blink'].includes(S.mode)) return;
  $('pat').style.transform = `scaleX(${clamp(S.pat / 100, 0, 1)})`; $('nanay').classList.toggle('low', S.pat < 18); feel();
  if (shown !== S.pts) { shown = Math.abs(S.pts - shown) < 12 ? S.pts : Math.round(lerp(shown, S.pts, .18)); $('pts').textContent = shown.toLocaleString(); }
  if (S.mode === 'bonus') $('btime').style.transform = `scaleX(${clamp(S.bonus / T.bonus, 0, 1)})`;
  const t = real(); if (t) { proj.set(t.pos.x, t.p.rest * 2 + t.y + .25, t.pos.z).project(cam); const x = clamp((proj.x + 1) / 2 * W, 116, W - 116), up = t.def.hp ? 48 : 14, top = (1 - proj.y) / 2 * H - up, far = room[0] - top > up + 26, y = Math.max(sayT > 0 && !far ? room[0] : 130, top), meet = $('nsay').classList.contains('on') && x - 112 < cloud[0] && y - 92 < cloud[1]; $('tag').classList.toggle('quiet', meet || far);   // far: at the back of a low screen the bubble would hide the ingredient itself
    $('say').style.setProperty('--x', `${y < room[1] ? Math.min(0, room[2] - x) : 0}px`); $('tag').style.transform = `translate(${x}px,${meet ? Math.max(y, cloud[1] + 8) : y}px)`; $('sta').style.transform = `scaleX(${t.sta})`; $('sta').style.background = t.sta < .3 ? '#ff5a45' : '#5fd13c'; hearts(t.def.hp || 0, t.hp); }
}
let res = 1, W = 1, H = 1;   // res drops when the device can't keep up
const EDGE = {};   // how far the knife reaches
function resize() {
  W = innerWidth || 1; H = innerHeight || 1; cam.aspect = W / H; cam.fov = cam.aspect < .8 ? 58 : 50; cam.updateProjectionMatrix();
  gl.setPixelRatio(Math.min(devicePixelRatio, 2) * res); gl.setSize(W, H, false); ARENA.x = clamp(cam.aspect * 3.9, 2.3, 4.7); ARENA.z = cam.aspect < .8 ? 3.1 : 2.5; POT.x = -ARENA.x * .98; solids[0].x = potG.position.x = POT.x;
  // the table fills up to the edges of the screen: whatever has no room there stays away
  Object.assign(EDGE, { l: -ARENA.x - 1, r: ARENA.x + 1.9, b: -ARENA.z - 1, f: ARENA.z + 1 }); const seen = o => (10.87 - .648 * o.z - .76 * o.h) * Math.tan(cam.fov * Math.PI / 360) * cam.aspect;
  solids.forEach((o, i) => { if (!i) return; if (o.far) { const x = Math.min(Math.abs(o.far), seen(o) - o.r - .1); o.x = Math.sign(o.far) * x; o.out = x < o.near || solids.some((q, j) => j < i && !q.out && Math.hypot(q.x - o.x, q.z - o.z) < q.r + o.r); }
    o.g.position.set(o.x, 0, o.z); o.spill.position.set(o.x, .014, o.z + .2); if (!o.out && o.far) { EDGE.l = Math.min(EDGE.l, o.x - .3); EDGE.r = Math.max(EDGE.r, o.x + .3); EDGE.b = Math.min(EDGE.b, o.z); } }); stand();
}
addEventListener('resize', resize); resize();

// ---------- input ----------
const ray = new THREE.Raycaster(), board = new THREE.Plane(UP, -.3), m2 = new THREE.Vector2();
const reachFor = (x, z) => aim.set(clamp(x, EDGE.l, EDGE.r), 0, clamp(z, EDGE.b, EDGE.f));
function point(e) { m2.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(m2, cam); if (ray.ray.intersectPlane(board, proj)) reachFor(proj.x, proj.z); }
gl.domElement.addEventListener('pointermove', point);
gl.domElement.addEventListener('pointerdown', e => { e.preventDefault(); window.focus();   // preventDefault also blocks focus, and inside a frame (claude.ai, itch.io) no focus means no keyboard
  if (S.paused) return pause(false); point(e); chop(); });
gl.domElement.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if (e.target.type === 'range' && e.key !== 'Escape') return; const m = { ArrowLeft: [-.45, 0], ArrowRight: [.45, 0], ArrowUp: [0, -.45], ArrowDown: [0, .45] }[e.key];
  if (m) reachFor(aim.x + m[0], aim.z + m[1]);
  else if (e.code === 'Space' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); chop(); } else if (e.repeat) return; else if (e.key === 'Escape' || e.code === 'KeyP') pause(!S.paused); else if (e.code === 'KeyM') toggleMute(); });
const ICON = { in: '<path d="M3 8h3v9H3zM4.5 3a1.7 1.7 0 110 3.4 1.7 1.7 0 010-3.4zM8 8h2.9v1.2c.5-.8 1.5-1.4 2.8-1.4 2.6 0 3.3 1.7 3.3 4V17h-3v-4.6c0-1.2-.3-2-1.4-2s-1.7.8-1.7 2.1V17H8z"/>', ig: '<path fill-rule="evenodd" d="M6 2h8a4 4 0 014 4v8a4 4 0 01-4 4H6a4 4 0 01-4-4V6a4 4 0 014-4zm0 1.8A2.2 2.2 0 003.8 6v8A2.2 2.2 0 006 16.2h8a2.2 2.2 0 002.2-2.2V6A2.2 2.2 0 0014 3.8zM10 5.9a4.1 4.1 0 110 8.2 4.1 4.1 0 010-8.2zm0 1.8a2.3 2.3 0 100 4.6 2.3 2.3 0 000-4.6zM14.4 4.7a1 1 0 110 2 1 1 0 010-2z"/>', on: '<path d="M3 7v6h4l5 5V2L7 7zM14 6v8a4 4 0 000-8z"/>', off: '<path d="M3 7v6h4l5 5V2L7 7zM14 7l5 6 1-1-5-6zM19 6l-5 6 1 1 5-6z"/>', pause: '<path d="M4 3h4v14H4zM12 3h4v14h-4z"/>',
  cam: '<path fill-rule="evenodd" d="M7 3L5.5 5.5H2.5A1.5 1.5 0 001 7v8.5A1.5 1.5 0 002.5 17h15a1.5 1.5 0 001.5-1.5V7a1.5 1.5 0 00-1.5-1.5h-3L13 3zM10 7.2a3.9 3.9 0 110 7.8 3.9 3.9 0 010-7.8zm0 1.9a2 2 0 100 4 2 2 0 000-4z"/>' };
$('score').insertAdjacentHTML('beforeend', `<div id="btns" style="justify-content:flex-end;margin-top:8px"><button id="mute" aria-label="Sound"><svg viewBox="0 0 20 20">${ICON.on}</svg></button><button id="pause" aria-label="Pause"><svg viewBox="0 0 20 20">${ICON.pause}</svg></button></div>`);
function toggleMute() { mute(!snd.muted); $('mute').firstChild.innerHTML = snd.muted ? ICON.off : ICON.on; $('mute').blur(); save.mute = snd.muted; store(); speaker(); }
// music from the moment the page opens. Browsers keep a page silent until its first click, tap or key, so it tries at once and again at each of those
const heard = () => awake() && !snd.muted, speaker = snd.wake = () => { const b = $('spk'), on = heard(); b.firstChild.innerHTML = on ? ICON.on : ICON.off; b.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); b.classList.toggle('ask', !on && !snd.muted); };
const wake = e => { if (!S.paused && !awake() && !$('spk').contains(e?.target)) initSound(); };
for (const k of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(k, wake, true);   // an iPhone only counts the end of a touch and the click
$('spk').onclick = () => { if (heard()) return toggleMute(); if (snd.muted) toggleMute(); initSound(); };
let keep = '';
// volume sliders on the pause screen
const KNOBS = { music: 'Music', fx: 'Effects', voice: 'Voices' }, MIXER = `<div id="mixer">${Object.entries(KNOBS).map(([k, n]) => `<div data-k="${k}"><button class="alt"></button><label for="v-${k}">${n}</label><input type="range" id="v-${k}" min="0" max="100" step="5"><output></output></div>`).join('')}</div>`;
// who made it: shares the board with the sliders
const link = (n, k, url) => `<a class="btn alt" href="${url}" target="_blank" rel="noopener"><svg viewBox="0 0 20 20" aria-hidden="true">${ICON[k]}</svg>${n}</a>`;
const CREDITS = `<div id="credits">Made by<b>Jed Malonzo</b><div class="row">${link('LinkedIn', 'in', 'https://www.linkedin.com/in/jed-gabriel-malonzo/')}${link('Instagram', 'ig', 'https://www.instagram.com/__malonzo/')}</div></div>`;
let quiet = 0; const was = {};
function mixer() { for (const row of $('mixer').children) { const k = row.dataset.k, [btn, , bar, num] = row.children;
  const draw = () => { const v = Math.round(snd.vol[k] * 100); bar.value = v; bar.style.setProperty('--v', v + '%'); num.textContent = v ? v + '%' : 'Off'; btn.innerHTML = `<svg viewBox="0 0 20 20">${v ? ICON.on : ICON.off}</svg>`; btn.setAttribute('aria-label', `Turn ${KNOBS[k].toLowerCase()} ${v ? 'off' : 'on'}`); row.classList.toggle('off', !v); };
  const set = v => { if (v && snd.muted) toggleMute(); volume(k, v); save.vol[k] = v; draw(); };
  const hear = () => { store(); suspend(false); clearTimeout(quiet); quiet = setTimeout(() => S.paused && suspend(true), 2200); if (snd.vol[k]) k === 'fx' ? setTimeout(() => fx('cut'), 60) : k === 'voice' && speak('w1'); };   // sound is asleep while paused: wake it for a sample
  bar.oninput = () => set(bar.value / 100); bar.onchange = hear; btn.onclick = () => { if (snd.vol[k]) was[k] = snd.vol[k]; set(snd.vol[k] ? 0 : was[k] || 1); hear(); }; draw(); } }
function pause(p) { if (S.mode === 'title' || S.mode === 'end' || S.mode === 'blink' || p === S.paused) return; S.paused = p; clearTimeout(quiet); suspend(p); const b = $('banner'); if (p) { keep = b.innerHTML; b.innerHTML = '<div class="sign n">PAUSED</div><div class="t">' + (matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click or press Esc') + ' to resume</div><div id="board">' + MIXER + CREDITS + '</div><div class="row"><button id="resume">Resume</button><button id="cred" class="alt">Credits</button><button id="quit" class="alt">Main menu</button></div>'; b.classList.remove('hide'); $('resume').onclick = () => pause(false); $('quit').onclick = home; $('cred').onclick = e => e.target.textContent = $('board').classList.toggle('cred') ? 'Back' : 'Credits'; mixer(); } else if (S.mode === 'intro') b.innerHTML = keep; else b.classList.add('hide'); }
$('mute').onclick = toggleMute; $('pause').onclick = () => { pause(!S.paused); $('pause').blur(); }; $('go').onclick = () => peek ? startEnding() : left() ? startGame(left().lv, left()) : save.open ? startGame(save.open) : startStory(); progress(); $('skip').onclick = endStory; if (save.mute) toggleMute(); for (const k in KNOBS) { const v = save.vol?.[k]; if (v >= 0 && v <= 1) volume(k, v); } speaker(); wake();
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); if (!S.paused) suspend(document.hidden); });   // no music from a tab nobody is looking at

// ---------- go ----------
// the opening screen: a row between the sign and the start card, or a triangle where the screen is narrow
function decor() { (cam.aspect > 1.2 ? [[0, -2.2, 1], [2, 0, 1.2], [1, 2.2, 1]] : [[0, -1.5, -.7], [2, 0, 1.6], [1, 1.5, -.7]]).forEach(([i, x, z]) => { const t = spawn(CAST[i], false, V(x, 0, z)); t.home = V(x, 0, z); }); }
dress(); decor();
// All drawings go to the graphics card now, also those out of view: on an iPhone 13 the cloth on the table was black when it first came into view later. Its canvas seems to be emptied by then
for (const q of [scene, story.root]) q.traverse(o => [o.material].flat().forEach(m => m && Object.values(m).forEach(t => t?.isTexture && gl.initTexture(t))));
cam.position.set(0, 5.6, 9);
// The opening screen gets ready first. Everything else follows while the player looks at it: shaders compile in the background, then a few shapes per picture
// go to the graphics card, far below the table. So no round and no scene has to stop and load
let todo, ready = !!window.__tick; const ghosts = new THREE.Group(); ghosts.position.y = -500; story.stop();   // __tick: the trailer's camera moves the clock by itself, so there nothing may wait for a timer
if (!ready) { await gl.compileAsync(scene, cam);
  const later = new THREE.Group(), L = [], hidden = o => o && (!o.visible || hidden(o.parent)); later.add(story.root);
  for (const P of [...CAST.slice(3).map(c => c.build()), ...solids.flatMap(o => o.shards = o.bits?.() || [])]) later.add(makePiece(P, 1, V(), new THREE.Quaternion()).g);
  for (const q of [scene, later]) q.traverse(o => o.material && (q === later || hidden(o)) && L.push(o));
  (async () => { const get = async A => { for (let i = 0; i < A.length; i += 5) await Promise.all(A.slice(i, i + 5).map(q => gl.compileAsync(q, cam, scene))); }, [now, soon] = [true, false].map(v => story.root.children.filter(q => q.visible === v)), rest = [...later.children.slice(1), ...soon];
    await get(now); ready = true; await get(rest); later.remove(story.root); scene.add(ghosts); todo = L; })(); }   // the opening story first. If it already plays by then, its root has moved to the scene and stays there
function warm() { // one step of that
  ghosts.clear(); if (!todo.length) { ghosts.removeFromParent(); hold = performance.now() + 2000; return todo = null; }
  for (const o of todo.splice(0, 10)) { const c = o.clone(false); c.visible = true; c.frustumCulled = false; ghosts.add(c); }
}
// Too slow for this device? Fewer pixels and rougher shadows, one step after the other. If all of them bring nothing (a 30 Hz screen, a busy computer) the picture goes back to sharp
let low = 0, was0 = 0, hold = 1 / 0, rest = 6e4;   // hold: no judging before this moment, and none while the page still loads
function pace(sec, t) { // sec: how long the last 60 pictures took
  if (t < hold || sec < 1.35) return; if (!low) was0 = sec;
  if (low < 3) low++; else if (sec > was0 * .9) { low = 0; hold = t + rest; rest *= 3; } else return;
  res = [1, .85, .7, .6][low]; sun.shadow.mapSize.setScalar(low ? 1024 : 2048); sun.shadow.map?.dispose(); sun.shadow.map = null; resize();
}
let last = 0, sum = 0, frames = 0;
gl.setAnimationLoop(t => { const real = (t - last) / 1000 || .016; last = t;
  if (real < .2 && (sum += real, ++frames === 60)) { pace(sum, t); sum = frames = 0; }
  if (todo) warm(); step(Math.min(.05, real)); gl.render(scene, cam); });
// ---------- sharing: a picture the size of a phone story ----------
const SHARE = `<button id="share" class="alt"><svg viewBox="0 0 20 20" aria-hidden="true">${ICON.cam}</svg>Share to story</button>`;
const site = location.protocol === 'https:' && top === self ? location.host + location.pathname.replace(/\/(index\.html)?$/, '') : '';   // nothing to print on this computer or inside another page
const art = Object.fromEntries([['face', 'portrait.webp'], ['frame', getComputedStyle(document.documentElement).getPropertyValue('--frame').trim().slice(5, -2)]].map(([k, src]) => [k, Object.assign(new Image(), { src })]));
// 1080 x 1920. The top 250 and bottom 320 pixels hold nothing that matters: the app puts its own buttons there
function storyPic({ m, h, big, sub, n, dare }) {
  const W = 1080, H = 1920, c = document.createElement('canvas'), g = c.getContext('2d'), eye = new THREE.PerspectiveCamera(58, W / H, .1, 80); c.width = W; c.height = H;
  eye.position.set(0, 7.4, 12); eye.lookAt(0, 1, -1.6); gl.setPixelRatio(1); gl.setSize(W, H, false); gl.render(scene, eye); g.drawImage(gl.domElement, 0, 0); resize(); gl.render(scene, cam);
  const line = (t, y, size, color, font = 'Londrina') => { t = font === 'Londrina' ? t.toUpperCase() : t; do g.font = `${font === 'Londrina' ? 400 : 700} ${size}px ${font}, sans-serif`; while (g.measureText(t).width > 700 && (size -= 2) > 20); g.textAlign = 'center'; g.fillStyle = color; g.fillText(t, W / 2, y); };
  const box = (x, y, w, h, r, fill) => { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); g.fillStyle = fill; g.fill(); }, shade = on => { g.shadowColor = on ? '#0006' : '#0000'; g.shadowOffsetY = on ? 14 : 0; }, put = (im, ...a) => im.naturalWidth && g.drawImage(im, ...a);
  shade(1); box(130, 975, 820, 430, 20, '#fffdf8'); shade(0);
  const f = document.createElement('canvas'), q = f.getContext('2d'), k = 3; f.width = f.height = 120 * k; if (art.frame.naturalWidth) q.drawImage(art.frame, 0, 0, f.width, f.height);   // the bamboo frame of the cards, corner by corner
  const rail = (sx, sy, sw, sh, x, y, w, h) => g.drawImage(f, sx * k, sy * k, sw * k, sh * k, x, y, w, h), X = 116, Y = 961, B = 848, D = 458, z = 58, sx = (B - 2 * z) / 8, sy = (D - 2 * z) / 4;
  for (let i = 0; i < 8; i++) for (const [s, y] of [[0, Y], [92, Y + D - z]]) rail(28, s, 64, 28, X + z + i * sx, y, sx + 1, z); for (let i = 0; i < 4; i++) for (const [s, x] of [[0, X], [92, X + B - z]]) rail(s, 28, 28, 64, x, Y + z + i * sy, z, sy + 1);
  for (const [s, x] of [[0, X], [92, X + B - z]]) for (const [t, y] of [[0, Y], [92, Y + D - z]]) rail(s, t, 28, 28, x, y, z, z);
  const top = n ? 0 : 24; line(h, 1092 + top, 88, '#d8201a'); line(big, 1250 + top, 160, '#2a0f0a'); line(sub, 1306 + top, 40, '#2a0f0a', 'Grandstander');
  for (let s = 0; n && s < 3; s++) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 15 : 33; g.lineTo(W / 2 + (s - 1) * 84 + Math.sin(a) * r, 1354 - Math.cos(a) * r); } g.closePath(); g.lineWidth = 8; g.lineJoin = 'round'; g.strokeStyle = '#2a0f0a'; g.stroke(); g.fillStyle = s < n ? '#ffc61a' : '#e6d3a4'; g.fill(); }
  shade(1); put(art.face, m * 640, 0, 640, 640, 260, 204, 560, 560); put($('logo'), 196, 604, 688, 382); shade(0);
  const tall = site ? 232 : 184, wood = g.createLinearGradient(0, 1438, 0, 1438 + tall); wood.addColorStop(0, '#9a5a26'); wood.addColorStop(1, '#6f3a14'); shade(1); box(150, 1438, 780, tall, 16, '#2a0f0a'); shade(0); box(157, 1445, 766, tall - 14, 11, wood);
  line(dare, 1510, 62, '#fff3d2'); line('The cooking game where', 1556, 38, '#ffe9b8', 'Grandstander'); line('the ingredients fight back', 1598, 38, '#ffe9b8', 'Grandstander'); if (site) line(site, 1648, 40, '#ffc61a', 'Grandstander');
  return new Promise(r => c.toBlob(b => r(Object.assign(new File([b], 'rekadodge-story.jpg', { type: 'image/jpeg' }), { c })), 'image/jpeg', .92));
}
function sharing(o) {
  let pic; const make = () => pic ||= storyPic(o); after(.8, make);   // drawn ahead: a phone only opens its share menu straight from a tap
  $('share').onclick = async () => {
    const f = await make(), touch = matchMedia('(pointer:coarse)').matches;
    if (touch && navigator.canShare?.({ files: [f] })) try { return await navigator.share({ files: [f] }); } catch (x) { if (x.name === 'AbortError') return; }   // the picture alone: with text beside it some apps leave the menu
    const was = [...$('end').childNodes], url = URL.createObjectURL(f);
    $('end').innerHTML = `<img class="story" src="${url}" alt="Your result as a picture for a story"><div class="card"><h2>Your story is ready</h2><p>${touch ? 'Press and hold the picture to save it, then add it to your story.' : 'Send it to your phone, then add it to your Instagram or Facebook story.'}</p><div class="row"><button id="keep">Save picture</button>${touch ? '' : '<button id="copy" class="alt">Copy picture</button>'}<button id="back" class="alt">Back</button></div></div>`;
    $('keep').focus({ preventScroll: true }); $('keep').onclick = () => Object.assign(document.createElement('a'), { href: url, download: f.name }).click(); $('back').onclick = () => { $('end').replaceChildren(...was); URL.revokeObjectURL(url); $('share').focus({ preventScroll: true }); };
    if (!touch) $('copy').onclick = async e => { try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => f.c.toBlob(r)) })]); e.target.textContent = 'Copied'; } catch { e.target.textContent = 'Could not copy'; } };
  };
}
window.REKADO = { gl, solids, finish: win, scene, cam, S, T, CAST, DISHES, save, stew, home, startEnding, aim, chop, step, real, startGame, startStory, story, knife, say, render: () => gl.render(scene, cam) };   // for bots and debugging
