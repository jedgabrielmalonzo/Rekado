// The trailer's script. It plays the real game: every yield is one video frame.
// Words stay between 12% and 88% of the width: Facebook's full-screen view puts its buttons on the right edge.
import * as THREE from './three.min.js';
const R = window.REKADO, { S, aim, CAST } = R, F = 30;
const ui = document.createElement('div'); ui.id = 'tr'; ui.innerHTML = '<svg id="ptr" viewBox="0 0 24 24"><circle r="9" cx="5" cy="3"/><path d="M5 3v16l4.200-4 2.800 6 2.800-1.300-2.800-5.900H18z"/></svg><div id="cap"></div><div id="card"></div>'; document.body.append(ui);
document.head.insertAdjacentHTML('beforeend', `<style>
#tr{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:Londrina,sans-serif;color:#fff;text-align:center}
#cap{position:absolute;left:12%;right:12%;bottom:76px;font-size:37px;line-height:1.02;text-wrap:balance;-webkit-text-stroke:9px #2b1014;paint-order:stroke fill;filter:drop-shadow(0 4px 0 #0006)}
#cap i{font-style:normal;font-size:32px}#cap b{color:#ffd23a;font-weight:400}#cap>span{display:inline-block;animation:capin .28s cubic-bezier(.2,1.7,.4,1)}@keyframes capin{from{transform:scale(.6);opacity:0}}
#card{position:absolute;inset:0;display:none;background:repeating-conic-gradient(from 0deg at 50% 42%,#f9a61a 0 10deg,#ffc83a 10deg 20deg)}
#card.on{display:block}#card .lg{position:absolute;left:5%;width:90%;top:31%;filter:drop-shadow(0 9px 0 #0004);animation:slam .32s cubic-bezier(.2,1.4,.4,1)}
#card.fin .lg{top:4%}#card .n{position:absolute;left:50%;top:44%;width:210px;height:210px;margin-left:-105px;background:url(portrait.webp) 0 0/400% 100%;animation:capin .4s .25s backwards cubic-bezier(.2,1.7,.4,1)}
#card .n.big{top:12%;width:380px;height:380px;margin-left:-190px;background-position:33.33% 0}#card p{position:absolute;left:0;right:0;margin:0;-webkit-text-stroke:8px #2b1014;paint-order:stroke fill}#card .a{top:77%;font-size:41px;color:#ffd23a}#card .b{top:85.500%;font-size:24px}
#cap u{display:inline-block;text-decoration:none;background:#e5281f;color:#fff;border-radius:50%;width:1.15em;line-height:1.15em;margin-right:.15em}
#ptr{position:absolute;width:62px;height:62px;margin:-8px 0 0 -13px;overflow:visible;display:none}#ptr path{fill:#fff;stroke:#2b1014;stroke-width:1.6;stroke-linejoin:round}#ptr circle{fill:none;stroke:#ffd23a;stroke-width:3;opacity:0}#ptr.hit circle{animation:ring .3s}@keyframes ring{from{opacity:1;transform:scale(.3)}to{opacity:0;transform:scale(1.9)}}#ptr circle{transform-origin:5px 3px}
.mk{outline:4px solid #ffd23a!important;outline-offset:1px}#hp.mk{transform:scale(1.7);transform-origin:50% 100%;outline-width:3px;outline-offset:2px;box-shadow:0 0 0 7px #2b1014!important}
#skip,#btns,#spk,#end .row{display:none!important}body:has(#nsay.on) #say{visibility:hidden}
/* the 3:2 cut: it fills the top of a Facebook post that has pictures below it */
@media(min-aspect-ratio:1/1){#nanay b{padding-left:20px}#cap{bottom:80px;font-size:46px}#cap i{font-size:42px}#card .lg{left:18%;width:64%;top:23%}#card.fin .lg{left:6.5%;width:56%;top:14%}#card.fin .n{left:auto;right:6.5%;margin:0;top:15%;width:236px;height:236px}#card .n.big{top:4%;width:370px;height:370px;margin-left:-185px}#card .a{top:75%;font-size:50px}#card.fin .a{top:68%}#card .b{top:83%;font-size:29px}}</style>`);
const cap = t => document.getElementById('cap').innerHTML = t ? `<span>${t}</span>` : '';
const card = (h, c = '') => { const e = document.getElementById('card'); e.className = h ? 'on ' + c : ''; e.innerHTML = h || ''; };
const LOGO = '<img class="lg" src="logo.webp">';
const ff = (n, until) => { window.__ff = true; for (let i = 0; i < n * F && !until?.(); i++) R.step(1 / F); window.__ff = false; };   // skip ahead unseen and silent
function* wait(s, f) { for (let i = 0; i < Math.round(s * F); i++) { f?.(i / F); yield; } }
const glide = (x, z, k = .35) => { aim.x += (x - aim.x) * k; aim.z += (z - aim.z) * k; };
// jump straight to one ingredient, already in play
function round(lv, id, o = {}) { cap(); mark(); pointing = false; if (S.mode === 'story') R.home(); document.getElementById('bonus').classList.add('hide'); R.startGame(lv); S.i = S.cast.findIndex(c => c.id === id); S.pat = o.pat ?? 90; S.pts = o.pts ?? 0; S.timers = []; window.__ff = true; S.timers.push({ s: 0, f: () => {} }); R.intro(); window.__ff = false; ff(4, () => S.mode === 'play'); ff(.7); document.getElementById('pops').innerHTML = ''; document.getElementById('nsay').classList.remove('on'); }
const chase = (dx = 0, dz = 0) => { const t = R.real(); if (t) glide(t.pos.x + dx, t.pos.z + dz); };
function* swing(dx = 0) { yield* wait(.17, () => chase(dx)); R.chop(); yield* wait(.27); }
function* strike(hits = 1) { for (let i = 0; i < hits; i++) { const t = R.real(), hp = t?.hp; for (let n = 0; n < 4 && S.mode === 'play' && t.hp === hp; n++) { yield* wait(.2, () => { t.sta = .02; t.v.multiplyScalar(.5); chase(); }); while (t.air > 0 || t.y > .5) yield; aim.x = t.pos.x; aim.z = t.pos.z; R.chop(); yield* wait(.3, () => { if (t.hp === hp) t.sta = .02; }); } } }
function* frenzy(s) { let n = 0; yield* wait(s, () => { if (S.mode !== 'bonus') return; const L = R.pieces, p = L.length && L[(n * 7) % L.length].g.position; if (p) glide(p.x, p.z, .6); if (S.cd <= 0 && !S.swing) { R.chop(); n++; } }); }
// play the story line that comes right after the one holding these words
function after(words) { for (let i = 0; i < 20 && !document.getElementById('line').textContent.includes(words); i++) { ff(.4); window.__ff = true; R.story.next(); window.__ff = false; } ff(.4); R.story.next(); }

// let the story run on by itself up to this line
function* until(words, exact) { for (let i = 0; i < 6 * F; i++) { const t = document.getElementById('line').textContent; if (exact ? t === words : t.includes(words)) return; yield; } throw Error('never heard: ' + words); }
// ring one of the game's own bars, or none
const mark = sel => { document.querySelectorAll('.mk').forEach(e => e.classList.remove('mk')); if (sel) document.querySelector(sel).classList.add('mk'); };
// the mouse pointer, shown while the trailer explains the controls
let pointing = false; const ptr = document.getElementById('ptr'), P = aim.clone();
function pointer() { ptr.style.display = pointing && ['play', 'bonus'].includes(S.mode) ? 'block' : 'none'; P.copy(aim); P.y = .3; P.project(R.cam); ptr.style.left = (P.x + 1) * 50 + '%'; ptr.style.top = (1 - P.y) * 50 + '%'; const on = !!S.swing; if (on !== ptr.classList.contains('hit')) ptr.classList.toggle('hit', on); }
// one of Nanay's lines over the chopping, with its words on screen
const shout = (k, words) => { cap(`<i>“${words}”</i>`); window.__say(k); };

// push the camera in on the ingredient: z = 1 is the game's own view
let zoom = 1, z = 1, back = 1.2; const C = { x: innerWidth / 2, y: innerHeight / 2 };
function lens() { const W = innerWidth, H = innerHeight, t = R.real();
  // the wide cut steps back in the story scenes, so the words sit above everyone's heads and not on them
  if (S.mode === 'story' && W > H) { z = zoom = 1; R.cam.setViewOffset(W, H, W * (1 - back) / 2, H * (1 - back), W * back, H * back); return; }
  z += (zoom - z) * .16; if (zoom === 1 && z < 1.01) { z = 1; if (R.cam.view?.enabled) R.cam.clearViewOffset(); return; }
  R.cam.clearViewOffset(); if (t) { P.copy(t.pos); P.y = t.p.rest + .5; P.project(R.cam); C.x += ((P.x + 1) / 2 * W - C.x) * .2; C.y += ((1 - P.y) / 2 * H + 20 - C.y) * .2; }
  const w = W / z, h = H / z, lim = (v, m) => Math.max(0, Math.min(m, v)); R.cam.setViewOffset(W, H, lim(C.x - w / 2, W - w), lim(C.y - h / 2, H - h), w, h); }
// a line only the trailer has: her picture bounces while she talks, and said() waits for the end of it
let left = 0, nanay = false; const tell = (k, her = true) => { left = Math.ceil((window.__say(k) + .08) * F); nanay = her; };
function* said(f) { while (left > 0) { f?.(); yield; } }
const bounce = () => { left--; for (const e of document.querySelectorAll('#face,#card .n')) { e.style.transformOrigin = e.id ? '0 0' : ''; e.style.scale = nanay && left > 0 ? (e.id ? 1.04 : 1.02) + Math.abs(Math.sin(left * .42)) * (e.id ? .12 : .05) : ''; } };
const shoot = g => function* () { for (const _ of g()) { bounce(); lens(); pointer(); yield; } };
// not in the game: what the titas get to eat when you fail
let manok; function serveManok(on) {
  let table; R.scene.traverse(o => { if (o.children.some(c => Array.isArray(c.userData))) table = o; }); for (const c of table.children) if (c !== manok) c.visible = !on;
  if (!manok) { manok = new THREE.Group(); manok.userData = [[0, .75], [0, .75]]; const mat = (color, roughness) => new THREE.MeshStandardMaterial({ color, roughness, side: 2 }), skin = mat('#b4591a', .22), dark = mat('#7d3410', .3), bone = mat('#f4e6c8', .5), ball = new THREE.SphereGeometry(1, 32, 24);
    const put = (m, x, y, z, a, b, c, rz = 0, ry = 0) => { const o = new THREE.Mesh(ball, m); o.position.set(x, y, z); o.scale.set(a, b, c); o.rotation.set(0, ry, rz); o.castShadow = o.receiveShadow = true; manok.add(o); return o; };
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.35, .16, 48), mat('#fbf8f0', .15)); dish.position.y = .1; dish.receiveShadow = true; manok.add(dish);
    for (let i = 0; i < 9; i++) put(mat(i % 2 ? '#3f7d2a' : '#5a9c36', .6), Math.cos(i * .7) * 1.25, .2, Math.sin(i * .7) * 1.25, .5, .05, .24, 0, -i * .7);
    put(skin, 0, .85, 0, 1.12, .72, .82); put(skin, .5, 1.02, 0, .72, .58, .74); put(dark, .1, 1.5, 0, .55, .06, .3);
    for (const q of [-1, 1]) { put(skin, -.72, .72, q * .62, .62, .4, .36, .45, q * .3); put(bone, -1.38, .5, q * .8, .26, .09, .09, .45, q * .3); put(bone, -1.6, .4, q * .84, .12, .13, .13); put(dark, .62, .85, q * .82, .5, .2, .17, -.35, q * -.25); }
  }
  if (on) { table.add(manok); manok.position.set(0, 0, -.35); manok.rotation.y = .5; manok.scale.setScalar(1.35); } else manok.removeFromParent();
}
// stay on this story line for s seconds, however short the game thinks it is
function* hold(s) { const next = R.story.next; R.story.next = () => {}; yield* wait(s); R.story.next = next; }
const line = (who, words) => { document.getElementById('who').textContent = who; document.getElementById('line').textContent = words; };
export const film = shoot(tale), fail = shoot(flail), lesson = shoot(teach);
function* tale() {
  // 1. the errand, the deadline, the threat
  back = 1.07; R.startStory(); ff(.7, () => S.mode === 'story'); window.__say('s1'); yield* wait(2.75); back = 1.2;   // she is still waiting outside the picture, on the right
  after('Kumusta ang buhay'); yield* wait(2.65); after('Tadtarin mo'); yield* wait(3.35);
  // 2. how hard can it be
  round(0, 'BAWANG', { pat: 98 }); cap('Magtatadtad lang pala.<br><b>Madali lang \'yan.</b>'); tell('p1', false); yield* said(() => chase()); yield* swing(); cap(); yield* wait(.35, () => glide(aim.x, aim.z));
  cap('…ha?'); tell('p2', false); yield* wait(.45, () => chase()); yield* swing(); yield* wait(.1); cap('Bakit <b>umiiwas?!</b>'); tell('p3', false); yield* swing(); yield* swing(); yield* swing(); yield* said(() => chase());
  cap(); card(LOGO); window.__fx('slap'); yield* wait(.25); window.__fx('win'); yield* wait(1.35); card();
  yield* flail(); yield* teach();
  // 5. the titas get closer, the food gets worse, Nanay gets angrier
  round(1, 'SIBUYAS', { pts: 4210, pat: 78 }); S.cried = true; shout('d1', 'Paalis na raw si Tita Baby!'); R.real().dodges = 1; yield* wait(.5, () => chase()); yield* swing(); yield* wait(1.9, () => chase(.5)); document.body.classList.remove('cry');
  round(2, 'LUYA', { pts: 8120, pat: 57 }); shout('d2', 'Kasama pala si Tita Girlie!'); R.real().dodges = 1; yield* wait(.35, () => chase(1.6)); yield* swing(1.6); yield* wait(1.9, () => glide(1.5, 2.4, .1));
  round(3, 'SILI', { pts: 11330, pat: 52 }); shout('d3', 'Nasa kanto na sila!'); for (let i = 0; i < 6; i++) { R.real().sta = 1; yield* swing(); }
  round(4, 'BANGUS', { pts: 15480, pat: 32 }); cap('<i>“Nasa tapat na sila!”</i>'); tell('d4', false); yield* wait(.9, () => chase()); yield* strike(2); yield* said(() => chase()); cap('<b>Isa na lang!</b>'); tell('n7'); yield* wait(.5, () => { R.real().sta = .02; chase(); }); yield* strike(); cap(); yield* frenzy(1);
  // 6. they are here
  back = 1.36; R.home(); R.startEnding(); ff(.7, () => S.mode === 'story'); after('nakahain na'); yield* wait(1.6); after('panis na kayong'); yield* until('Tita naman'); yield* until('…', 1); yield* wait(1.9); R.story.next(); yield* wait(2.6);
  // 7. come and play
  R.home(); card(LOGO + '<div class="n"></div><p class="a">Laro na, anak!</p><p class="b">Libre, sa browser. Phone o computer.</p>', 'fin'); window.__fx('win'); yield* wait(.5); window.__say('win'); yield* wait(3.4);
}
function* flail() {
  // 3. what happens if you just flail
  round(0, 'BAWANG', { pat: 46, pts: 0 }); cap('Bawat sablay, bawas<br>sa <b>pasensya</b> ni Nanay.'); mark('#nanay .bar');
  const warn = (k, words) => { const n = document.getElementById('nsay'); n.textContent = words; n.classList.add('on'); tell(k); }; let told = 0;
  while (S.mode === 'play') { R.real().sta = 1; for (const _ of swing(.8)) { if (S.mode === 'play') S.pat -= 6 / F; if (told < 1 && S.pat < 31) { told = 1; warn('w2', 'Isa… Dalawa…'); } if (told < 2 && S.pat < 13 && left <= 0) { told = 2; warn('w3', 'ASAN NA TSINELAS KO?!'); cap('Pag <b>naubos</b>…'); } yield; } }
  mark(); while (S.slipT < 1) yield; cap(); yield* wait(.4);
  R.home(); R.startEnding(); ff(.7, () => S.mode === 'story'); serveManok(true); after('medyo maalat'); ff(.35); window.__say('lose'); line('Nanay', 'Hay naku! Lechon manok na lang!'); yield* hold(1.95);
  R.home(); R.startEnding(); ff(.7, () => S.mode === 'story'); after('panis na kayong'); ff(.9); window.__say('manok'); line('Tita Girlie', 'Ay! Lechon manok na naman?!'); yield* hold(2.7); serveManok(false); R.home();
  round(0, 'BAWANG', { pat: 0, pts: 0 }); ff(4, () => S.mode === 'end'); document.getElementById('flash').getAnimations().forEach(a => a.cancel()); cap('<b>Talo ka.</b> Ulit!'); window.__fx('sad'); yield* wait(1.7);
}
function* teach() {
  // 4. so this is how you do it
  R.home(); cap(); card('<div class="n big"></div><p class="a">Ganito kasi \'yan, anak.</p>'); yield* wait(.15); tell('n1'); yield* said(); card();
  round(0, 'KAMATIS', { pat: 59 }); pointing = true; R.real().sta = 1; cap('<u>1</u> <b>I-click o i-tap</b><br>para tumaga. Iiwas siya.'); tell('n2'); yield* wait(.75, () => chase()); for (let i = 0; i < 4; i++) yield* swing(); yield* said(() => chase());
  cap('<u>2</u> Bawat iwas,<br><b>nauubos ang lakas</b> niya.'); mark('#hp'); zoom = 1.6; tell('n3'); for (const sta of [.86, .76, .66, .57, .5, .42]) { R.real().sta = sta; yield* swing(); } yield* said(() => chase());
  cap('<u>3</u> Pula na? <b>TIRA!</b>'); tell('n4'); yield* wait(1, () => { R.real().sta = .2; chase(); }); yield* strike(); yield* said(); mark(); zoom = 1;
  cap('<u>4</u> <b>TADTARIN!</b><br>Bawat hiwa, puntos.'); tell('n5'); yield* frenzy(2.3); tell('n6'); yield* frenzy(.6);
  S.bonus = 0; pointing = false; yield; cap('Sa kaldero na!<br><b>Kalma</b> si Nanay.'); mark('#nanay .bar'); yield* wait(1.6); S.timers = []; yield* said(); mark();
}
