// The trailer's script. It plays the real game: every yield is one video frame.
const R = window.REKADO, { S, aim, CAST } = R, F = 30;
const ui = document.createElement('div'); ui.id = 'tr'; ui.innerHTML = '<div id="cap"></div><div id="card"></div>'; document.body.append(ui);
document.head.insertAdjacentHTML('beforeend', `<style>
#tr{position:fixed;inset:0;z-index:99;pointer-events:none;font-family:Londrina,sans-serif;color:#fff;text-align:center}
#cap{position:absolute;left:18px;right:18px;bottom:76px;font-size:45px;line-height:1.02;text-wrap:balance;-webkit-text-stroke:9px #2b1014;paint-order:stroke fill;filter:drop-shadow(0 4px 0 #0006)}
#cap b{color:#ffd23a;font-weight:400}#cap>span{display:inline-block;animation:capin .28s cubic-bezier(.2,1.7,.4,1)}@keyframes capin{from{transform:scale(.6);opacity:0}}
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
function round(lv, id, o = {}) { cap(); document.getElementById('bonus').classList.add('hide'); R.startGame(lv); S.i = S.cast.findIndex(c => c.id === id); S.pat = o.pat ?? 90; S.pts = o.pts ?? 0; S.timers = []; window.__ff = true; S.timers.push({ s: 0, f: () => {} }); R.intro(); window.__ff = false; ff(4, () => S.mode === 'play'); ff(.7); document.getElementById('pops').innerHTML = ''; }
const chase = (dx = 0, dz = 0) => { const t = R.real(); if (t) glide(t.pos.x + dx, t.pos.z + dz); };
function* swing(dx = 0) { yield* wait(.17, () => chase(dx)); R.chop(); yield* wait(.27); }
function* strike(hits = 1) { for (let i = 0; i < hits; i++) { const t = R.real(), hp = t?.hp; for (let n = 0; n < 4 && S.mode === 'play' && t.hp === hp; n++) { yield* wait(.2, () => { t.sta = .02; t.v.multiplyScalar(.5); chase(); }); while (t.air > 0 || t.y > .5) yield; aim.x = t.pos.x; aim.z = t.pos.z; R.chop(); yield* wait(.3, () => { if (t.hp === hp) t.sta = .02; }); } } }
function* frenzy(s) { let n = 0; yield* wait(s, () => { if (S.mode !== 'bonus') return; const L = R.pieces, p = L.length && L[(n * 7) % L.length].g.position; if (p) glide(p.x, p.z, .6); if (S.cd <= 0 && !S.swing) { R.chop(); n++; } }); }
function beats(n) { for (let i = 0; i < n; i++) { ff(.5); window.__ff = i < n - 1; R.story.next(); window.__ff = false; } }

export function* film() {
  // 1. the joke
  round(0, 'BAWANG'); cap('Inutusan ka ni Nanay<br>magtadtad ng <b>bawang</b>.'); document.querySelector('#cap>span').style.animation = 'none';   // the first frame is the thumbnail
  yield* wait(.5, () => chase()); yield* swing(); yield* wait(.25, () => chase()); yield* swing(); yield* wait(.45, () => chase());
  cap('Kaso, <b>umiiwas</b><br>ang bawang.'); yield* swing(); yield* swing(); yield* swing(); yield* wait(.3, () => chase());
  // 2. the threat
  cap(); R.home(); R.startStory(); ff(.7, () => S.mode === 'story'); beats(4); yield* wait(3.35);
  // 3. the name
  R.home(); card(LOGO); window.__fx('slap'); yield* wait(.3); window.__fx('win'); yield* wait(1.5); card();
  // 4. how to play
  round(0, 'KAMATIS', { pts: 1290 }); cap('<b>I-click</b> para tumaga.'); yield* wait(.4, () => chase()); yield* swing(); yield* swing(); yield* swing();
  cap('<b>Pagurin</b> mo muna.'); for (let i = 0; i < 5; i++) { const t = R.real(); if (t) t.sta = [.85, .75, .66, .58, .52][i]; yield* swing(); }
  cap('Hinihingal na? <b>TIRA!</b>'); yield* wait(.5, () => { R.real().sta = .05; chase(); }); yield* strike(); yield* wait(.25);
  cap('<b>Tadtad time!</b>'); yield* frenzy(3.2);
  // 5. everyone has a trick
  round(1, 'SIBUYAS', { pts: 4210, pat: 82 }); cap('<b>Sibuyas:</b> paiiyakin ka.'); R.real().dodges = 1; R.real().sta = 1; yield* wait(.15, () => chase()); yield* swing(); yield* wait(1.5, () => chase(.5)); document.body.classList.remove('cry');
  round(2, 'LUYA', { pts: 5120, pat: 88 }); cap('<b>Luya:</b> alin ang totoo?'); R.real().dodges = 1; yield* wait(.15, () => chase(1.6)); yield* swing(1.6); yield* wait(1.7, () => glide(1.5, 2.4, .1));
  round(3, 'SILI', { pts: 6330, pat: 85 }); cap('<b>Sili:</b> ang bilis!'); for (let i = 0; i < 4; i++) { R.real().sta = 1; yield* swing(); } yield* wait(.15);
  round(4, 'BANGUS', { pts: 9480, pat: 96 }); cap('<b>Bangus:</b> boss.<br>Tatlong tama \'yan.'); yield* wait(.4, () => chase()); yield* strike(3); yield* frenzy(1.3);
  // 6. out of patience
  round(4, 'SILI', { pts: 8230, pat: 16.4 }); cap('Pag naubos ang<br><b>pasensya</b> ni Nanay…'); for (let i = 0; i < 4; i++) { if (S.mode === 'play') { R.real().sta = 1; yield* swing(.9); } } if (S.mode === 'play') S.pat = 0; yield* wait(.5); cap(); yield* wait(3.1);
  // 7. company
  R.home(); R.startEnding(); ff(.7, () => S.mode === 'story'); beats(6); ff(1.5); beats(1); cap('Tapusin ang <b>5 ulam</b><br>bago mag-Media Noche.'); yield* wait(3.75);
  // 8. come and play
  R.home(); card(LOGO + '<div class="n"></div><p class="a">Laro na, anak!</p><p class="b">Libre, sa browser. Phone o computer.</p><p class="c">#appbuildersphgamejam2026</p>', 'fin'); window.__fx('win'); yield* wait(.5); window.__say('win'); yield* wait(4.3);
}
