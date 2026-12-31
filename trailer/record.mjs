// Films director.js by playing the real game one frame at a time, picture and sound in step.
// node record.mjs out.mp4            needs Chrome, ffmpeg and puppeteer-core (set PUPPETEER to its folder if it is not installed here)
// PREVIEW=15 node record.mjs dir     only every 15th frame, as pictures in dir. PART=fail or PART=lesson: just that part. TALL=1: the 4:5 cut instead of the 3:2 one
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { createRequire } from 'node:module';
const here = import.meta.dirname, GAME = process.env.GAME || path.join(here, '../rekado'), out = process.argv[2] || 'trailer.mp4', every = +process.env.PREVIEW || 1, JOBS = +process.env.JOBS || 4, [W, H] = process.env.TALL ? [540, 675] : [810, 540], F = 30;
const puppeteer = createRequire(import.meta.url)(process.env.PUPPETEER || 'puppeteer-core');
const swap = (s, pairs) => pairs.reduce((s, [a, b]) => { if (!s.includes(a)) throw Error('the game changed, cannot find: ' + a); return s.replace(a, () => b); }, s);
const PATCH = {
  'sound.js': s => swap(s, [
    ['new (window.AudioContext || window.webkitAudioContext)()', 'window.__ac()'], ['talking?.stop()', 'talking?.stop(ac.currentTime)'], ['s.start();', 's.start(s.at = ac.currentTime);'],
    ['s.onended = () => talking === s && hush();', 'setTimeout(() => talking === s && hush(), s.buffer.duration * 1000);'],
    ['ears.getFloatTimeDomainData(wave);', '{ const d = talking.buffer?.getChannelData(0), o = (ac.currentTime - talking.at) * ac.sampleRate | 0; for (let i = 0; i < 512; i++) wave[i] = d?.[o + i] || 0; }'],
    ['if (!ac) return guess;', 'if (!ac || window.__ff) return guess;'], ['fx = n => ac &&', 'fx = window.__fx = n => ac && !window.__ff &&']]) + '\nwindow.__say = speak; window.__load = async (k, url) => { clips[k] = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); VOICE[k] = { s: clips[k].duration, d: "" }; };\nwindow.__clips = () => Object.keys(VOICE).every(k => clips[k]);',
  'game.js': s => swap(s, [['window.REKADO = {', 'window.REKADO = { pieces, intro,']]),
};
const server = http.createServer((q, r) => { const n = decodeURIComponent(q.url.split('?')[0].slice(1)) || 'index.html', f = /^(director\.js|tita-manok\.mp3|(teach|player)\d\.mp3)$/.test(n) ? path.join(here, n) : path.join(GAME, n); if (!fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'content-type': { js: 'text/javascript', html: 'text/html' }[n.split('.').pop()] || 'application/octet-stream' }); r.end(PATCH[n] ? PATCH[n](fs.readFileSync(f, 'utf8')) : fs.readFileSync(f)); }).listen(0);
const url = `http://localhost:${server.address().port}/`;
function clock(F) {   // the page's time only moves when we say so
  let now = 0, id = 1, seed = 7; const raf = new Map(), timers = new Map(), seen = new WeakMap();
  Math.random = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  performance.now = () => now; Date.now = () => 1.8e12 + now; window.requestAnimationFrame = f => (raf.set(++id, f), id); window.cancelAnimationFrame = i => raf.delete(i);
  window.setTimeout = (f, d = 0, ...a) => (timers.set(++id, { at: now + d, f: () => f(...a) }), id); window.setInterval = (f, d) => (timers.set(++id, { at: now + d, f, d }), id); window.clearTimeout = window.clearInterval = i => timers.delete(i);
  window.__ac = () => { const ac = window.__audio = new OfflineAudioContext(2, 48000 * 78, 48000), t0 = now, p = (k, d) => Object.defineProperty(ac, k, d); p('currentTime', { get: () => (now - window.__t0) / 1000 }); p('state', { get: () => 'running' }); ac.resume = ac.suspend = () => Promise.resolve(); window.__t0 = t0; return ac; };
  const tick = ms => { now += ms; for (const [i, t] of [...timers]) if (timers.has(i)) while (t.at <= now) { if (t.d) t.at += t.d; else timers.delete(i); t.f(); if (!t.d) break; } const L = [...raf.values()]; raf.clear(); L.forEach(f => f(now)); };
  window.__tick = () => { tick(500 / F); tick(500 / F); for (const a of document.getAnimations()) { const at = seen.has(a) ? seen.get(a) + 1000 / F : 0; if (at < 0) continue; const end = a.effect.getComputedTiming().endTime; if (at >= end) { seen.set(a, -1e9); a.finish(); } else { a.pause(); a.currentTime = at; seen.set(a, at); } } };
}
const dir = every > 1 ? out : fs.mkdtempSync(path.join(process.env.TEMP || '/tmp', 'trailer-')); fs.mkdirSync(dir, { recursive: true });
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
async function job(j) {
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 120000, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio', '--hide-scrollbars'] }), p = await b.newPage();
  p.on('pageerror', e => console.error('page error', e.message ?? e)); p.on('console', m => m.type() === 'error' && console.error('console', m.text()));
  await p.setViewport({ width: W, height: H, deviceScaleFactor: 2, hasTouch: false }); await p.evaluateOnNewDocument(clock, F); await p.goto(url, { waitUntil: 'networkidle0' });
  await p.evaluate(async part => { const m = new MessageChannel(), nap = () => new Promise(r => { m.port1.onmessage = r; m.port2.postMessage(0); }); window.__fx; const { initSound } = await import('./sound.js'); initSound(); while (!window.__clips()) await nap(); await window.__load('manok', 'tita-manok.mp3'); for (let i = 1; i < 8; i++) await window.__load('n' + i, `teach${i}.mp3`); for (let i = 1; i < 4; i++) await window.__load('p' + i, `player${i}.mp3`); await document.fonts.ready; await Promise.all(['logo.webp', 'portrait.webp', 'moods.png', 'icons.png'].map(s => { const i = new Image(); i.src = s; return i.decode(); })); for (let i = 0; i < 3; i++) window.__tick(); window.__film = (await import('./director.js'))[part](); }, process.env.PART || 'film');
  let n = 0; const marks = [];
  for (; ; n++) { if (n > 77 * F) throw Error('the film never ends');
    const r = await p.evaluate(() => { const c0 = document.getElementById('cap').textContent; const d = window.__film.next().done; if (!d) window.__tick(); return { d, c: document.getElementById('cap').textContent !== c0 ? document.getElementById('cap').textContent : '', m: window.REKADO.S.mode }; });
    if (r.d) break; if (!j && r.c) marks.push((n / F).toFixed(2) + ' ' + r.c);
    const mine = every > 1 ? n % every === 0 && (n / every) % JOBS === j : Math.floor(n / 45) % JOBS === j;
    if (mine) await p.screenshot({ path: path.join(dir, String(n).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
  }
  if (!j) { console.log(marks.join('\n')); const wav = await p.evaluate(async n => { const b = await window.__audio.startRendering(), len = Math.min(b.length, n), o = new Float32Array(len * 2), L = b.getChannelData(0), Q = b.getChannelData(1); for (let i = 0; i < len; i++) { o[i * 2] = L[i]; o[i * 2 + 1] = Q[i]; } const u = new Uint8Array(o.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); }, Math.round(n / F * 48000)); fs.writeFileSync(path.join(dir, 'sound.f32'), Buffer.from(wav, 'base64')); }
  await b.close(); return n;
}
try {
  const n = (await Promise.all(Array.from({ length: JOBS }, (_, j) => job(j))))[0]; console.log(n, 'frames', (n / F).toFixed(1) + 's', dir);
  if (every === 1) { const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-framerate', F, '-i', path.join(dir, '%05d.jpg'), '-f', 'f32le', '-ar', 48000, '-ac', 2, '-i', path.join(dir, 'sound.f32'), '-af', `loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,afade=t=out:st=${n / F - .6}:d=0.6`, '-c:v', 'libx264', '-crf', 21, '-preset', 'slow', '-pix_fmt', 'yuv420p', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out].map(String), { stdio: 'inherit' }); if (r.status) throw Error('ffmpeg failed'); fs.rmSync(dir, { recursive: true }); }
} finally { server.close(); }
