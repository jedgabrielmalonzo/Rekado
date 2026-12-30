// The cast: every ingredient is a list of closed solids whose skin and insides are painted in 3D,
// so any cut anywhere shows the right cross-section.
import * as THREE from './three.min.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const c = h => { const k = new THREE.Color(h); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };
export { c as glc };
const NOISE = `
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
export function paint(glsl, rough = .4, extra = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: rough, ...extra });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 raw;varying vec3 vO;')   // raw: the point before its mesh was joined with others, see bake.js
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=raw;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO;${NOISE}vec3 dye(vec3 p){${glsl}}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=dye(vO);');
  };
  m.customProgramCacheKey = () => glsl;
  return m;
}
const flat = (h, r = .4) => { const m = new THREE.MeshStandardMaterial({ color: h, roughness: r }); return [m, m]; };

// geometry -> closed soup with smooth normals welded by position
export function solid(geo) {
  const p = [...(geo.index ? geo.toNonIndexed() : geo).attributes.position.array], acc = {}, keys = [];
  const P = [], K = [];
  for (let i = 0; i < p.length; i += 9) {
    const a = V(p[i], p[i + 1], p[i + 2]), b = V(p[i + 3], p[i + 4], p[i + 5]), d = V(p[i + 6], p[i + 7], p[i + 8]);
    const n = b.clone().sub(a).cross(d.clone().sub(a)); if (n.lengthSq() < 1e-14) continue;
    for (const v of [a, b, d]) { const k = [v.x, v.y, v.z].map(q => Math.round(q * 2e3)).join(); (acc[k] ??= V(0, 0, 0)).add(n); K.push(k); P.push(v.x, v.y, v.z); }
  }
  for (const k in acc) acc[k].normalize();
  for (const k of K) keys.push(acc[k].x, acc[k].y, acc[k].z);
  return { skin: { p: P, n: keys }, flesh: { p: [], n: [] } };
}
function blob(fn, mats, ws = 40, hs = 26) {
  const g = new THREE.SphereGeometry(1, ws, hs), a = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).normalize(); const q = fn(v); a.setXYZ(i, q.x, q.y, q.z); }
  return { ...solid(g), mats };
}
function ell(at, rx, ry, rz, mats, rot) {
  const g = new THREE.SphereGeometry(1, 16, 12); g.scale(rx, ry, rz);
  if (rot) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot)));
  g.translate(at.x, at.y, at.z); return { ...solid(g), mats };
}
const garlic = () => {
  const f = d => { const t = Math.atan2(d.z, d.x), k = Math.max(0, (d.y - .45) / .55), w = (1 + .06 * Math.cos(8 * t) * (1 - d.y * d.y)) * (1 - .35 * k);
    return V(d.x * w, d.y * .8 + k * k * .4, d.z * w); };
  return [blob(f, [
    paint(`float t=atan(p.z,p.x);float s=ns(vec3(t*9.,p.y*2.,1.));vec3 k=mix(${c('#fff4e0')},${c('#e6cfc0')},s);
      k=mix(k,${c('#a8628c')},smoothstep(.62,.9,ns(vec3(t*5.,p.y*1.3,7.)))*.55);return k*(.86+.14*cos(8.*t));`, .55),
    paint(`float t=atan(p.z,p.x)*8./6.2832+.5,r=length(p.xz);float e=abs(fract(t)-.5)*2.;float w=smoothstep(.8,.96,e*smoothstep(.1,.3,r));
      w=max(w,smoothstep(.2,.12,r));w=max(w,smoothstep(.86,.93,r));vec3 k=mix(${c('#fff3c4')},${c('#f7dd92')},ns(p*7.)*.6);return mix(k,${c('#c98f9f')},w*.8);`, .35)]),
    ell(V(0, 1.24, 0), .13, .3, .13, flat('#d9c08f', .7))];
};
const tomato = () => {
  const f = d => { const t = Math.atan2(d.z, d.x), w = 1 + .035 * Math.cos(5 * t); return V(d.x * w, d.y * .82 - .16 * Math.max(0, d.y) ** 8, d.z * w); };
  const star = d => { const t = Math.atan2(d.z, d.x), r = .16 + .42 * Math.pow(Math.abs(Math.cos(2.5 * t)), 3); return V(d.x * r, .74 + d.y * .06 - .22 * (r * Math.hypot(d.x, d.z)) ** 2 * 2, d.z * r); };
  return [blob(f, [
    paint(`return mix(${c('#e3170f')},${c('#ff5a1f')},smoothstep(.45,.9,p.y+ns(p*3.)*.25)*.6);`, .16),
    paint(`float r=length(p*vec3(1.,1.22,1.)),t=atan(p.z,p.x);float ch=smoothstep(.12,.3,abs(sin(t*2.5)));
      float gel=ch*smoothstep(.24,.34,r)*smoothstep(.82,.74,r);vec3 k=mix(${c('#ff6a4a')},${c('#e8240f')},gel);
      vec3 q=p*9.;vec3 i=floor(q);float s=length(fract(q)-.5+.2*(h3(i)-.5));k=mix(k,${c('#ffe08a')},gel*step(.45,h3(i+3.))*smoothstep(.38,.26,s));
      return mix(k,${c('#d5120c')},smoothstep(.9,.97,r));`, .22)]),
    blob(star, flat('#3f8a24', .6), 50, 8), ell(V(0, .84, 0), .05, .18, .05, flat('#4f7a28', .7))];
};
const onion = () => {
  const f = d => { const k = Math.max(0, d.y - .72) / .28, j = Math.max(0, -d.y - .85) / .15; return V(d.x * (1 - .25 * k), d.y * .86 + k * k * .42 - j * .06, d.z * (1 - .25 * k)); };
  return [blob(f, [
    paint(`float t=atan(p.z,p.x);float s=ns(vec3(t*12.,p.y*1.2,2.));vec3 k=mix(${c('#8e1d52')},${c('#c9447c')},s);return mix(k,${c('#e9b27a')},smoothstep(.8,1.25,p.y));`, .22),
    paint(`float r=length(p*vec3(1.,1.12,1.));float w=r*8.5+ns(p*3.)*.35;float e=smoothstep(.72,.95,fract(w))*(1.-smoothstep(.95,1.,fract(w)));
      vec3 k=mix(${c('#fff6f4')},${c('#f3cfe0')},smoothstep(.2,1.,r));return mix(k,${c('#a32a63')},max(e*.9,smoothstep(.93,.98,r)));`, .25)])];
};
const ginger = () => {
  const lobes = [[V(1, .1, 0), .75], [V(-1, .2, .1), .7], [V(-.45, .9, -.35), .5], [V(.6, .75, -.5), .45], [V(.35, -.2, .9), .15], [V(-.6, -.1, -.8), .35]].map(([d, k]) => [d.normalize(), k]);
  const f = d => { let r = .62; for (const [q, k] of lobes) r += k * Math.exp((d.dot(q) - 1) * 7); return V(d.x * r, d.y * r * .85, d.z * r); };
  return [blob(f, [
    paint(`float r=length(p);float w=smoothstep(.75,1.,sin(r*26.+ns(p*5.)*3.));vec3 k=mix(${c('#d9a765')},${c('#b57e3f')},ns(p*6.));return mix(k,${c('#7c5024')},w*.55);`, .7),
    paint(`float s=ns(p*vec3(28.,28.,5.));vec3 k=mix(${c('#ffd95a')},${c('#e9ae2c')},ns(p*4.));k=mix(k,${c('#fff0a0')},smoothstep(.72,.8,s));return k;`, .4)], 56, 40)];
};
const chili = () => {
  const f = d => { const u = (d.x + 1) / 2, w = .4 * (1 - .82 * u * u); return V(d.x * 1.5, d.y * w + .02, d.z * w + .34 * d.x * d.x - .12); };
  return [blob(f, [
    paint(`return mix(${c('#e00d0d')},${c('#ff5a14')},smoothstep(.5,1.6,p.x)*.7+ns(p*4.)*.12);`, .1),
    paint(`vec2 q=vec2(p.y,p.z+.12-.34*p.x*p.x/2.25);float w=.4*(1.-.82*pow((p.x/1.5+1.)/2.,2.));float r=length(q)/w;vec3 k=mix(${c('#ffd9b0')},${c('#ff7a45')},smoothstep(.25,.7,r));
      vec3 g=p*11.;float s=length(fract(g)-.5);k=mix(k,${c('#fff2b8')},step(.5,h3(floor(g)))*smoothstep(.4,.3,s)*smoothstep(.75,.6,r));return mix(k,${c('#d40d0d')},smoothstep(.76,.84,r));`, .25)], 28, 40),
    ell(V(-1.48, .02, .2), .13, .27, .27, flat('#3d8b2b', .6)), ell(V(-1.75, .06, .3), .3, .06, .06, flat('#4d8f2b', .6), [0, .4, 0])];
};
const bangus = () => {
  const f = d => { const u = d.x, k = 1 - .72 * Math.max(0, u) ** 1.6 - .12 * Math.max(0, -u) ** 3; return V(u * 1.75, d.y * .44 * k, d.z * .64 * k); };
  const fin = (x, y, z, len, wid, a) => blob(d => { const lx = d.x * wid * (1 - .5 * d.z), lz = d.z * len; return V(x + lx * Math.cos(a) - lz * Math.sin(a), y + d.y * .045, z + lx * Math.sin(a) + lz * Math.cos(a)); }, FIN, 16, 10);
  const FIN = [paint(`return mix(${c('#5d7480')},${c('#a9bcc2')},step(.5,fract((p.x*2.+p.z)*9.)));`, .5), flat('#b9c6c6')[0]];
  const tail = d => { const t = Math.abs(Math.atan2(d.z, d.x)), r = .2 + .85 * Math.exp(-(((t - .72) / .34) ** 2)); return V(1.68 + d.x * r, d.y * .06, d.z * r); };
  return [blob(f, [
    paint(`float b=smoothstep(.05,-.42,p.z);vec3 k=mix(${c('#eef4f4')},${c('#27607f')},b);vec2 q=vec2(p.x*9.,p.z*11.);q.x+=step(1.,mod(q.y,2.))*.5;
      float s=length(fract(q)-vec2(.2,.5));k*=.86+.2*smoothstep(.65,.3,s);k=mix(k,${c('#f0b4a4')},smoothstep(.12,.0,abs(p.x+1.02+p.z*p.z*.9))*.75);
      return mix(k,${c('#c9d6d8')},smoothstep(-1.05,-1.2,p.x)*.6);`, .2, { metalness: .25 }),
    paint(`float r=length(p.yz*vec2(1.45,1.));float a=sin((abs(p.y)*1.7+p.z*.8)*42.);vec3 k=mix(${c('#ffe3d8')},${c('#f2a898')},smoothstep(.2,.95,a)*.7);
      k=mix(k,${c('#8f2f2f')},smoothstep(.09,.03,length(p.yz-vec2(0.,-.02))));k=mix(k,${c('#fffaf0')},smoothstep(.045,.02,length(p.yz-vec2(0.,-.02))));
      return mix(k,${c('#3b3033')},smoothstep(.17,.06,length(p.yz-vec2(0.,.42)))*step(p.x,.5));`, .3)], 48, 30),
    blob(tail, FIN, 60, 8), fin(.0, 0, -.68, .28, .42, .5), fin(.25, 0, .6, .22, .22, -2.6), fin(-.6, .36, .14, .12, .3, .3)];
};
const talong = () => {
  const W = u => .33 + .17 * (u * .5 + .5), f = d => V(d.x * 1.75, d.y * W(d.x), d.z * W(d.x) + .2 * d.x * d.x - .1);
  return [blob(f, [
    paint(`return mix(${c('#2a0a38')},${c('#6a2380')},smoothstep(.55,.95,ns(p*vec3(1.2,7.,7.)))*.6);`, .07),
    paint(`float u=p.x/1.75;vec2 q=vec2(p.y,p.z-.2*u*u+.1);float w=(.33+.17*(u*.5+.5))*sqrt(max(1.-u*u,.03));float r=length(q)/w;vec3 g=p*13.;float s=length(fract(g)-.5);
      vec3 k=mix(${c('#fbf7dc')},${c('#e9e2b0')},ns(p*8.));k=mix(k,${c('#b98a3e')},step(.45,h3(floor(g)))*smoothstep(.36,.24,s)*smoothstep(.25,.35,r)*smoothstep(.75,.62,r));return mix(k,${c('#4a1560')},smoothstep(.88,.95,r));`, .4)], 34, 40),
    ell(V(-1.6, 0, .08), .3, .27, .27, flat('#4d7a32', .6)), ell(V(-1.98, .03, .13), .26, .08, .08, flat('#5f8a3a', .6), [0, .3, 0])];
};
const patatas = () => {
  const f = d => { const r = 1 + .06 * Math.sin(3 * d.x + 1) * Math.cos(4 * d.z) + .05 * Math.sin(5 * d.y + d.x * 2); return V(d.x * 1.2 * r, d.y * .8 * r, d.z * .88 * r); };
  return [blob(f, [
    paint(`vec3 k=mix(${c('#c99a5c')},${c('#a87840')},ns(p*4.));k=mix(k,${c('#6b4722')},smoothstep(.78,.9,ns(p*7.+3.))*.7);return k*(.9+.15*ns(p*22.));`, .75),
    paint(`float r=length(p/vec3(1.2,.8,.88));return mix(mix(${c('#f9ebac')},${c('#efd987')},ns(p*5.)),${c('#b58a4c')},smoothstep(.93,.98,r));`, .35)])];
};
const liempo = () => {
  const f = d => { const s = Math.pow(Math.abs(d.x) ** 7 + Math.abs(d.y) ** 7 + Math.abs(d.z) ** 7, -1 / 7); return V(d.x * s * 1.5, d.y * s * .58 + .04 * Math.sin(d.x * 5), d.z * s * .82); };
  const meat = r => paint(`float y=p.y+(ns(p*vec3(1.6,1.,1.6))-.5)*.2;vec3 fat=mix(${c('#fff3e6')},${c('#f7dccb')},ns(p*6.)),lean=mix(${c('#d9707a')},${c('#b9474f')},ns(p*vec3(9.,3.,9.)));
      float m=smoothstep(-.42,-.36,y)*smoothstep(-.13,-.19,y)+smoothstep(-.02,.04,y)*smoothstep(.26,.2,y);vec3 k=mix(fat,lean,clamp(m,0.,1.));return mix(k,${c('#e3a96b')},smoothstep(.45,.5,p.y));`, r);
  return [blob(f, [meat(.32), meat(.28)], 56, 40)];
};
const okra = () => {
  const W = u => .36 * (1 - .8 * Math.max(0, u) ** 1.6), f = d => { const w = W(d.x) * (1 + .13 * Math.cos(5 * Math.atan2(d.z, d.y))); return V(d.x * 1.4, d.y * w, d.z * w + .16 * d.x * d.x); };
  return [blob(f, [
    paint(`float a=atan(p.z-.16*p.x*p.x/1.96,p.y);return mix(${c('#3f7f22')},${c('#8fc24a')},.5+.5*cos(5.*a))*(.88+.2*ns(p*9.));`, .5),
    paint(`float u=p.x/1.4;vec2 q=vec2(p.y,p.z-.16*u*u);float w=.36*(1.-.8*pow(max(0.,u),1.6))*sqrt(max(1.-u*u,.03));float r=length(q)/w,a=atan(q.y,q.x);
      float ch=smoothstep(-.1,.35,cos(5.*a))*smoothstep(.2,.3,r)*smoothstep(.8,.7,r);vec3 k=mix(${c('#dcefa6')},${c('#7fae3c')},ch*.85);float s=length(vec2(r-.5,(fract(a*5./6.2832+.5)-.5)*1.2));k=mix(k,${c('#fffbe6')},smoothstep(.17,.12,s));return mix(k,${c('#4f8f2a')},smoothstep(.92,1.,r));`, .35)], 50, 34),
    ell(V(-1.36, 0, .14), .17, .33, .33, flat('#5d8f2f', .6)), ell(V(-1.62, .02, .2), .2, .09, .09, flat('#7aa544', .6), [0, .3, 0])];
};
const ampalaya = () => {
  const f = d => { const a = Math.atan2(d.z, d.y), w = .46 * (1 - .45 * Math.abs(d.x) ** 2.4) * (1 + .09 * Math.cos(9 * a) + .07 * Math.sin(d.x * 24 + 2 * Math.cos(9 * a)) * (1 - d.x * d.x)); return V(d.x * 1.65, d.y * w, d.z * w - .14 * d.x * d.x); };
  return [blob(f, [
    paint(`float a=atan(p.z+.14*p.x*p.x/2.72,p.y);return mix(${c('#2f7d1f')},${c('#9ccf4f')},smoothstep(-.4,1.,cos(9.*a))*.65+ns(p*7.)*.25);`, .35),
    paint(`float u=p.x/1.65;vec2 q=vec2(p.y,p.z+.14*u*u);float w=.46*(1.-.45*pow(abs(u),2.4))*sqrt(max(1.-u*u,.03));float r=length(q)/w;vec3 k=mix(${c('#fbfbe8')},${c('#e6efc0')},ns(p*9.));
      vec3 g=p*6.;float s=length(fract(g)-.5);k=mix(k,${c('#e0562f')},step(.55,h3(floor(g)))*smoothstep(.4,.3,s)*smoothstep(.55,.45,r));return mix(k,${c('#6fb035')},smoothstep(.68,.8,r));`, .4)], 60, 48),
    ell(V(-1.75, 0, -.16), .24, .07, .07, flat('#5f8a3a', .6))];
};
const kalabasa = () => {
  const f = d => { const t = Math.atan2(d.z, d.x), h = Math.hypot(d.x, d.z), w = 1 + .075 * Math.cos(10 * t) * h; return V(d.x * w * 1.25, d.y * .82 - .24 * Math.sign(d.y) * Math.abs(d.y) ** 9, d.z * w * 1.25); };
  return [blob(f, [
    paint(`float t=atan(p.z,p.x);vec3 k=mix(${c('#2f5f33')},${c('#5d8a48')},.5+.5*cos(10.*t));return mix(k,${c('#e0b566')},smoothstep(.6,.78,ns(p*vec3(5.,3.,5.)))*.8);`, .5),
    paint(`float r=length(p*vec3(.8,1.22,.8));vec3 k=mix(${c('#ffb02e')},${c('#f58a12')},ns(p*4.));float in_=smoothstep(.56,.48,r+ns(p*6.)*.08);k=mix(k,${c('#d96a10')}*(.75+.4*ns(p*vec3(22.,5.,22.))),in_);
      vec3 g=p*7.;float s=length((fract(g)-.5)*vec3(1.,1.7,1.));k=mix(k,${c('#fff1cf')},step(.5,h3(floor(g)))*smoothstep(.42,.32,s)*in_);return mix(k,${c('#7f9a45')},smoothstep(.93,.98,r));`, .4)], 60, 30),
    ell(V(0, .74, 0), .15, .3, .15, flat('#a08a52', .8), [.2, 0, .15])];
};
const calamansi = () => [ell(V(0, 0, 0), 1, .92, 1, [paint(`return mix(${c('#3f8f1f')},${c('#8fbf2a')},ns(p*2.));`, .3),
  paint(`float r=length(p),t=atan(p.z,p.x);float w=smoothstep(.12,.03,abs(sin(t*4.))*r);vec3 k=mix(${c('#ffb52e')},${c('#ffe08a')},max(w,smoothstep(.12,.05,r)));return mix(k,${c('#eaf0a0')},smoothstep(.84,.9,r));`, .25)])];
const scallion = () => { const g = new THREE.CylinderGeometry(.11, .13, 2.6, 14, 1); g.rotateZ(Math.PI / 2);
  return [{ ...solid(g), mats: [paint(`return mix(${c('#fbfbe6')},${c('#2f8f2b')},smoothstep(1.,-.6,p.x+ns(p*3.)*.2));`, .35),
    paint(`float r=length(p.yz);return mix(${c('#f6ffd6')},${c('#7dbf4a')},step(.5,fract(r*26.)));`, .4)] }]; };
export const PROPS = { calamansi, scallion, siling: chili };

// a,b = half-length / half-width on the board. dodges = how many full-power escapes it has in it.
export const CAST = [
  { id: 'BAWANG', build: garlic, a: 1, b: 1, s: .8, dodges: 10, spd: 13, juice: '#fff0c0', tip: 'It dodges. Tire it out first.',
    say: ['Uy, bawal ako sa date mo!', 'Mabagal!', 'Bampira ka ba?', 'Ay, sablay!', 'Dito, dito!'] },
  { id: 'KAMATIS', build: tomato, a: 1, b: 1, s: .85, dodges: 13, spd: 15.5, roll: 1, juice: '#ff3a22', tip: 'It rolls away.',
    say: ['Gulong ng palad!', 'Prutas ako, uy!', 'Hinog na, huli pa rin?', 'Sana all nakakatama.', 'Wiiii!'] },
  { id: 'SIBUYAS', build: onion, a: 1, b: 1, s: .85, dodges: 17, spd: 14.5, cry: 1, juice: '#f0b8d8', tip: 'This one makes you cry.',
    say: ['Iyak ka na.', 'Ang mahal ko kaya!', '₱700 kada kilo, gurl!', 'Hugot pa more.', 'Layers ako, bes.'] },
  { id: 'LUYA', build: ginger, a: 1.25, b: .8, s: .85, dodges: 18, spd: 15.5, clones: 1, juice: '#ffd24a', tip: 'Which one is real? It has copies.',
    say: ['Kagebunshin no Luya!', 'Akala mo manok ako?', 'Hindi ako \'yan!', 'Hulaan mo!', 'Salabat ka diyan!'] },
  { id: 'SILI', build: chili, a: 1.5, b: .45, s: .8, dodges: 15, spd: 17, dash: 1, juice: '#ff2a12', tip: 'Super fast. Dodges twice.',
    say: ['Ang init ng ulo mo!', 'Labuyo \'to, boss!', 'Anghang ko \'no?', 'Tubig? Tubig?', 'Vroom vroom!'] },
  { id: 'BANGUS', build: bangus, a: 1.9, b: .7, s: 1, dodges: 8, spd: 19, hp: 3, juice: '#d3e6ea', tip: 'BOSS. Takes three hits.',
    say: ['Matinik ako, iho.', 'Dagupan represent!', 'Isda ako, hindi tanga!', 'Boneless? In your dreams!', 'Sariwa \'to, madulas!'] },
  { id: 'TALONG', build: talong, a: 1.8, b: .5, s: .92, dodges: 8, spd: 15, hp: 2, juice: '#f3efcf', tip: 'BOSS. Takes two hits.',
    say: ['Tortahin mo muna ako!', 'Makinis, madulas!', 'Violet is my color!', 'Ihaw o prito?', 'Dito, dito!'] },
  { id: 'PATATAS', build: patatas, a: 1.2, b: .9, s: .85, dodges: 14, spd: 15, roll: 1, juice: '#f6e6a0', tip: 'It rolls away.',
    say: ['Fries na lang tayo!', 'Couch potato? Hindi ako!', 'Gulong!', 'Mabagal!', 'Hot potato!'] },
  { id: 'LIEMPO', build: liempo, a: 1.55, b: .85, s: .95, dodges: 8, spd: 17, hp: 3, juice: '#fbe6d8', tip: 'BOSS. Takes three hits.',
    say: ['Unli rice, please!', 'Mamantika ako!', 'Samgyup o adobo?', 'Cheat day na naman?', 'Madulas!'] },
  { id: 'OKRA', build: okra, a: 1.45, b: .4, s: .9, dodges: 15, spd: 16.5, clones: 1, juice: '#cfe89a', tip: 'Which one is real? It has copies.',
    say: ['Madulas ako, uy!', 'Lady finger daw ako.', 'Hulaan mo!', 'Alin ako diyan?', 'Isawsaw sa bagoong!'] },
  { id: 'AMPALAYA', build: ampalaya, a: 1.7, b: .5, s: .85, dodges: 15, spd: 17.5, dash: 1, juice: '#b8dc6a', tip: 'Dodges twice.',
    say: ['Ang bitter mo!', 'Mapait ang katotohanan.', 'Move on na!', 'Good for you \'to!', 'Hugot pa more.'] },
  { id: 'KALABASA', build: kalabasa, a: 1.25, b: 1.25, s: .95, dodges: 8, spd: 15.5, hp: 3, juice: '#ffa62e', tip: 'BOSS. Takes three hits.',
    say: ['Pampalinaw ng mata!', 'Kita mo ba ako?', 'Matigas ako!', 'Mabigat \'to, boss!', 'Ginataan, gusto mo?'] },
];
// The levels, in order. heat = how fast Nanay loses patience. Add a dish: list ingredient ids from CAST and record a line for it in voices.py.
export const DISHES = [
  { id: 'Tortang Talong', en: 'Eggplant omelette', heat: .9, cast: ['BAWANG', 'SIBUYAS', 'KAMATIS', 'TALONG'] },
  { id: 'Adobo', en: 'Braised pork in soy and vinegar', heat: 1.1, cast: ['BAWANG', 'PATATAS', 'SIBUYAS', 'LIEMPO'] },
  { id: 'Pinakbet', en: 'Mixed vegetable stew', heat: 1.35, cast: ['KAMATIS', 'LUYA', 'OKRA', 'AMPALAYA', 'KALABASA'] },
  { id: 'Bicol Express', en: 'Spicy pork in coconut milk', heat: 1.6, cast: ['BAWANG', 'SIBUYAS', 'LUYA', 'SILI', 'LIEMPO'] },
  { id: 'Sinigang na Bangus', en: 'Sour milkfish soup', heat: 1.8, cast: ['BAWANG', 'KAMATIS', 'SIBUYAS', 'LUYA', 'SILI', 'BANGUS'] },
];
