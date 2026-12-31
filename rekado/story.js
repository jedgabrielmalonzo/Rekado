// The opening scene, seen through the player's eyes: on the phone, caught by Nanay, handed the job.
import * as THREE from './three.min.js';
import { VOICE } from './voice.js';
import { makeNanay } from './nanay.js';
import { makeFeast } from './feast.js';
import { glc } from './food.js';
import { bake } from './bake.js';
// One beat per line. p phone up, n Nanay has walked in, d bilao put down, g bilao pushed to you, s slipper out, m mood (-1 angry .. 1 happy)
const BEATS = [
  { v: 's1', p: 1, n: 0, d: 0, g: 0, s: 0, m: -.4, look: 'phone' },
  { v: 's2', p: 0, n: 1, d: 0, g: 0, s: 0, m: -1, look: 'nanay' },
  { v: 's3', p: 0, n: 1, d: 1, g: 0, s: 0, m: .8, look: 'nanay' },
  { v: 's4', p: 0, n: 1, d: 1, g: 1, s: 0, m: .1, look: 'food' },
  { v: 's5', p: 0, n: 1, d: 1, g: 1, s: 1, m: -1, look: 'nanay' },
  { v: 's6', p: 0, n: 1, d: 1, g: 1, s: 1, m: -.6, look: 'nanay' },
];
// The ending, New Year's Eve. e spoon to her mouth, c clock towards midnight, f fireworks, w dirty plates, tita who is talking (0 Baby, 1 Girlie, 2 both)
// gi/ba Girlie and Baby are inside, show she presents Baby, flip Baby flips her hair, dance to the song, sq cheek to cheek
const ENDING = perfect => [
  { v: 'e1', m: .7, look: 'table' },
  { cue: 'knock', text: 'Tok! Tok! Tok!', who: 'Door', len: 1.7, m: .1, look: 'door' },
  { v: 'e2', who: 'Tita Baby', tita: 0, m: .5, look: 'door' },
  { v: 'song', who: 'Tita Baby & Tita Girlie', tita: 2, m: .4, gi: 1, ba: 1, dance: 1, look: 'duo' },
  { v: 't1', who: 'Tita Girlie', tita: 1, m: .4, gi: 1, show: 1, look: 'duo' },
  { v: 't2', who: 'Tita Baby', tita: 0, m: .4, gi: 1, ba: 1, show: 1, flip: 1, len: 4.6, look: 'duo' },
  { v: 't3', who: 'Tita Baby & Tita Girlie', tita: 2, m: .4, sq: 1, look: 'duo' },
  { v: 'e3', who: 'Tita Girlie', tita: 1, m: .5, sq: 1, look: 'duo' },
  { v: 'e4', who: 'You', m: .6, look: 'table' },
  { text: '…', len: 3, m: -.15, e: 1, look: 'nanay' },
  { v: 'e5', m: 1, k: 1, look: 'nanay' },
  ...(perfect ? [{ v: 'e6', m: 1, k: 1, look: 'nanay' }] : [{ v: 'e7', who: 'Tita Girlie', tita: 1, m: .2, look: 'duo' }, { v: 'e8', m: -1, s: 1, look: 'nanay' }]),
  { v: 'e9', m: .8, c: 1, look: 'clock' },
  { v: 'e10', cue: 'midnight', m: 1, c: 1, f: 1, len: 7.5, look: 'sky' },
  { v: 'e11', cue: 'plates', m: .5, c: 1, f: 1, w: 1, look: 'nanay' },
  { v: 's6', who: 'You', m: .7, c: 1, f: 1, w: 1, look: 'nanay' },
].map((b, i) => ({ p: 0, n: 1, d: 1, g: 1, s: 0, k: 0, e: 0, c: 0, f: 0, w: 0, gi: +(i > 3), ba: +(i > 3), sq: 0, ...b }));
// how the titas differ from Nanay
const aa = (a, b) => `smoothstep(-fw,fw,(${b})-(${a}))`, FW = 'float fw=length(fwidth(p))*.7+.0005;', RED = glc('#e03a48'), PINK = glc('#ffd9d6'), GREY = glc('#45464e');   // aa = step(a, b) without the jagged edge
const TITAS = [
  { hair: ['#17110f', '#050303', '#3a2a24'], blush: '1.5', lips: ['#e8486a', '#c42a4c'], shape: p => { p.x *= 1 - .07 * THREE.MathUtils.smoothstep(p.y, -.2, .6) + .05 * THREE.MathUtils.smoothstep(-p.y, .3, .8); if (p.y < -.6) p.y -= (-.6 - p.y) * .32; },
    tone: `vec3 k=mix(${glc('#c98a62')},${glc('#b87850')},ns(p*3.));k*=.98+.04*ns(p*17.);`, legs: '#17141a', cap: '#e03a48', sleeve: `${FW}return mix(${RED},${PINK},smoothstep(-fw*5.,fw*5.,abs(fract(p.y*5.)-.5)-.3));`,
    cloth: `{${FW}t=mix(${RED},${PINK},smoothstep(-fw*4.,fw*4.,abs(fract(p.y*4.2)-.5)-.3));float ap=step(0.,p.z)*max(${aa('ax', 'mix(.98,1.8,smoothstep(2.2,1.6,p.y))')}*${aa('p.y', '2.62')},${aa('abs(ax-.84)', '.12')}*${aa('2.6', 'p.y')});t=mix(t,${glc('#1b171e')},ap);}` },
  { hair: ['#3a2216', '#1a0d08', '#6a4430'], wrap: '#f7c61e', blush: '1.', lips: ['#c23a6a', '#96224c'], shape: p => { p.x *= 1 + .1 * THREE.MathUtils.smoothstep(-p.y, 0, .6); if (p.z > .3) p.z += .06 * Math.exp(-((p.x / .16) ** 2) - (((p.y + .24) / .12) ** 2)); },
    tone: `vec3 k=mix(${glc('#dba07a')},${glc('#c98a66')},ns(p*3.));k*=.98+.04*ns(p*17.);`, legs: '#5f86a8', cap: '#45464e', sleeve: `return ${GREY};`,
    cloth: `t=${GREY};{${FW}float b=step(0.,p.z)*${aa('ax', '1.15')};${[['#f08a2c', 2.62], ['#f6e7c4', 2.42], ['#2a9d8f', 2.22]].map(([k, y]) => `t=mix(t,${glc(k)},b*${aa(`abs(p.y-${y})`, '.07')});`).join('')}}` },
];
export function makeStory({ scene, cam, add, std, lathe, canvasTex, skin, slip, food, speak, hush, level, fx, splash, cue, chunks, wall, calm, done }) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), $ = id => document.getElementById(id), ell = new THREE.SphereGeometry(1, 28, 20);
  const ball = (m, x, y, z, a, b, c, par) => { const o = add(ell, m, x, y, z, par); o.scale.set(a, b, c); return o; };
  const root = new THREE.Group(), phone = new THREE.Group(); root.visible = false; scene.add(root); root.add(phone);

  // doorway with a strip curtain
  const door = new THREE.Group(); door.position.set(9.4, 0, -8.1); root.add(door);
  add(new THREE.BoxGeometry(5, 11, .1), std({ color: '#a87a38' }), 0, 2.6, 0, door, false); add(new THREE.BoxGeometry(4.3, 10.4, .1), std({ color: '#2b1712' }), 0, 2.5, .05, door, false);
  const cloth = ['#ffc61a', '#d8201a', '#fff4d8', '#1d8a80'].map(color => std({ color, roughness: .7 })), strips = Array.from({ length: 11 }, (_, i) => add(new THREE.BoxGeometry(.34, 9.6, .05).translate(0, -4.8, 0), cloth[i % 4], -2 + i * .4, 7.6, .16 + i % 2 * .07, door, false));

  const { N, arms, grip, fist, FIST, pose } = makeNanay({ add, std, canvasTex }); root.add(N); slip.add(grip); grip.visible = false;
  const titas = TITAS.map(w => makeNanay({ add, std, canvasTex }, w)); for (const q of titas) { q.N.visible = q.grip.visible = false; root.add(q.N); }
  // she reaches below the table and comes back up with the slipper; the swap happens where nobody sees it
  const reach = (rest, s, loud) => rest.lerp(V(-1.9, -1.5, .5), THREE.MathUtils.smoothstep(s, 0, .38)).lerp(V(-2.1, 3.35 + loud * .4, 1.2), THREE.MathUtils.smoothstep(s, .55, 1));
  const slipper = (s, loud, t) => { const on = s > .46; slip.visible = grip.visible = on; arms[0].hand.g.visible = !on; if (!on) return;
    slip.scale.setScalar(.72); slip.rotation.set(-.12, .22, .1 + Math.sin(t * 9) * .16 * loud); slip.position.copy(V(0, 1.44, .17).multiplyScalar(.72).applyQuaternion(slip.quaternion)).add(arms[0].at).add(N.position); };
  const fill = new THREE.DirectionalLight('#ffe9dc', 0); fill.position.set(17, 8, 7); fill.target.position.set(0, 4, -6); scene.add(fill, fill.target);   // always in the scene (dark) so shaders never recompile mid-game

  // the bilao, loaded with the real ingredients
  const tray = new THREE.Group(); root.add(tray);
  add(lathe([[0, 0], [2.1, 0], [2.4, .16], [2.5, .5], [2.32, .5], [2.2, .2], [0, .14]], 56), std({ roughness: .85, side: 2, map: canvasTex(256, 256, (g) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? '#d9ac5f' : '#b98438'; g.fillRect(i * 16, j * 16, 15, 15); } }, 10, 3) }), 0, 0, 0, tray);

  // your phone, and the hand holding it
  add(new THREE.BoxGeometry(.8, 1.56, .07), std({ color: '#20242c', roughness: .3 }), 0, 0, 0, phone);
  const screen = add(new THREE.PlaneGeometry(.74, 1.46), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTex(370, 730, (g) => {
    g.fillStyle = '#12313c'; g.fillRect(0, 0, 370, 730); g.fillStyle = '#0d5f5a'; g.fillRect(0, 0, 370, 92); g.fillStyle = '#fff'; g.font = '700 32px Grandstander,sans-serif'; g.fillText('Mga Tropa', 26, 58);
    [['Tara, laro tayo!', 0, 122], ['G! Wala naman', 1, 226], ['akong ginagawa', 1, 290], ['Sure ka ha?', 0, 394], ['Wala si Nanay', 0, 458], ['Oo, isang game', 1, 562]].forEach(([t, me, y]) => { g.fillStyle = me ? '#ffc61a' : '#fff'; const w = g.measureText(t).width + 36, x = me ? 350 - w : y > 300 ? 92 : 20; g.beginPath(); g.roundRect ? g.roundRect(x, y, w, 56, 18) : g.rect(x, y, w, 56); g.fill(); g.fillStyle = '#2a0f0a'; g.fillText(t, x + 18, y + 39); });
  }) }), 0, 0, .037, phone, false);
  // palm behind the phone, four fingers round its left edge, thumb over the right one
  ball(skin, .1, -.42, -.2, .42, .5, .14, phone); ball(skin, .36, -.74, -.17, .25, .3, .17, phone); const tip = std({ color: '#c98f6c', roughness: .35 });
  const digit = (pts, r, par = phone) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), a = cv.getPoint(1), b = cv.getPoint(.9), n = b.clone().lerp(a, .75); add(new THREE.TubeGeometry(cv, 28, r, 12), skin, 0, 0, 0, par); ball(skin, a.x, a.y, a.z, r, r, r, par); const q = ball(tip, n.x, n.y, n.z + r * .72, r * .8, r * .55, r * .4, par); q.rotation.z = Math.atan2(a.y - b.y, a.x - b.x); };
  [[-.66, .074], [-.47, .082], [-.27, .085], [-.07, .08]].forEach(([y, r]) => digit([[.05, y, -.24], [-.34, y + .02, -.17], [-.4 - r, y + .04, -.02], [-.4, y + .06, .04 + r], [-.29, y + .07, .036 + r]], r));
  const thumb = new THREE.Group(); thumb.position.set(.3, -.84, -.12); phone.add(thumb); digit([[0, 0, 0], [.21, .2, .08], [.2, .42, .22], [.07, .6, .26], [-.05, .7, .258]], .1, thumb);
  add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.3, -.72, -.2), V(.44, -1.15, -.24), V(.7, -2, -.34), V(1.15, -3.6, -.5)]), 30, .22, 18), skin, 0, 0, 0, phone);
  for (const [t, c] of [[-1.13, '#ffc61a'], [-1.25, '#d8201a']]) { const o = add(new THREE.TorusGeometry(.245, .045, 10, 32).rotateX(Math.PI / 2), std({ color: c, roughness: .6 }), .44 - (t + 1.15) * .3, t, -.24, phone); o.rotation.z = .28; }
  bake(phone, [thumb]);

  const feast = makeFeast({ add, std, lathe, canvasTex, chunks, root, wall }), CLEAR = { k: 0, c: 0, f: 0, w: 0, gi: 0, ba: 0, sq: 0, da: 0, sw: 0 }; feast.spoon.add(fist);
  let list = BEATS, fin = false, pop = 0, ajar = 0, side = 0;
  const A = { p: 1, n: 0, d: 0, g: 0, s: 0, m: 0, ...CLEAR }, look = V(0, 1.4, 1), at = V(), want = V(); let near = 0, i = 0, t = 0, len = 1, beatT = 0, items = [];
  const ease = u => u * u * (3 - 2 * u), key = k => ease(THREE.MathUtils.clamp(A[k], 0, 1));
  function beat(k) { i = k; beatT = 0; const b = list[k], who = b.who || (b.v === 's6' ? 'You' : 'Nanay'); if (!b.v) hush(); len = Math.max(b.v ? speak(b.v) + .45 : 0, b.len || 0); if (b.cue) cue(b.cue); $('sub').className = who === 'You' ? 'me' : ''; $('who').textContent = who; $('line').textContent = b.text || VOICE[b.v].t; }
  const TO = { table: [0, .9, -3.4], nanay: [0, 2.7, -6.4], door: [6.6, 2.9, -8], clock: [2.2, 4.4, -8], sky: [0, 3.5, -8], duo: [6.65, 3.75, -6.3] }, FLASH = ['#ffd23a', '#ff7a5a', '#7af0e0', '#ff9ad8', '#b8ff8a'];
  // they come through the curtain, strut to their spot, pose, and squeeze together
  function ladies(dt, b, loud) {
    const sw = key('sw'), da = key('da'), bar = (beatT - .27) * Math.PI * 85 / 60, sq = key('sq'), f = key('f'), ss = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp;
    titas.forEach((q, i) => {
      const a = A[i ? 'gi' : 'ba'], walk = a < 1 && a > 0 || !i && sw > 0 && sw < 1 ? 1 : 0, talk = b.tita === i || b.tita === 2 ? loud * (b.dance ? .25 + .75 * Math.abs(Math.sin(bar * 2 + i * .5)) : 1) : 0, inn = i ? 1 : 0, si = i ? 1 : -1, sway = Math.sin(t * 8 + i);
      q.N.visible = a > .3; feast.shadows[i].visible = !q.N.visible; if (!q.N.visible) return;
      q.N.position.set(i ? lerp(9.4, 4.6 + sq * .4, ss(a, .3, 1)) : lerp(lerp(9.4, 8.95 - sq * .55, ss(a, .3, 1)), -4.6, sw), Math.abs(sway) * (.2 * walk + .1 * f) + talk * .05 + da * Math.abs(Math.sin(bar)) * .22, lerp(-9.9, -6.3, ss(a, 0, .5)) + (i ? .5 * sq : -.65 * sq - 2.4 * Math.sin(sw * Math.PI)));   // Tita Baby slips behind the others at the countdown, so Nanay is in the middle for the New Year
      q.N.rotation.set(0, b.look === 'duo' ? -.35 * walk * (1 - ss(a, .7, 1))  : i ? -.45 : lerp(-.45, .45, sw), sway * .09 * walk - si * sq * .07 + da * Math.sin(bar + i * Math.PI) * .07); q.N.rotation.y += da * Math.sin(bar / 2) * .3;
      const hip = s => V(s * 1.9, 1.2, 1.05), at = []; at[inn] = V(si * 1.3, 1.35, 1.5); at[1 - inn] = hip(-si).lerp(V(-si * 2, 2.6 + talk * .5, 1.5), talk ? 1 : 0);
      if (!i) for (const [j, s] of [[0, -1], [1, 1]]) at[j].lerp(V(s * 1.85, .9, -.3), Math.sin(sw * Math.PI));   // hands down while she squeezes past behind the others
      if (b.show && i) at[1] = V(2.35, 3.2 + Math.sin(t * 6) * .12, 1.1);
      if (b.flip && !i) at[1] = V(1.5, 4.5 + Math.sin(t * 5) * .3, .75);
      at[inn].lerp(i ? V(1.9, .95, .3) : V(-2.3, 2, -.6), sq);   // Baby stands behind with an arm around Girlie, who keeps hers down
      at[1 - inn].lerp(V(-si * (1.75 + Math.sin(t * 7 + i) * .15), 4, 1), sq);
      for (const [j, s] of [[0, -1], [1, 1]]) at[j].lerp(V(s * 1.7, 3.1 + Math.sin(bar + j * Math.PI) * .95, 1.35), da * ss(a, .6, .9));   // one arm up, one down, on the beat
      for (const [j, s] of [[0, -1], [1, 1]]) at[j].lerp(V(s * 1.9 + Math.sin(t * 11 + i) * .2, 4.9, .9), f);
      q.pose(t + i * 1.3, dt, { mood: b.tita === undefined ? .6 : .9, loud: talk, lean: .05 + sq * .04, turn: b.look === 'duo' ? 0 : i ? -.3 : lerp(-.3, .3, sw), tilt: -si * sq * .16, at, out: [0, 1].map(j => j === inn ? .6 * sq : lerp(.6, 0, Math.max(sq, talk && !da ? 1 : 0, f))), curl: [.45, .45].map(v => v * (1 - f)), twist: [.3, -.3] });
    });
  }
  function ending(dt, b, loud, go) {
    go('k', b.k, .5); go('gi', b.gi, 2.2); go('ba', A.gi > .5 ? b.ba : 0, 2.8);   // Girlie leads, Baby follows
    go('sq', b.sq, .6); go('da', b.dance || 0, .4); ladies(dt, b, loud); go('c', b.c, 1.8); go('sw', b.c, 3.2); go('f', b.f, .3); go('w', b.w, .8);
    ajar += ((b.tita !== undefined || ajar > .3 ? 1 : 0) - ajar) * (1 - Math.exp(-3 * dt));   // the curtain opens when the titas come and stays open
    const s = key('s'), cute = key('k'), w = key('w'), f = A.f * (1 - w), tall = THREE.MathUtils.clamp(1.15 - cam.aspect, 0, .65), her = b.who ? 0 : loud, hop = f * Math.abs(Math.sin(t * 6)) * .3;
    N.position.set(0, hop, -6.7); N.rotation.set(0, b.look === 'door' || b.look === 'duo' ? .5 : 0, 0);
    feast.tick(t, key('c'), b.tita); const lit = feast.paintSky(t, dt, b.f);
    if (b.f) { if (lit) { fill.color.set(lit.c); if ((pop -= 1) <= 0) { fx('boom'); pop = 2; } if (!calm) splash(new THREE.Vector3((Math.random() - .5) * 9, 5.5, -5 + Math.random() * 5), lit.c, 9, .45); } fill.color.lerp(new THREE.Color('#ffe9dc'), 1 - Math.exp(-3 * dt)); }
    feast.pile.visible = w > .01; feast.pile.position.set(0, 1.5 + w * .55 + Math.sin(t * 2.2) * .03, -5 + w * 1.1); feast.pile.rotation.z = Math.sin(t * 2.6) * .035;
    const plate = q => V(q * 1.18, .1, -.05).add(feast.pile.position).sub(N.position), mix = (a, c, k) => a.lerp(c, k);
    const l = reach(V(-1.95, 2.1 + her * .4, 1.5), s, her), r = V(1.62, .95, .5);
    mix(r, V(1.32, 3.95 + Math.sin(t * 3) * .03, 1.1), cute); mix(l, V(-2 + Math.sin(t * 12) * .2, 4.9, .9), f); mix(r, V(2 + Math.sin(t * 12) * .2, 4.9, .9), f); mix(l, plate(-1), w); mix(r, plate(1), w); arms[0].fast = arms[1].fast = w > .5; if (s > .01 && s < .99) arms[0].fast = true;
    // the spoon changes hands below the table, like the slipper; then the wrist goes wherever puts the bowl at her lips
    const sp = feast.spoon, held = sp.visible, bite = Math.sin(t * 5) * .04; if (arms[0].at.y < .15 || s > .3) sp.visible = !!b.e && s < .3;
    if (held !== !!b.e && s < .01) l.set(-1.9, -1.2, .6); else if (held) l.set(.02, 4.2 + bite, 1.62).sub(V(0, .16, 0).sub(FIST).applyQuaternion(sp.quaternion));
    pose(t, dt, { mood: A.m, loud: her, lean: .06 + her * .05 + w * .1, turn: b.look === 'door' ? .35 : 0, at: [l, r], out: [.3, .95 - w * .6 - cute * .3], drop: cute * .95, curl: [.25 + s * 1.05 + w * .3, .75 - f * .5 - w * .2 - cute * .15], twist: [.3 - s * .3 - w * 1.5, -1.3 + w * 2.5 + cute * .5], wink: cute * THREE.MathUtils.smoothstep(Math.sin(beatT * 2.6 - 1.1), .2, .6) });
    slipper(s, her, t);
    sp.rotation.set(-.5, .15, -.85); sp.position.copy(FIST).negate().applyQuaternion(sp.quaternion).add(arms[0].at).add(N.position); if (sp.visible) arms[0].hand.g.visible = false;
    strips.forEach((o, k) => { o.rotation.z = Math.sin(t * 2 + k) * .03; o.position.x = THREE.MathUtils.lerp(-2 + k * .4, k < 5 ? -2.05 + k * .1 : 2.05 - (10 - k) * .1, ajar); });
    near += ((b.look === 'nanay' ? b.w ? .45 : 1 : 0) - near) * (1 - Math.exp(-2.6 * dt));
    cam.position.set(Math.sin(t * .9) * .06, 4.9 + tall * .9 + Math.sin(t * 1.6) * .05 + (calm ? 0 : hop * .4) - near * tall * .6, 7.6 + tall * (3.4 + f * 8) - near * (5.2 + tall * 3)); want.set(...TO[b.look]); want.y += near * .45 - (b.look === 'table' && innerHeight < 500 ? .6 : 0); 
    side += ((b.look === 'duo' ? 1 : 0) - side) * (1 - Math.exp(-3 * dt)); { const D = Math.max(8.4, 7.4 / (2 * Math.tan(cam.fov * Math.PI / 360) * cam.aspect)) * (1 - .14 * key('sq')); cam.position.lerp(V(5.9, 4.5, D - 6.3), side); }   // far enough back to fit both of them, on any screen
    look.lerp(want, 1 - Math.exp(-4.5 * dt)); cam.lookAt(look); cam.updateMatrixWorld(); phone.visible = false;
  }
  return {
    root, cook: all => feast.cook(all),
    startEnding(perfect) { list = ENDING(perfect); fin = true; Object.assign(A, { p: 0, n: 1, d: 1, g: 1, s: 0, m: .7, ...CLEAR }); t = 0; look.set(0, 1, -3); root.visible = true; scene.add(root); tray.visible = false; slip.visible = false; feast.table.position.z = -3.9; feast.table.scale.setScalar(cam.aspect < 1.5 ? .7 : 1); feast.start(cam.aspect < 1.5); fill.intensity = 1.3; beat(0); },
    start() { list = BEATS; fin = false; scene.add(root); tray.visible = true; Object.assign(A, { p: 1, n: 0, d: 0, g: 0, s: 0, m: 0, ...CLEAR }); t = 0; look.set(0, 1.5, 1); root.visible = true; fill.intensity = 1.5; items = food(tray); slip.visible = false; beat(0); },
    stop() { root.removeFromParent(); root.visible = grip.visible = false; arms[0].hand.g.visible = true; near = 0; fill.intensity = 0; fill.color.set('#ffe9dc'); if (fin) feast.stop(); ajar = side = 0; for (const q of titas) q.N.visible = false; strips.forEach((o, k) => o.position.x = -2 + k * .4); slip.visible = false; items.forEach(o => o()); items = []; },
    next() { if (beatT > .35 && i < list.length) i + 1 < list.length ? beat(i + 1) : (i++, done()); },
    tick(dt) {
      if (!root.visible) return; t += dt; beatT += dt; const b = list[Math.min(i, list.length - 1)], mine = b.v === 's6' || b.who === 'You', loud = mine ? 0 : level();   // your own lines must not move her mouth
      if (beatT > len) this.next();
      const go = (k, v, sec) => A[k] += THREE.MathUtils.clamp(v - A[k], -dt / sec, dt / sec);
      go('p', b.p, .8); go('n', b.n, 1.5); go('d', A.n > .98 ? b.d : 0, .7); go('g', A.d > .98 ? b.g : 0, .9); go('s', b.s, .95); go('m', b.m, .25);
      if (fin) return ending(dt, b, loud, go);
      const n = key('n'), d = key('d'), g = key('g'), s = key('s'), walk = Math.min(1, n * 6, (1 - n) * 6), tall = THREE.MathUtils.clamp(1.15 - cam.aspect, 0, .65);
      N.position.set(12.5 * (1 - n), Math.abs(Math.sin(t * 7)) * .22 * walk, -6.7); N.rotation.set(0, -.7 * walk, Math.sin(t * 7) * .05 * walk);
      tray.position.set(N.position.x * (1 - d), THREE.MathUtils.lerp(1.75 + N.position.y, .02, d) + Math.sin(d * Math.PI) * .4, THREE.MathUtils.lerp(-4.35, -3.1, d) + g * 3.2); tray.rotation.y = .5 * n;
      // screen right goes to the hip, screen left talks and threatens
      const hold = g < .75, L = arms[0], R = arms[1]; L.fast = R.fast = hold; if (s > .01 && s < .99) L.fast = true;
      const side = q => { const v = V(q * 2.2, .22, -.3).add(tray.position).sub(N.position); v.z = Math.min(v.z, 3); return v; };
      pose(t, dt, { mood: A.m, loud, lean: .3 * d * (1 - g) + .06 * g + loud * .05, turn: .6 * walk, out: [hold ? .3 : .3, hold ? .3 : .95], curl: [hold ? .55 : .25 + s * 1.05, hold ? .55 : .75], twist: [hold ? -1.2 : .3 - s * .3, hold ? 1.2 : -1.3],
        at: hold ? [side(-1), side(1)] : [reach(V(-1.95, 2.1 + loud * .4, 1.5), s, loud), V(1.62, .95, .5)] });
      slipper(s, loud, t);
      strips.forEach((o, k) => o.rotation.z = Math.sin(t * 2 + k) * .02 + Math.max(0, 1 - Math.abs(A.n - .08) * 7) * .25 * (k < 5 ? 1 : -1));
      // your head
      near += ((b.look === 'nanay' && A.n > .9 && !mine ? 1 - .3 * s : 0) - near) * (1 - Math.exp(-2.6 * dt));   // step closer when she talks
      cam.position.set(Math.sin(t * .9) * .06, 4.1 + tall * .9 * (1 - near * .5) + near * .3 + Math.sin(t * 1.6) * .05, 7.6 + tall * 3.4 - near * (5.2 + tall * 3));
      b.look === 'phone' ? want.set(0, 1.6, 0) : b.look === 'food' ? want.set(0, 1.05, -3) : want.set(N.position.x * .62, 3.1 + near * .75, -6.4);
      look.lerp(want, 1 - Math.exp(-4.5 * dt)); cam.lookAt(look); cam.updateMatrixWorld();
      if (mine) want.y -= Math.max(0, Math.sin(beatT * 9)) * .7;   // you nod
      const ph = key('p'); phone.visible = ph > .01; phone.quaternion.copy(cam.quaternion); phone.position.set(.02, -.14 - (1 - ph) * 2.8 + Math.sin(t * 2) * .012, -2.15).applyQuaternion(cam.quaternion).add(cam.position); phone.rotateZ(-.05); phone.rotateX(-.12);
      thumb.rotation.z = Math.sin(t * 2.3) * .05 + Math.sin(t * 11) * .03 * (Math.sin(t * 2.3) > 0 ? 1 : 0);
    },
  };
}
