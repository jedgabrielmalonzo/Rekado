// Effects and music are synthesized; the voices are recordings packed into voice.js.
import { VOICE } from './voice.js';
let ears, talking, clips = {}, ac, out, noise, music, timer, step = 0, next = 0;
export const snd = { muted: false, hot: false, story: 0, vol: { music: 1, fx: 1, voice: 1 } };
const bus = {};   // one volume knob each for music, effects and voices
export function volume(k, v) { snd.vol[k] = v; if (bus[k]) bus[k].gain.value = v * v; }   // squared, so half way sounds half as loud
export function initSound() {
  if (ac) { ac.resume(); return; }
  if (navigator.audioSession) navigator.audioSession.type = 'playback';   // iPhone: play even when the phone is on silent, as videos do
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  ac.onstatechange = () => snd.wake?.();
  out = ac.createGain(); out.gain.value = snd.muted ? 0 : .8;
  out.connect(ac.createDynamicsCompressor()).connect(ac.destination);
  for (const k in snd.vol) { bus[k] = ac.createGain(); bus[k].connect(out); volume(k, snd.vol[k]); }
  music = ac.createGain(); music.gain.value = .3; music.connect(bus.music);
  noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  ears = ac.createAnalyser(); ears.fftSize = 512;
  (async () => { for (const k in VOICE) await load(k); })();   // one after the other, so the first click does not stall
  next = ac.currentTime + .1; timer = setInterval(beat, 60);
}
function load(k) { if (k in clips) return; clips[k] = null; return ac.decodeAudioData(Uint8Array.from(atob(VOICE[k].d), c => c.charCodeAt(0)).buffer).then(b => clips[k] = b, () => {}); }
export function mute(m) { snd.muted = m; if (out) out.gain.value = m ? 0 : .8; }
// says a line and returns how long it takes; the music steps back while someone talks
export function speak(k) {
  const guess = VOICE[k].s || VOICE[k].d.length * .75 / 6000; if (!ac) return guess; load(k);
  hush(); const s = talking = ac.createBufferSource(), go = () => { if (talking !== s) return; s.buffer = clips[k]; s.connect(ears); s.connect(k === 'song' ? bus.music : bus.voice); s.start();   // ears only listens, it moves the lips
    music.gain.setTargetAtTime(snd.story || .12, ac.currentTime, .05); s.onended = () => talking === s && hush(); };
  let tries = 0; const wait = () => clips[k] ? go() : ++tries < 20 && setTimeout(wait, 50); wait(); return guess;
}
export function hush() { try { talking?.stop(); } catch {} talking = null; if (music) music.gain.setTargetAtTime(snd.story || .3, ac.currentTime, .15); }
const wave = new Float32Array(512);
export function level() { if (!talking || !ears) return 0; ears.getFloatTimeDomainData(wave); let s = 0; for (const v of wave) s += v * v; return Math.min(1, Math.sqrt(s / 512) * 4); }
export const awake = () => ac?.state === 'running';   // false while the browser still keeps the page silent
export const suspend = s => ac && (s ? ac.suspend() : ac.resume());
function tone(f, f2, len, vol, type = 'sine', at = ac.currentTime, to = bus.fx) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), at + len);
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  o.connect(g).connect(to); o.start(at); o.stop(at + len);
}
function hiss(freq, len, vol, type = 'bandpass', at = ac.currentTime, to = bus.fx, q = 1) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.001, at + len);
  s.connect(f).connect(g).connect(to); s.start(at, Math.random() * .5, len);
}
const r = (a, b) => a + Math.random() * (b - a);
const FX = {
  swing: () => hiss(1800, .12, .25),
  miss: () => { tone(r(170, 210), 60, .14, .8); hiss(900, .07, .5); },
  hit: () => { tone(150, 40, .22, 1); hiss(2600, .16, .7); hiss(700, .3, .5); },
  cut: () => { tone(r(180, 260), 70, .1, .6); hiss(r(2200, 3600), .09, .5); },
  dodge: () => tone(r(420, 560), r(900, 1200), .13, .22, 'triangle'),
  taunt: () => { const f = r(300, 520); for (let i = 0; i < 4; i++) tone(f * r(.8, 1.4), f * r(.8, 1.4), .07, .14, 'square', ac.currentTime + i * .08); },
  tears: () => { const t = ac.currentTime; hiss(3400, .45, .5, 'highpass');                                          // sting, sniff sniff, whimper
    [.35, .62].forEach(d => hiss(1500, .17, .9, 'bandpass', t + d, bus.fx, 2)); [.85, 1.12, 1.36].forEach((d, i) => tone(660 - i * 70, 470 - i * 60, .22, .22, 'triangle', t + d)); },
  knock: () => [0, .28, .56].forEach(d => { const t = ac.currentTime + d; tone(210, 90, .09, 1.1, 'sine', t); hiss(1100, .05, .8, 'bandpass', t); }),
  boom: () => { const t = ac.currentTime; tone(r(90, 130), 34, .4, .5, 'sine', t); hiss(r(500, 900), .45, .35, 'lowpass', t); for (let i = 0; i < 6; i++) hiss(r(3500, 6500), .04, .16, 'highpass', t + .22 + i * r(.03, .07)); },
  horn: () => [[0, 311, .35], [.42, 311, .3], [.8, 392, 1.1]].forEach(([d, f, l]) => { const t = ac.currentTime + d; tone(f, f * 1.02, l, .13, 'sawtooth', t); tone(f * 1.26, f * 1.24, l, .09, 'sawtooth', t); }),   // torotot
  glass: () => { hiss(5200, .3, .7); hiss(2600, .12, .6); for (let i = 0; i < 7; i++) tone(r(2400, 5600), r(1900, 4200), r(.06, .2), .13, 'triangle', ac.currentTime + i * r(.015, .05)); },
  clay: () => { tone(170, 55, .18, .9); hiss(900, .2, .9); hiss(2400, .08, .6); for (let i = 0; i < 6; i++) tone(r(420, 900), r(240, 480), r(.05, .12), .2, 'triangle', ac.currentTime + .02 + i * r(.015, .05)); },
  poof: () => hiss(500, .35, .6, 'lowpass'),
  bonk: () => { const f = r(250, 340), t = ac.currentTime; tone(f, f * .5, .1, .34, 'sine', t); tone(f * 2.6, f * 1.6, .05, .1, 'triangle', t); hiss(1200, .04, .2, 'bandpass', t); tone(f * .8, f * 1.7, .18, .1, 'triangle', t + .06); },   // a knock, then a little boing
  plop: () => tone(r(260, 420), r(700, 900), .1, .3),
  sad: () => [392, 370, 349, 262].forEach((f, i) => tone(f, f * .97, i > 2 ? .8 : .28, .3, 'sawtooth', ac.currentTime + i * .3)),
  slap: () => { hiss(1500, .25, 1.4); tone(120, 35, .35, 1.2); },
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, .22, .25, 'square', ac.currentTime + i * .12)),
};
export const fx = n => ac && ac.state === 'running' && FX[n]();
// "Bahay Kubo", the traditional folk song that lists the vegetables around a nipa hut, played like a small rondalla:
// bandurria tremolo on the tune, guitar bass and strum in 3/4. One token = one note: name + length in eighths.
const TUNE = 'G2 c4 d2 B4 G2 A4 c2 G4 E1 F1 G2 A2 G2 F4 B1 c1 d2 e2 d2 c4 G1 G1 c4 d1 c1 B4 d1 c1 A1 A1 B2 A2 G4 G2 A4 A2 B3 A1 G2 c6 c4 G2 c3 d1 c2 B4 G2 A2 A1 B1 A2 G4 E1 F1 G2 A2 G2 F4 B1 c1 d2 e2 d2 c3 G1 G2 c3 d1 c2 B4 B2 A2 A2 B2 G4 G1 G1 A2 A2 A2 B2 B2 B2 B1 B1 A2 B2 c6 c4'.split(' ');
const CHORDS = 'C G F C C G G C C G F C F G C C C G F C C G G C C G F C F G G C C'.split(' ');
const PITCH = { E: 64, F: 65, G: 67, A: 69, B: 71, c: 72, d: 74, e: 76 }, CHORD = { C: [48, 60, 64, 67], G: [43, 59, 62, 65], F: [41, 57, 60, 65] }, hz = m => 440 * 2 ** ((m - 69) / 12);
export const NOTES = []; { let at = -2; for (const t of TUNE) { NOTES.push({ at, m: PITCH[t[0]], len: +t[1] }); at += +t[1]; } }
const BARS = CHORDS.length, strings = {};
function pluck(m, vol, at, bright = .5, len = 1) { // Karplus-Strong string, one buffer per pitch
  const N = Math.round(ac.sampleRate / hz(m)), key = m + '/' + bright;
  if (!strings[key]) { const b = strings[key] = ac.createBuffer(1, ac.sampleRate * 1.1 | 0, ac.sampleRate), d = b.getChannelData(0); let p = 0;
    for (let i = 0; i < d.length; i++) { if (i < N) { p += (Math.random() * 2 - 1 - p) * bright; d[i] = p + .5 * Math.sin(6.2832 * i / N); } else d[i] = (d[i - N] + (d[i - N - 1] || 0)) * .4985; }
    let e = 0; for (let i = N; i < 9000; i++) e += d[i] * d[i]; e = .16 / Math.sqrt(e / (9000 - N)); for (let i = 0; i < d.length; i++) d[i] *= e; }   // every string equally loud
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = strings[key]; s.playbackRate.value = hz(m) * (N + .5) / ac.sampleRate; g.gain.setValueAtTime(vol, at); g.gain.setTargetAtTime(0, at + len, .03); s.connect(g).connect(music); s.start(at); s.stop(at + len + .2);
}
function beat() {
  if (ac.state !== 'running') return;
  if (next < ac.currentTime) next = ac.currentTime + .02;
  while (next < ac.currentTime + .18) {
    const len = 30 / (snd.hot ? 196 : 150), loop = BARS * 6, s = step % loop, bar = s / 6 | 0, e = s % 6, ch = CHORD[CHORDS[bar]], second = (step / loop | 0) % 2;
    if (e === 0) pluck(ch[0] + (bar % 2 && ch[0] > 45 ? -5 : 0), 1.1, next, .3);
    if (e === 2 || e === 4) ch.slice(1).forEach((m, i) => pluck(m, .3, next + i * .012, .5, len * .8));
    hiss(6500, .04, e % 2 ? .1 : .2, 'highpass', next, music); if (snd.hot && e % 2 === 0) tone(e ? 190 : 130, 50, .1, .6, 'sine', next, music);
    for (const n of NOTES) if (((n.at + loop) % loop) === s) { const up = snd.hot ? 12 : 0, hits = n.len > 1 ? n.len * 2 : 1;   // long notes shimmer, the bandurria way
      for (let i = 0; i < hits; i++) { pluck(n.m + up, i ? .7 : 1.2, next + i * len / 2, .85, i < hits - 1 ? len / 2 : len * .7); if (second && n.m > 65) pluck(n.m - (n.m === 72 || n.m === 67 ? 5 : 4) + up, i ? .2 : .35, next + i * len / 2, .7, len / 2); } }
    next += len; step++;
  }
}
