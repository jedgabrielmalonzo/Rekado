// Everything the Media Noche ending adds to the kitchen: the five dishes, the clock, the window with fireworks, the titas, the dirty plates.
import * as THREE from './three.min.js';
import { bake } from './bake.js';
export function makeFeast({ add, std, lathe, canvasTex, chunks, root, wall }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a), ell = new THREE.SphereGeometry(1, 24, 16);
  const ball = (m, x, y, z, a, b, c, par) => { const o = add(ell, m, x, y, z, par); o.scale.set(a, b, c); return o; };
  const white = std({ color: '#fbf8f0', roughness: .15, side: 2 }), blue = std({ color: '#1f5fa8', roughness: .3 }), table = new THREE.Group(); root.add(table);
  const dish = (s, ...spots) => { const g = new THREE.Group(); g.userData = spots; g.scale.setScalar(s); table.add(g); return g; };   // spots: [x, z] on a wide screen (two rows) and on a tall one (three), so no dish covers another
  const bowl = (g, sauce) => { add(lathe([[0, .06], [.6, .06], [1.12, .42], [1.3, .62], [1.34, .62], [1.16, .36], [.62, 0], [0, 0]], 48), white, 0, 0, 0, g); add(new THREE.TorusGeometry(1.32, .035, 8, 56).rotateX(Math.PI / 2), blue, 0, .62, 0, g);
    if (sauce) add(new THREE.CircleGeometry(1.16, 40).rotateX(-Math.PI / 2), std({ color: sauce, roughness: .5 }), 0, .5, 0, g); };
  const plate = lathe([[0, .05], [.9, .05], [1.3, .2], [1.34, .2], [.95, 0], [0, 0]], 48), leaf = std({ color: '#3f7d2a', roughness: .6, side: 2 });

  // tortang talong: a golden omelette with the eggplant's stem still on
  { const g = dish(1, [-4.95, -.3], [2.8, 2.75]); add(plate, white, 0, 0, 0, g);
    const egg = std({ roughness: .5, map: canvasTex(256, 256, c => { c.fillStyle = '#f0b63a'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 260; i++) { c.globalAlpha = rnd(.1, .4); c.fillStyle = ['#c9781c', '#8f4a12', '#ffd76a'][i % 3]; c.beginPath(); c.arc(rnd(0, 256), rnd(0, 256), rnd(3, 16), 0, 7); c.fill(); } }) });
    for (const [z, r] of [[-.5, .1], [.5, -.08]]) { const t = new THREE.Group(); t.position.set(0, .22, z); t.rotation.y = r; g.add(t); ball(egg, .1, 0, 0, .92, .16, .4, t); ball(egg, .45, .03, .02, .5, .15, .44, t); ball(std({ color: '#4a1f52', roughness: .3 }), -.82, .02, 0, .2, .11, .14, t); add(new THREE.CapsuleGeometry(.05, .3, 4, 10).rotateZ(Math.PI / 2), leaf, -1.08, .05, 0, t); } }
  // the other four hold real pieces of the ingredients you chopped
  const spots = [[4, 1.05, [-1.78, -.3], [-1.6, -.4]], [1, 1, [1.75, -.3], [1.6, -.4]], [2, .95, [-2.95, 2.75], [-1.6, 6.1]], [3, .95, [2.95, 2.75], [1.6, 6.1]]], sauces = { 1: '#4a1f0a', 2: '#8a5a1c', 3: '#f0d3a0', 4: '#d9a860' };
  const bowls = spots.map(([lv, ...at]) => { const g = dish(...at); bowl(g, sauces[lv]); return { g, lv }; });
  // rice, and round fruit for luck
  { const g = dish(.9, [0, 2.95], [0, 2.85]); add(plate, white, 0, 0, 0, g); const rice = canvasTex(256, 256, c => { c.fillStyle = '#e9e4d6'; c.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { c.save(); c.translate(rnd(0, 256), rnd(0, 256)); c.rotate(rnd(0, 6)); c.fillStyle = i % 3 ? '#fffdf6' : '#cfc8b4'; c.fillRect(-5, -1.5, 10, 3); c.restore(); } }, 3, 2); ball(std({ map: rice, bumpMap: rice, bumpScale: 2, roughness: .8 }), 0, .1, 0, 1, .75, 1, g); }
  { const g = dish(.8, [5.7, 1.9], [-2.85, 2.7]); bowl(g); [['#d8201a', -.42, .55, .42, .4], ['#8cc43c', .42, .55, .42, .4], ['#f08a1c', -.42, .55, -.42, .4], ['#f2c230', .42, .55, -.42, .4], ['#e9d9a0', 0, 1.12, 0, .42], ['#8a1f3a', 0, .69, .85, .2], ['#8a1f3a', 0, 1.02, .61, .2]].forEach(([c, x, y, z, r]) => ball(std({ color: c, roughness: .35 }), x, y, z, r, r, r, g)); }

  // wall clock, a minute or two before midnight
  const clock = new THREE.Group(); clock.position.set(3.1, 5.7, -5.05); wall.add(clock);
  add(new THREE.CylinderGeometry(1, 1, .12, 48).rotateX(Math.PI / 2), std({ color: '#d8201a', roughness: .3 }), 0, 0, 0, clock);
  add(new THREE.CircleGeometry(.88, 48), std({ roughness: .5, map: canvasTex(256, 256, c => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#2a0f0a'; c.font = '36px Londrina, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let i = 1; i < 13; i++) { const a = i / 6 * Math.PI; c.fillText(i, 128 + Math.sin(a) * 98, 130 - Math.cos(a) * 98); } }) }), 0, 0, .07, clock, false);
  const ink = std({ color: '#2a0f0a' }), hands = [[.1, .42], [.07, .62], [.03, .7]].map(([w, l], i) => add(new THREE.BoxGeometry(w, l, .02).translate(0, l / 2 - .05, 0), i === 2 ? std({ color: '#d8201a' }) : ink, 0, 0, .1 + i * .025, clock, false));

  // window onto the street; the sky is a small canvas repainted while the ending plays
  const W = 320, H = 300, sky = canvasTex(W, H, () => {}), g2 = sky.image.getContext('2d'), win = new THREE.Group(), stars = Array.from({ length: 50 }, () => [rnd(0, W), rnd(0, H * .7), rnd(.5, 1.6)]); win.position.set(-4.2, 4.6, -5.1); wall.add(win);
  const frame = std({ color: '#c79a4b', roughness: .4 }); add(new THREE.PlaneGeometry(3.2, 3), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, 0, .02, win, false);
  for (const [w, h, x, y] of [[3.6, .22, 0, 1.55], [3.6, .28, 0, -1.55], [.22, 3.2, -1.68, 0], [.22, 3.2, 1.68, 0], [.1, 3, 0, 0]]) add(new THREE.BoxGeometry(w, h, .22), frame, x, y, .06, win);
  let bursts = [], due = 0;
  function paintSky(t, dt, party) {
    g2.globalCompositeOperation = 'source-over'; const k = g2.createLinearGradient(0, 0, 0, H); k.addColorStop(0, '#0a1030'); k.addColorStop(1, '#3a2358'); g2.fillStyle = k; g2.fillRect(0, 0, W, H);
    g2.fillStyle = '#fff'; for (const [x, y, r] of stars) { g2.globalAlpha = .5 + .4 * Math.sin(t * 2 + x); g2.fillRect(x, y, r, r); }
    let lit = null; if ((due -= dt) < 0) { due = party ? rnd(.16, .42) : rnd(1.8, 3); lit = { x: rnd(30, W - 30), y: rnd(30, H * .55), t: 0, r: rnd(40, party ? 95 : 45), c: ['#ffd23a', '#ff5a45', '#5fe0d0', '#ff8ad0', '#9adf5a', '#fff'][Math.random() * 6 | 0] }; bursts.push(lit); }
    g2.globalCompositeOperation = 'lighter'; for (const b of bursts) { b.t += dt; const u = Math.min(1, b.t / 1.3), r = b.r * (1 - (1 - u) ** 3); g2.fillStyle = b.c; for (let i = 0; i < 42; i++) { const a = i * 2.4, q = r * (.35 + .65 * ((i * 7) % 10) / 9); for (let j = 0; j < 3; j++) { g2.globalAlpha = (1 - u) * (1 - j * .3); const s = 3.4 - j; g2.fillRect(b.x + Math.cos(a) * q * (1 - j * .1), b.y + Math.sin(a) * q * (1 - j * .1) + u * u * 26, s, s); } } } bursts = bursts.filter(b => b.t < 1.3);
    g2.globalCompositeOperation = 'source-over'; g2.globalAlpha = 1; g2.fillStyle = '#120a1c'; [[0, 60, 70], [66, 92, 50], [120, 50, 84], [200, 80, 60], [258, 58, 70]].forEach(([x, h, w]) => { g2.beginPath(); g2.moveTo(x - 6, H - h); g2.lineTo(x + w / 2, H - h - 26); g2.lineTo(x + w + 6, H - h); g2.lineTo(x + w, H); g2.lineTo(x, H); g2.fill(); }); g2.fillStyle = '#ffc861'; [[24, 36], [84, 62], [146, 28], [224, 50], [282, 32]].forEach(([x, y]) => g2.fillRect(x, H - y, 13, 15)); sky.needsUpdate = true; return lit; }

  // New Year's Eve: star lanterns and strings of paper flags under the roof
  const fiesta = new THREE.Group(), lamps = []; wall.add(fiesta);
  const halo = canvasTex(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 64); q.addColorStop(0, '#ffdf9acc'); q.addColorStop(.4, '#ffb84a55'); q.addColorStop(1, '#ffb84a00'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); });
  for (const [x, y, z, r, a, b] of [[13.3, 5.9, -3.4, 1.2, '#ffd23a', '#e8431f'], [15.2, 7.1, .4, .85, '#8fe0a0', '#13756c'], [-9.4, 4.75, -3.6, .95, '#ffd23a', '#e8431f']]) { const g = new THREE.Group(), p = [], c = [], at = k => [Math.sin(k * Math.PI / 5) * r * (k % 2 ? .44 : 1), Math.cos(k * Math.PI / 5) * r * (k % 2 ? .44 : 1), 0]; g.position.set(x, y + 2.4, z); fiesta.add(g); lamps.push(g);
    for (const s of [1, -1]) for (let i = 0; i < 10; i++) { p.push(0, 0, s * r * .34, ...at(i), ...at(i + 1)); const k = new THREE.Color(i % 2 ? a : b); for (let j = 0; j < 3; j++) c.push(k.r, k.g, k.b); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); add(s, new THREE.MeshBasicMaterial({ vertexColors: true, side: 2, toneMapped: false }), 0, -2.4, 0, g, false);
    const gold = std({ color: '#ffd23a', emissive: '#b87a10', roughness: .5 }); add(new THREE.TorusGeometry(r * 1.02, .05, 8, 40), gold, 0, -2.4, 0, g, false); add(new THREE.CylinderGeometry(.02, .02, 2.4 - r, 6), gold, 0, -(2.4 - r) / 2, 0, g, false);
    const tail = [b, '#fff6d8', a].map(color => new THREE.MeshBasicMaterial({ color, side: 2 })); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) add(new THREE.ConeGeometry(r * (.2 - i * .04), r * .34, 10, 1, true), tail[i], q * r * .59, -2.4 - r * (.98 + i * .26), 0, g, false);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo, blending: 2, depthWrite: false })); glow.position.set(0, -2.4, -.3); glow.scale.setScalar(r * 5.5); g.add(glow); }
  const flag = new THREE.CircleGeometry(.36, 3).rotateZ(-Math.PI / 2).scale(1, 1.3, 1).translate(0, -.24, 0), paint = ['#e8281e', '#ffd23a', '#1c9a8c', '#fff6d8', '#f58a1f', '#3f9f3a'].map(c => new THREE.Color(c)), hang = new THREE.Object3D();
  for (const [a, b, sag] of [[[-16.8, 9.2, .6], [16.8, 9.4, -3.4], 1.3], [[-16.8, 9.3, -3.6], [16.8, 9.3, 1.4], 1.2], [[2, 9.9, -4.2], [16.8, 8.6, 5], .9]]) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), mid = A.clone().lerp(B, .5); mid.y -= sag * 2; const curve = new THREE.QuadraticBezierCurve3(A, mid, B), n = Math.round(A.distanceTo(B) / .74), m = new THREE.InstancedMesh(flag, std({ side: 2, roughness: .9, emissive: '#fff', emissiveIntensity: .06 }), n);
    for (let i = 0; i < n; i++) { curve.getPoint((i + .5) / n, hang.position); hang.rotation.set(rnd(-.25, .25), -Math.atan2(b[2] - a[2], b[0] - a[0]), rnd(-.12, .12)); hang.updateMatrix(); m.setMatrixAt(i, hang.matrix); m.setColorAt(i, paint[i % 6]); } m.frustumCulled = false; fiesta.add(m); add(new THREE.TubeGeometry(curve, 40, .022, 5), std({ color: '#e8d5a8' }), 0, 0, 0, fiesta, false); }

  // the titas: silhouettes against the bright street, behind the strip curtain
  const titas = new THREE.Group(); titas.position.set(9.4, 0, -7.985); root.add(titas); const dark = new THREE.MeshBasicMaterial({ color: '#2a1024' }), dim = new THREE.MeshBasicMaterial({ color: '#43203a' });
  const glow = add(new THREE.PlaneGeometry(4.3, 7.7), new THREE.MeshBasicMaterial({ color: '#ffb650' }), 0, 3.8, 0, titas, false);
  const flat = (m, x, y, r, sx, sy, par, z = 0) => { const o = add(new THREE.CircleGeometry(r, 28), m, x, y, z, par, false); o.scale.set(sx, sy, 1); return o; };
  const tita = (x, m, h, hair, z) => { const g = new THREE.Group(); g.position.set(x, 0, z); titas.add(g); flat(m, 0, 1.6, 1, .86, 2.1, g); flat(m, 0, 3.15, .75, 1, .55, g); add(new THREE.PlaneGeometry(.34, .7), m, 0, 3.7, 0, g, false); const head = new THREE.Group(); head.position.y = 4.35; g.add(head); flat(m, 0, 0, .5, .92, 1.1, head); hair(head, m); g.scale.setScalar(h); return { g, head }; };
  const wrapped = (h, m) => { flat(m, 0, .2, .58, 1, .95, h); flat(m, -.66, .3, .2, 1.3, .8, h); }, bob = (h, m) => { flat(m, 0, -.1, .66, 1, 1.2, h); };
  const T = [tita(.85, dim, .98, bob, .01), tita(-.75, dark, 1.04, wrapped, .03)];
  const fan = add(new THREE.CircleGeometry(.75, 24, .4, 2.35), new THREE.MeshBasicMaterial({ color: '#d8201a', side: 2 }), .75, 2.75, .02, T[1].g, false); for (const s of [-1, 1]) for (const q of [T[1]]) flat(new THREE.MeshBasicMaterial({ color: '#ffd23a' }), s * .5, -.2, .1, 1, 1, q.head, .01);
  const bag = flat(new THREE.MeshBasicMaterial({ color: '#13756c' }), .95, 1.3, .42, 1.1, .85, T[0].g, .01);

  // the spoon she tastes with, and your reward: the dishes
  const spoon = new THREE.Group(), steel = std({ color: '#d8dde0', metalness: .9, roughness: .2 }); root.add(spoon); add(new THREE.CapsuleGeometry(.035, .8, 4, 10), steel, 0, -.42, 0, spoon); ball(steel, 0, .16, 0, .14, .2, .05, spoon); ball(std({ color: '#d9a860' }), 0, .17, .04, .1, .14, .05, spoon);
  const pile = new THREE.Group(); root.add(pile); const smear = ['#8a4a1c', '#d9a860', '#b8321c'].map(c => std({ color: c, roughness: .4 }));
  for (let i = 0; i < 15; i++) { const p = add(plate, white, Math.sin(i * 2.1) * .07, i * .105, Math.cos(i * 1.7) * .06, pile); p.rotation.set(Math.sin(i * 3) * .04, i, Math.cos(i * 2) * .05); p.scale.setScalar(.86 - i * .012); if (i % 2 || i > 12) { const a = i * 1.9; ball(smear[i % 3], Math.sin(a) * .5, .12 + i * .105, Math.cos(a) * .5, .24, .05, .16, pile); } }
  add(new THREE.CapsuleGeometry(.03, .9, 4, 8).rotateZ(1.35), steel, .25, 1.74, .1, pile); add(new THREE.CapsuleGeometry(.03, .9, 4, 8).rotateZ(-1.2), steel, -.2, 1.73, -.15, pile);

  bake(table, table.children.slice()); bake(clock, hands); bake(win); bake(fiesta, lamps); bake(titas, [...T.flatMap(q => [q.g, q.head]), fan, bag]); bake(spoon); bake(pile);
  const work = (function* () { for (const b of bowls) yield* chunks(b.lv, b.g); })(), show = on => { for (const g of [table, clock, win, titas, spoon, pile, fiesta]) g.visible = on; }; show(false);
  return { table, titas, shadows: T.map(q => q.g), spoon, pile, paintSky,
    cook(all) { do var done = work.next().done; while (all && !done); return done; },   // fills the bowls, one step per call or all at once. They stay full, so the ending never has to wait for them again
    start(tall) { show(true); for (const g of table.children) { const [x, z] = g.userData[+tall]; g.position.set(x, 0, z); g.rotation.y = x > 2 ? 2.8 : 0; } bursts = []; this.cook(true); },
    stop() { show(false); },
    tick(t, near, talk) { // near 0..1 = how close to midnight, talk = which tita is speaking
      lamps.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.3 + i * 2) * .05; });
      hands[0].rotation.z = -(near - 1) * .02; hands[1].rotation.z = (1 - near) * .42; hands[2].rotation.z = -Math.floor(t) / 30 * Math.PI;
      T.forEach((q, i) => { const on = talk === i; q.g.position.y = Math.abs(Math.sin(t * (on ? 9 : 2.2) + i)) * (on ? .14 : .03); q.head.rotation.z = Math.sin(t * (on ? 8 : 1.6) + i) * (on ? .12 : .05); }); fan.rotation.z = Math.sin(t * 9) * .22; bag.rotation.z = Math.sin(t * 3) * .1; },
  };
}
