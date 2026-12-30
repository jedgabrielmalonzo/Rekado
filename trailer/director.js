// The trailer's script. It plays the real game: every yield is one video frame.
const R = window.REKADO, { S, aim, CAST } = R, F = 30;
const ui = document.createElement('div'); ui.id = 'tr'; ui.innerHTML = '<div id="cap"></div><div id="card"></div>'; document.body.append(ui);
document.head.insertAdjacentHTML('beforeend', `<style>
#tr{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:Londrina,sans-serif;color:#fff;text-align:center}
#cap{position:absolute;left:18px;right:18px;bottom:76px;font-size:45px;line-height:1.02;text-wrap:balance;-webkit-text-stroke:9px #2b1014;paint-order:stroke fill;filter:drop-shadow(0 4px 0 #0006)}
#cap i{font-style:normal;font-size:39px}#cap b{color:#ffd23a;font-weight:400}#cap>span{display:inline-block;animation:capin .28s cubic-bezier(.2,1.7,.4,1)}@keyframes capin{from{transform:scale(.6);opacity:0}}
#card{position:absolute;inset:0;display:none;background:repeating-conic-gradient(from 0deg at 50% 42%,#f9a61a 0 10deg,#ffc83a 10deg 20deg)}
#card.on{display:block}#card .lg{position:absolute;left:5%;width:90%;top:31%;filter:drop-shadow(0 9px 0 #0004);animation:slam .32s cubic-bezier(.2,1.4,.4,1)}
#card.fin .lg{top:4%}#card .n{position:absolute;left:50%;top:44%;width:210px;height:210px;margin-left:-105px;background:url(portrait.webp) 0 0/400% 100%;animation:capin .4s .25s backwards cubic-bezier(.2,1.7,.4,1)}
#card p{position:absolute;left:0;right:0;margin:0;-webkit-text-stroke:8px #2b1014;paint-order:stroke fill}#card .a{top:77%;font-size:50px;color:#ffd23a}#card .b{top:86.500%;font-size:27px}#card .c{top:92.500%;font-size:21px}
#skip,#btns,#spk{display:none!important}</style>`);
const cap = t => document.getElementById('cap').innerHTML = t ? `<span>${t}</span>` : '';
const card = (h, c = '') => { const e = document.getElementById('card'); e.className = h ? 'on ' + c : ''; e.innerHTML = h || ''; };
const LOGO = '<img class="lg" src="logo.webp">';
const ff = (n, until) => { window.__ff = true; for (let i = 0; i < n * F && !until?.(); i++) R.step(1 / F); window.__ff = false; };   // skip ahead unseen and silent
function* wait(s, f) { for (let i = 0; i < Math.round(s * F); i++) { f?.(i / F); yield; } }
const glide = (x, z, k = .35) => { aim.x += (x - aim.x) * k; aim.z += (z - aim.z) * k; };
// jump straight to one ingredient, already in play
function round(lv, id, o = {}) { cap(); if (S.mode === 'story') R.home(); document.getElementById('bonus').classList.add('hide'); R.startGame(lv); S.i = S.cast.findIndex(c => c.id === id); S.pat = o.pat ?? 90; S.pts = o.pts ?? 0; S.timers = []; window.__ff = true; S.timers.push({ s: 0, f: () => {} }); R.intro(); window.__ff = false; ff(4, () => S.mode === 'play'); ff(.7); document.getElementById('pops').innerHTML = ''; document.getElementById('nsay').classList.remove('on'); }
const chase = (dx = 0, dz = 0) => { const t = R.real(); if (t) glide(t.pos.x + dx, t.pos.z + dz); };
function* swing(dx = 0) { yield* wait(.17, () => chase(dx)); R.chop(); yield* wait(.27); }
function* strike(hits = 1) { for (let i = 0; i < hits; i++) { const t = R.real(), hp = t?.hp; for (let n = 0; n < 4 && S.mode === 'play' && t.hp === hp; n++) { yield* wait(.2, () => { t.sta = .02; t.v.multiplyScalar(.5); chase(); }); while (t.air > 0 || t.y > .5) yield; aim.x = t.pos.x; aim.z = t.pos.z; R.chop(); yield* wait(.3, () => { if (t.hp === hp) t.sta = .02; }); } } }
function* frenzy(s) { let n = 0; yield* wait(s, () => { if (S.mode !== 'bonus') return; const L = R.pieces, p = L.length && L[(n * 7) % L.length].g.position; if (p) glide(p.x, p.z, .6); if (S.cd <= 0 && !S.swing) { R.chop(); n++; } }); }
// play the story line that comes right after the one holding these words
function after(words) { for (let i = 0; i < 20 && !document.getElementById('line').textContent.includes(words); i++) { ff(.4); window.__ff = true; R.story.next(); window.__ff = false; } ff(.4); R.story.next(); }

// let the story run on by itself up to this line
function* until(words, exact) { for (let i = 0; i < 6 * F; i++) { const t = document.getElementById('line').textContent; if (exact ? t === words : t.includes(words)) return; yield; } throw Error('never heard: ' + words); }
// one of Nanay's lines over the chopping, with its words on screen
const shout = (k, words) => { cap(`<i>“${words}”</i>`); window.__say(k); };

export function* film() {
  // 1. the errand, the deadline, the threat
  R.startStory(); ff(.7, () => S.mode === 'story'); window.__say('s1'); yield* wait(2.65);
  after('Kumusta ang buhay'); yield* wait(2.45); after('Tadtarin mo'); yield* wait(3.35);
  // 2. how hard can it be
  round(0, 'BAWANG', { pat: 98 }); cap('Magtatadtad lang pala.<br><b>Madali lang \'yan.</b>'); yield* wait(1.3, () => chase()); yield* swing(); cap(); yield* wait(.75, () => glide(aim.x, aim.z));
  cap('…ha?'); yield* wait(.45, () => chase()); yield* swing(); yield* wait(.15); cap('Bakit <b>umiiwas?!</b>'); yield* swing(); yield* swing(); yield* swing(); yield* wait(.2);
  cap(); card(LOGO); window.__fx('slap'); yield* wait(.25); window.__fx('win'); yield* wait(1.35); card();
  // 3. the trick to it
  round(0, 'BAWANG', { pat: 90 }); R.real().sta = .6; cap('Mabilis sila…'); yield* swing(); R.real().sta = .5; yield* swing();
  cap('…pero <b>napapagod</b> din.'); yield* wait(1.1, () => { const t = R.real(); t.sta = Math.max(.04, t.sta - .03); chase(); }); yield* strike(); cap('<b>TADTAD!</b>'); yield* frenzy(2.4);
  // 4. the titas get closer, the food gets worse, Nanay gets angrier
  round(1, 'SIBUYAS', { pts: 4210, pat: 78 }); S.cried = true; shout('d1', 'Paalis na raw si Tita Baby!'); R.real().dodges = 1; yield* wait(.5, () => chase()); yield* swing(); yield* wait(1.9, () => chase(.5)); document.body.classList.remove('cry');
  round(2, 'LUYA', { pts: 8120, pat: 57 }); shout('d2', 'Kasama pala si Tita Girlie!'); R.real().dodges = 1; yield* wait(.35, () => chase(1.6)); yield* swing(1.6); yield* wait(1.9, () => glide(1.5, 2.4, .1));
  round(3, 'SILI', { pts: 11330, pat: 45 }); shout('d3', 'Nasa kanto na sila!'); for (let i = 0; i < 6; i++) { R.real().sta = 1; yield* swing(); }
  round(4, 'BANGUS', { pts: 15480, pat: 32 }); shout('d4', 'Nasa tapat na sila!'); yield* wait(.9, () => chase()); yield* strike(2); cap('<b>Isa na lang!</b>'); yield* wait(.5, () => { R.real().sta = .02; chase(); }); yield* strike(); cap(); yield* frenzy(1);
  // 5. they are here
  R.home(); R.startEnding(); ff(.7, () => S.mode === 'story'); after('nakahain na'); yield* wait(1.6); after('panis na kayong'); yield* until('Tita naman'); yield* until('…', 1); yield* wait(1.9); R.story.next(); yield* wait(2.6);
  // 6. and if you were too slow
  round(4, 'SILI', { pts: 13230, pat: 16.4 }); cap('Eh kung <b>hindi</b> ka umabot?'); for (let i = 0; i < 4; i++) if (S.mode === 'play') { R.real().sta = 1; yield* swing(.9); }
  if (S.mode === 'play') S.pat = 0; for (let i = 0; i < 60 && R.S.slipT === undefined; i++) yield; yield* wait(.2); cap(); while (S.slipT < 1) yield; yield* wait(.4);
  // 7. come and play
  R.home(); document.getElementById('flash').getAnimations().forEach(a => a.cancel()); card(LOGO + '<div class="n"></div><p class="a">Laro na, anak!</p><p class="b">Libre, sa browser. Phone o computer.</p><p class="c">#appbuildersphgamejam2026</p>', 'fin'); window.__fx('win'); yield* wait(.5); window.__say('win'); yield* wait(4.3);
}
