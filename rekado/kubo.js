// The bahay kubo: sawali walls, bamboo posts, nipa eaves and a tukod window over the rice field.
import * as THREE from './three.min.js';
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeKubo({ add, std, lathe, canvasTex, back, day }) {
  const weave = canvasTex(512, 512, g => {                                            // sawali: strips over two, under two
    g.fillStyle = '#7d5526'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const up = (i + j) % 4 < 2, x = i * 32, y = j * 32, k = g.createLinearGradient(x, y, up ? x + 32 : x, up ? y : y + 32), l = 54 + ((i * 7 + j * 13) % 5) * 2.2;
      k.addColorStop(0, `hsl(36 46% ${l - 17}%)`); k.addColorStop(.5, `hsl(38 52% ${l + 5}%)`); k.addColorStop(1, `hsl(34 46% ${l - 15}%)`); g.fillStyle = k; g.fillRect(x + 1, y + 1, 30, 30);
      g.strokeStyle = '#6b451c40'; g.lineWidth = 1; for (let q = 8; q < 32; q += 8) { g.beginPath(); up ? (g.moveTo(x + q, y), g.lineTo(x + q, y + 32)) : (g.moveTo(x, y + q), g.lineTo(x + 32, y + q)); g.stroke(); } }
  }, 19, 8.1);
  const wall = new THREE.Shape([[-25, -10.5], [25, -10.5], [25, 10.5], [-25, 10.5]].map(p => new THREE.Vector2(...p))); wall.holes.push(new THREE.Path([[-5.8, -1.1], [-5.8, 1.9], [-2.6, 1.9], [-2.6, -1.1]].map(p => new THREE.Vector2(...p))));   // with a hole for the window
  const wg = new THREE.ShapeGeometry(wall), uv = wg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 50 + .5, uv.getY(i) / 21 + .5); const sawali = std({ map: weave, roughness: .85 }); add(wg, sawali, 0, 4.2, -5.2, back, false);

  const cane = std({ color: '#c79a4b', roughness: .38 }), old = std({ color: '#a87a38', roughness: .45 });
  const bamboo = (len, r, m, x, y, z, par, rz = 0, seg = 16) => { const p = [[0, 0]]; for (let k = 0; k < len; k += 1.15) p.push([r, k + .03], [r * .94, k + .12], [r * .93, Math.min(len, k + 1)], [r * 1.12, Math.min(len, k + 1.1)]); p.push([0, len]);
    const o = add(lathe(p, seg), m, x, y, z, par); o.rotation.z = rz; return o; };
  for (const x of [-15, -11, -6.9, 1.4, 6.3, 12.5, 17]) bamboo(13, .19, cane, x, -4.6, -5.02, back);
  bamboo(40, .17, old, 20, 7.75, -4.85, back, Math.PI / 2);

  // nipa hanging over the wall
  const leaf = new THREE.PlaneGeometry(.17, 1.3).translate(0, -.65, 0), N = 900, nipa = new THREE.InstancedMesh(leaf, std({ roughness: .95, side: 2 }), N), o = new THREE.Object3D(), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const row = i % 3; o.position.set(rnd(-20, 20), 8.1 + row * .5, -4.75 + row * .12); o.rotation.set(rnd(-.25, .1), rnd(-.5, .5), rnd(-.13, .13)); o.scale.y = rnd(.7, 1.15); o.updateMatrix(); nipa.setMatrixAt(i, o.matrix); nipa.setColorAt(i, c.setHSL(rnd(.085, .115), rnd(.35, .5), rnd(.2, .38))); }
  nipa.frustumCulled = false; back.add(nipa);

  // the roof from below: rows of nipa on bamboo rafters, climbing from the wall towards the viewer. Nothing up here throws a shadow, or the room would go dark
  const thatch = canvasTex(512, 512, g => { g.fillStyle = '#3a2511'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y += 64) { for (let x = -6; x < 512; x += rnd(9, 15)) { g.fillStyle = `hsl(${rnd(30, 41)} ${rnd(32, 50)}% ${rnd(24, 46)}%)`; g.fillRect(x, y + rnd(0, 9), rnd(8, 14), 62); }
    const k = g.createLinearGradient(0, y, 0, y + 40); k.addColorStop(0, '#1a0d04d0'); k.addColorStop(1, '#1a0d0400'); g.fillStyle = k; g.fillRect(0, y, 512, 40); } }, 7, 3.7);
  const slope = new THREE.Group(), pole = std({ color: '#c79a4b', emissive: '#7a4f18', emissiveIntensity: .55, roughness: .45 }), still = m => { m.castShadow = false; return m; }; slope.position.set(0, 8.9, -4.95); slope.rotation.x = 1.02; back.add(slope);
  add(new THREE.PlaneGeometry(36, 19).translate(0, 9.5, 0), std({ map: thatch, emissive: '#fff', emissiveMap: thatch, emissiveIntensity: .42, roughness: 1, side: 2 }), 0, 0, 0, slope, false);
  for (let x = -16; x <= 16; x += 2) still(bamboo(19, .13, pole, x, 0, .16, slope, 0, 9)); for (const y of [1.1, 3.1, 5.4, 8]) still(bamboo(36, .1, pole, 18, y, .36, slope, Math.PI / 2, 9));

  // side walls, so the room has corners when the story looks towards the door
  const sides = [1, -1].map(s => { const w = new THREE.Group(), g = new THREE.PlaneGeometry(18, 30).translate(9 * s, 8, 0), u = g.attributes.uv; w.position.set(17 * s, 0, -5.2); w.rotation.y = -s * Math.PI / 2; back.add(w);
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * .36, u.getY(i) * 1.43); add(g, sawali, 0, 0, 0, w, false);
    for (const x of [.15, 5.2, 10.2, 15.2]) still(bamboo(22, .19, cane, x * s, -4.6, .18, w, 0, 14)); still(bamboo(18, .17, old, s > 0 ? 18 : 0, 8.35, .32, w, Math.PI / 2, 14)); return w; }), side = sides[0];
  // the platera: a painted cabinet with the good plates, a pot on top, and winnowing trays on the wall next to it
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, side, false), teal = std({ color: '#2f9284', roughness: .6 }), deep = std({ color: '#1b5a52', roughness: .8 }), enamel = std({ color: '#fffaf0', roughness: .25 }), rims = ['#1f5fb8', '#d8201a', '#1f5fb8', '#13756c'].map(c => std({ color: c, roughness: .3 }));
  box(3.6, 9.4, .08, deep, 2.75, .2, .1); for (const x of [.93, 4.57]) box(.18, 9.4, 1.3, teal, x, .2, .72); box(4.1, .2, 1.6, teal, 2.75, 4.95, .76); box(3.6, 4.4, .1, teal, 2.75, -2.2, 1.32); for (const y of [.05, 1.75, 3.4]) box(3.5, .12, 1.25, teal, 2.75, y, .72);
  for (const y of [1.81, 3.46]) for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(1.5 + i * .84, y + .56, .5 + (i % 2) * .16); p.rotation.x = -.22; side.add(p); add(new THREE.CylinderGeometry(.55, .5, .07, 28).rotateX(Math.PI / 2), enamel, 0, 0, 0, p, false); add(new THREE.TorusGeometry(.54, .05, 8, 28), rims[(i + (y > 2)) % 4], 0, 0, .03, p, false); add(new THREE.TorusGeometry(.34, .014, 6, 24), rims[i % 4], 0, 0, .05, p, false); }
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(.21, .17, .6, 16), rims[(i * 3 + 1) % 4], 1.35 + i * .56, .42, .75, side, false);
  const tin = std({ color: '#c3c8cc', metalness: .55, roughness: .35 }); add(lathe([[0, 0], [.78, 0], [.86, .1], [.86, .95], [.94, 1], [.9, 1.06], [.5, 1.2], [.12, 1.24], [.12, 1.36], [0, 1.38]]), tin, 1.9, 5.05, .75, side, false); add(lathe([[0, 0], [.5, 0], [.56, .06], [.56, .62], [.62, .66], [.3, .78], [.08, .8], [.08, .9], [0, .9]]), tin, 3.6, 5.05, .75, side, false);
  const fine = weave.clone(), tray = std({ map: fine, emissive: '#ffe9b8', emissiveMap: fine, emissiveIntensity: .5, roughness: .8 }), rim = std({ color: '#7a4c1c', roughness: .6 }); fine.repeat.set(2.2, 2.2); for (const [x, y, r] of [[6.7, 6, 1.05], [8.6, 5, .85], [6.9, 3.6, .75], [8.7, 2.9, .6]]) { add(new THREE.CircleGeometry(r, 36), tray, x, y, .16, side, false); add(new THREE.TorusGeometry(r, .09, 8, 36), rim, x, y, .17, side, false); }

  // the window; the ending hides this one and shows its own night sky in the same place
  const win = new THREE.Group(); win.position.set(-4.2, 4.6, -5.12); day.add(win);
  // everything outside is real geometry behind a hole in the wall, so it shifts as the camera moves
  const made = {}, plain = (c, r = .95) => made[c] ??= std({ color: c, roughness: r }), palms = [], sky = canvasTex(8, 256, g => { const q = g.createLinearGradient(0, 0, 0, 256); q.addColorStop(0, '#4fb0e6'); q.addColorStop(.62, '#bfe5f2'); q.addColorStop(1, '#fdf0c8'); g.fillStyle = q; g.fillRect(0, 0, 8, 256); });
  add(new THREE.PlaneGeometry(130, 44), new THREE.MeshBasicMaterial({ map: sky, toneMapped: false }), 0, 8, -50, win, false);
  add(lathe([[17, -1.5], [11, 1], [6.4, 3.4], [3.4, 6.4], [1.6, 9.6], [.7, 11.9], [0, 12]], 48), std({ color: '#9dbdcf', emissive: '#5f86a0', emissiveIntensity: .35, roughness: 1 }), 5, .5, -46, win, false);                                                              // Mayon
  for (const [x, y, z, w, h, c] of [[-14, -1, -42, 13, 6, '#8fb7a4'], [3, -1.6, -38, 15, 4.6, '#79ab84'], [19, -1.4, -36, 11, 5.4, '#6a9f70']]) add(new THREE.SphereGeometry(1, 32, 16).scale(w, h, 4), plain(c), x, y, z, win, false);
  const puff = std({ color: '#fff', emissive: '#cfe4ee', emissiveIntensity: .55, roughness: 1 }); for (const [x, y, s] of [[-9, 11, 1.5], [4, 14, 1.9], [15, 9.5, 1.3], [-3, 7.6, .9]]) for (const [a, b, r] of [[-1.2, -.1, .8], [0, .2, 1.15], [1.2, 0, .85], [.5, -.3, .9]]) add(new THREE.SphereGeometry(r * s, 16, 12), puff, x + a * s, y + b * s, -44, win, false);
  // rice terraces climbing away from the house
  const T = 11, edge = (x, k) => Math.sin(x * .21 + k * 1.7) * .7 + Math.sin(x * .53 + k) * .25, front = k => -2.6 - k * 2.7, high = k => -2.5 + k * .42 + k * k * .012, green = ['#9cc443', '#84b53a', '#a9c94e', '#78aa38'];
  for (let k = 0; k < T; k++) { const s = new THREE.Shape(); s.moveTo(-34, 6); for (let x = -34; x <= 34; x += 1) s.lineTo(x, -edge(x, k)); s.lineTo(34, 6);
    const m = add(new THREE.ExtrudeGeometry(s, { depth: 1.2, bevelEnabled: false }).rotateX(-Math.PI / 2), [plain(green[k % 4]), plain('#5d8a2f')], 0, high(k) - 1.2, front(k), win, false); m.receiveShadow = false; }
  const RN = 5200, rice = new THREE.InstancedMesh(new THREE.ConeGeometry(.07, .5, 3).translate(0, .22, 0), std({ roughness: .9 }), RN);
  for (let i = 0; i < RN; i++) { const k = i % T, x = rnd(-5 - k * 1.5, 5 + k * 1.5), lane = Math.floor(rnd(0, 6)); o.position.set(x, high(k), front(k) + edge(x, k) - .14 - lane * .42 + rnd(-.05, .05)); o.rotation.set(rnd(-.2, .2), rnd(0, 6), rnd(-.2, .2)); o.scale.setScalar(rnd(.7, 1.2) * (1 + k * .05)); o.updateMatrix(); rice.setMatrixAt(i, o.matrix); rice.setColorAt(i, c.setHSL(rnd(.2, .27), rnd(.5, .62), rnd(.4, .52))); }
  rice.frustumCulled = false; win.add(rice);
  // coconut palms, swaying a little
  const frond = new THREE.PlaneGeometry(1, 1, 2, 22), fp = frond.attributes.position; for (let i = 0; i < fp.count; i++) { const t = .5 - fp.getY(i), w = fp.getX(i) * (Math.round(t * 22) % 2 ? 1 : .45) * (.35 + 1.5 * t) * (1.12 - t) * 1.5; fp.setXYZ(i, w, 1.1 * t - 2.1 * t * t - Math.abs(w) * .45, t * 2.7); } frond.computeVertexNormals();
  const leafy = std({ color: '#3f8f3a', roughness: .7, side: 2 }), bark = plain('#8a6a45'), nut = plain('#6f8a2e', .5);
  for (const [x, k, h, b] of [[-2.6, 4, 3.3, .7], [-1, 7, 4, -.6], [4.6, 5, 3.6, -.8], [-7.5, 8, 4.6, .8], [8, 9, 4.8, -.7]]) { const p = new THREE.Group(); p.position.set(x, high(k) - .1, front(k) - 1.6); win.add(p); palms.push(p);
    const trunk = add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(b * .1, h * .55, 0), new THREE.Vector3(b, h, 0)), 16, .13, 8), bark, 0, 0, 0, p, false), crown = new THREE.InstancedMesh(frond, leafy, 13);
    for (let i = 0; i < 13; i++) { o.position.set(b, h, 0); o.rotation.set(i % 2 ? .25 : -.2, i / 13 * 6.283, 0, 'YXZ'); o.scale.setScalar(rnd(.85, 1.1)); o.updateMatrix(); crown.setMatrixAt(i, o.matrix); } crown.frustumCulled = false; p.add(crown);
    for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(.17, 12, 10), nut, b + Math.cos(i * 1.6) * .2, h - .2, Math.sin(i * 1.6) * .2, p, false);
    trunk.onBeforeRender = () => { p.rotation.z = Math.sin(performance.now() / 1400 + x) * .018; }; }
  // a neighbour's kubo on stilts
  const hut = new THREE.Group(); hut.position.set(2, high(4), front(4) - 1.5); hut.rotation.y = -.5; win.add(hut);
  add(new THREE.BoxGeometry(1.7, 1, 1.4), plain('#b98a48'), 0, 1.1, 0, hut, false); add(new THREE.ConeGeometry(1.65, 1.2, 4).rotateY(Math.PI / 4), plain('#8f7036'), 0, 2.15, 0, hut, false); add(new THREE.BoxGeometry(.4, .7, .04), plain('#4a2f16'), .3, 1, .71, hut, false); add(new THREE.BoxGeometry(.4, .35, .04), plain('#4a2f16'), -.45, 1.15, .71, hut, false);
  for (const a of [-.7, .7]) for (const b of [-.55, .55]) add(new THREE.CylinderGeometry(.06, .06, .7, 6), bark, a, .3, b, hut, false);
  // the opening itself: sill, jambs, and the shutter propped open outside
  for (const [w, h, x, y] of [[3.4, .1, 0, -1.5], [.1, 3, -1.6, 0], [.1, 3, 1.6, 0]]) add(new THREE.BoxGeometry(w, h, .42), old, x, y, -.16, win, false);
  const flap = add(new THREE.PlaneGeometry(3.3, 1.5).translate(0, -.75, 0), std({ map: weave.clone(), roughness: .9, side: 2 }), 0, 1.52, -.3, win, false); flap.material.map.repeat.set(1.3, .75); flap.rotation.x = 1.78;
  for (const y of [1.55, -1.55]) bamboo(3.7, .13, cane, 1.85, y, .1, win, Math.PI / 2); for (const x of [-1.68, 1.68]) bamboo(3.2, .13, cane, x, -1.6, .1, win);
  const a = new THREE.Vector3(1.05, -1.42, -.3), b = new THREE.Vector3(1.3, 1.8, -1.7), prop = add(new THREE.CylinderGeometry(.05, .05, a.distanceTo(b), 10), old, 0, 0, 0, win, false); prop.position.lerpVectors(a, b, .5); prop.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());   // the tukod
  return [slope, ...sides, ...palms];   // these stay apart: palms sway, and walls out of sight can be skipped
}
