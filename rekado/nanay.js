// Nanay, sculpted in code after photos of someone who agreed to it. Units: her head is about 2 tall, y = 0 is the table top.
import * as THREE from './three.min.js';
import { paint, glc as c } from './food.js';
import { bake } from './bake.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { smoothstep, lerp } = THREE.MathUtils;
const bell = (x, y, cx, cy, sx, sy) => Math.exp(-(((x - cx) / sx) ** 2) - (((y - cy) / sy) ** 2));
const seg = (x, y, ax, ay, bx, by) => { const t = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0, 1); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); };
const spow = (v, e) => Math.sign(v) * Math.abs(v) ** e;

// point on the head for azimuth a (0 = nose) and polar angle t (0 = crown). bare = skull only, for the hair to follow
function skull(a, t, bare) {
  const y = .98 * Math.cos(t), r = Math.sin(t) ** (y < 0 ? .67 : .84), low = smoothstep(-y, .3, 1), f = smoothstep(Math.cos(a), 0, .45);
  let x = .835 * r * spow(Math.sin(a), .92) * (1 - .02 * low) * (1 + .085 * bell(0, y, 0, -.42, 1, .3)), z = .83 * r * spow(Math.cos(a), .86) + .13 * low * f, Y = y;
  if (bare || !f) return V(x, Y, z);
  const u = Math.abs(x); let d = 0;
  d += .03 * bell(u, y, .32, .33, .22, .09) - .012 * bell(u, y, 0, .32, .08, .09);                                   // brow
  d -= .07 * bell(u, y, .35, .15, .17, .09);                                                                        // sockets
  d += .075 * bell(u, y, .45, -.17, .2, .17) + .085 * bell(u, y, .42, -.46, .2, .2);                               // cheekbones, soft jowls
  d += .06 * bell(u, y, 0, .0, .1, .22) + .185 * bell(u, y, 0, -.228, .125, .108) + .085 * bell(u, y, .185, -.255, .058, .066);   // nose
  d -= .03 * bell(u, y, .085, -.345, .045, .02) + .02 * bell(u, y, .262, -.265, .025, .055);                           // nostrils, wing crease
  d += .06 * bell(u, y, 0, -.5, .24, .13);                                                                          // muzzle
  const L = smoothstep(.29 - u, 0, .12); d += L * (.072 * bell(0, y, 0, -.45, 1, .04) + .112 * (1 - Math.min(1, u / .29) ** 2) * bell(0, y, 0, -.568, 1, .052) - .02 * bell(0, y, 0, -.5, 1, .012)) - .022 * bell(u, y, 0, -.385, .024, .04) + .012 * bell(u, y, .04, -.39, .014, .04);
  d -= .024 * bell(u, y, .305, -.492, .024, .03) + .012 * Math.exp(-((seg(u, y, .275, -.28, .39, -.46) / .03) ** 2)) + .007 * Math.exp(-((seg(u, y, .3, -.56, .33, -.7) / .025) ** 2));   // smile lines
  d -= .035 * bell(u, y, 0, -.685, .15, .035); d += .05 * bell(u, y, 0, -.78, .2, .1) + .06 * bell(u, y, 0, -.93, .4, .05);                             // chin
  { const h = Math.hypot((u - .35) * .88, y - .145), up = smoothstep(y, .19, .26); d -= .006 * up * Math.exp(-(((h - .2) / .013) ** 2)); d += .02 * up * bell(h, 0, .235, 0, .035, 1); }   // eyelid crease and the fold above it
  d -= .009 * Math.exp(-((seg(u, y, .24, .015, .46, .03) / .02) ** 2));                                          // eye bags
  z += d * f; return V(x, Y, z);
}
// n parameters over [0,1] packed more tightly where density is high
function spread(n, den) { const K = 2000, acc = [0]; for (let i = 0; i < K; i++) acc.push(acc[i] + den((i + .5) / K)); const o = []; for (let i = 0, j = 0; i <= n; i++) { const w = acc[K] * i / n; while (j < K && acc[j + 1] < w) j++; o.push(Math.min(1, (j + (w - acc[j]) / (acc[j + 1] - acc[j] || 1)) / K)); } return o; }
function surface(us, vs, fn) {
  const P = [], uv = [], I = [], w = us.length; for (const v of vs) for (const u of us) { const p = fn(u, v); P.push(p.x, p.y, p.z); uv.push(u, v); }
  for (let j = 0; j < vs.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.computeVertexNormals();
  const N = g.attributes.normal; for (let j = 0; j < vs.length; j++) { const a = j * w, b = a + w - 1, n = V().fromBufferAttribute(N, a).add(V().fromBufferAttribute(N, b)).normalize(); N.setXYZ(a, n.x, n.y, n.z); N.setXYZ(b, n.x, n.y, n.z); }
  const far = []; for (let j = 0; j < vs.length - 1; j += 3) for (let i = 0; i < w - 1; i += 3) { const a = j * w + i, b = Math.min(j + 3, vs.length - 1) * w + i, x = Math.min(3, w - 1 - i); far.push(a, b, a + x, b, b + x, a + x); }
  return shade(g, I, far);
}
// a shadow needs no detail: the index holds the full shape and behind it a rough one that only the shadow draws
function shade(g, I, far) { const n = I.length; for (const i of far) I.push(i); g.setIndex(I); g.setDrawRange(0, n); g.userData.far = [n, far.length]; return g; }
const even = n => Array.from({ length: n + 1 }, (_, i) => i / n);
// paint() plus a procedural height map, and optionally moving vertices
function skinny(dye, bump, rough, uniforms = {}, move = '') {
  const m = paint(dye, rough), base = m.onBeforeCompile;
  m.onBeforeCompile = s => { base(s); Object.assign(s.uniforms, uniforms);
    const decl = Object.keys(uniforms).map(k => `uniform float ${k};`).join('');
    s.vertexShader = s.vertexShader.replace('varying vec3 vO;', 'varying vec3 vO;' + decl).replace('vO=raw;', 'vO=raw;' + move);
    s.fragmentShader = s.fragmentShader.replace('vec3 dye(', `${decl}float bump(vec3 p){${bump.includes('return') ? bump : 'return ' + bump + ';'}}vec3 dye(`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {float h=bump(vO);vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(h)*r1+dFdy(h)*r2));}`)
      .replace('#include <opaque_fragment>', 'float rim=pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.);outgoingLight+=diffuseColor.rgb*vec3(.42,.2,.12)*rim;\n#include <opaque_fragment>'); };   // a little light bleeding through the edges
  return m;
}
const SKIN = `vec3 k=mix(${c('#edb598')},${c('#e2a487')},ns(p*3.));k*=.98+.04*ns(p*17.);k=mix(k,${c('#94603f')},smoothstep(.84,.94,ns(p*11.+4.))*.07);`, PORES = 'ns(p*75.)*.0009+ns(p*30.)*.0009';

// W dresses the same body as someone else: shape(p) reshapes the head, tone/blush/lips colour it, hair/wrap/cloth/sleeve/legs dress it. Empty = Nanay
export function makeNanay({ add, std, canvasTex }, W = {}) {
  const TONE = W.tone || SKIN, LIPS = W.lips || ['#d8354a', '#be1f36'], sk = (a, t, bare) => { const p = skull(a, t, bare); if (!bare) W.shape?.(p); return p; };
  const N = new THREE.Group(), B = new THREE.Group(), head = new THREE.Group(); N.add(B); B.add(head); head.position.set(0, 4.78, .16); head.scale.setScalar(1.04);
  const ell = new THREE.SphereGeometry(1, 22, 16), ball = (m, x, y, z, a, b, d, par) => { const o = add(ell, m, x, y, z, par); o.scale.set(a, b, d); return o; };
  const uOpen = { value: 0 }, uMood = { value: 0 };

  // ---- face
  const face = skinny(`${TONE}float ax=abs(p.x),fr=step(0.,p.z);vec2 q=vec2(ax,p.y);
    k=mix(k,${c('#e2505a')},(exp(-dot((q-vec2(.43,-.19))/vec2(.2,.15),(q-vec2(.43,-.19))/vec2(.2,.15)))*${W.blush || '.75'}+exp(-dot((q-vec2(0.,-.24))/vec2(.18,.1),(q-vec2(0.,-.24))/vec2(.18,.1)))*.3)*fr);
    k=mix(k,k*vec3(1.06,.9,.86),smoothstep(.45,.75,ns(p*24.))*.2*fr);k=mix(k,k*vec3(.98,1.03,.9),smoothstep(.55,.8,ns(p*9.+7.))*.3);
    k*=1.-.05*smoothstep(.5,.9,ns(p*48.))*fr*exp(-dot((q-vec2(.2,-.16))/vec2(.32,.16),(q-vec2(.2,-.16))/vec2(.32,.16)));
    vec2 lc=vec2((ax-.35)*.88,p.y-.145);float lh=length(lc),lu=smoothstep(.17,.24,p.y)*fr;
    k=mix(k,k*vec3(.86,.6,.58),lu*smoothstep(.225,.18,lh)*.3);k*=1.-.26*lu*smoothstep(.01,.002,abs(lh-.2));
    k*=1.-.14*fr*smoothstep(.09,.03,p.y)*exp(-pow((lh-.185)/.022,2.));
    k*=1.-.17*fr*exp(-dot((q-vec2(.125,.0))/vec2(.045,.17),(q-vec2(.125,.0))/vec2(.045,.17)));k*=1.+.12*fr*exp(-pow(ax/.035,2.))*smoothstep(-.3,-.16,p.y)*smoothstep(.2,.05,p.y);
    {vec2 a=vec2(.275,-.28),b=vec2(.39,-.46);float t=clamp(dot(q-a,b-a)/dot(b-a,b-a),0.,1.);k*=1.-.2*fr*exp(-pow(length(q-a-t*(b-a))/.017,2.))*(1.-.5*t);}
    k*=1.-.24*fr*exp(-pow((length((q-vec2(.178,-.268))*vec2(1.,1.05))-.082)/.012,2.))*step(.178,ax);
    k*=1.-.12*fr*exp(-pow(ax/.014,2.)-pow((p.y+.385)/.032,2.));k*=1.-.16*fr*exp(-pow(ax/.17,2.)-pow((p.y+.685)/.03,2.));k*=1.-.2*smoothstep(-.74,-.95,p.y);
    k*=1.-.4*fr*exp(-pow((ax-.292)/.02,2.)-pow((p.y+.494)/.02,2.));
    k*=1.-.55*fr*smoothstep(.034,.012,length((q-vec2(.085,-.345))*vec2(.8,1.8)));
    float yU=mix(-.408,-.5,pow(min(ax/.268,1.),1.9))-.014*smoothstep(.045,.0,ax),yL=mix(-.636,-.5,pow(min(ax/.268,1.),1.9));
    float lip=smoothstep(yL-.008,yL+.008,p.y)*smoothstep(yU+.008,yU-.008,p.y)*smoothstep(.273,.248,ax)*fr;k=mix(k,mix(${c(LIPS[0])},${c(LIPS[1])},ns(vec3(p.x*70.,p.y*9.,1.))*.6),lip*.94);
    k*=1.-.15*lip*smoothstep(.4,.0,abs(fract(p.x*34.+ns(p*13.)*1.3)-.5))*smoothstep(.24,.1,ax);float le=min(p.y-yL,yU-p.y);k*=1.-.4*lip*smoothstep(.02,.0,le);k=mix(k,vec3(1.,.62,.6),lip*.42*exp(-pow((p.y+.566)/.013,2.)-pow((ax-.05)/.075,2.)));
    float bt=(ax-.135)/.47,by=.335+.062*sin(clamp(bt,0.,1.)*2.5)-.035*clamp(bt,0.,1.),bw=.058*(1.-.55*clamp(bt,0.,1.))*(.72+.28*smoothstep(0.,.25,bt));float dy=(p.y-by)/bw,st=ax*120.-dy*(1.2+3.4*clamp(bt,0.,1.))+ns(p*vec3(40.,30.,9.))*1.5,sid=floor(st),rn=fract(sin(sid*12.98)*43758.5),hair=smoothstep(1.,.1,abs(fract(st)-.5)*2.)*(.7+.3*rn);
    float bm=fr*smoothstep(-.03,.08,bt)*smoothstep(1.06,.9,bt);k=mix(k,${c('#4d2e24')},bm*smoothstep(1.,.25,abs(dy))*.82);k=mix(k,${c('#1d100d')},bm*hair*smoothstep(1.,.6,abs(dy)/(.75+.35*rn))*.75);
    float in_=fr*smoothstep(-.4915,-.4945,p.y)*smoothstep(-.5125,-.5095,p.y)*smoothstep(.235,.21,ax);vec3 mo=mix(${c('#2a0808')},${c('#efe6d6')},smoothstep(-.5005,-.4995,p.y)*(.75+.25*smoothstep(.04,.12,abs(fract(ax*17.)-.5))));
    k=mix(k,mix(${c('#4a1a1a')},mo,smoothstep(.05,.2,uOpen)),in_);return k;`,
    `float ax=abs(p.x),fr=step(0.,p.z),h=${PORES}-.0005*fr*smoothstep(.45,.95,ns(p*52.))*smoothstep(.62,.2,ax)*smoothstep(.12,-.05,p.y)*smoothstep(-.42,-.3,p.y)+.0004*ns(p*110.);
    h-=fr*.0003*smoothstep(.6,1.,sin(p.y*62.+ns(vec3(p.x*3.,p.y*2.,1.))*5.))*smoothstep(.48,.54,p.y)*smoothstep(.76,.66,p.y)*smoothstep(.5,.25,ax);
    vec2 e=vec2(ax-.52,p.y-.16);float an=atan(e.y,e.x);h-=fr*.0002*smoothstep(.55,1.,sin(an*15.+ns(p*9.)*2.))*smoothstep(.0,.05,e.x)*smoothstep(.2,.08,length(e))*step(-1.1,an)*step(an,1.1);
    h-=fr*.002*smoothstep(.4,1.,cos((ax-.045)*90.))*smoothstep(.07,.03,abs(ax-.045))*smoothstep(.1,.02,abs(p.y-.34))*(.3+max(0.,-uMood));
    return h+fr*(.0015*ns(vec3(p.x*70.,p.y*9.,1.))+.0011*smoothstep(.0,.4,abs(fract(p.x*34.+ns(p*13.)*1.3)-.5)))*smoothstep(.25,.2,ax)*smoothstep(.09,.07,abs(p.y+.515));`, .42, { uOpen, uMood },
    `float ax=abs(position.x),fr=smoothstep(.0,.3,position.z);float dn=-.502-position.y,lens=max(0.,1.-pow(ax/.262,2.));float jw=smoothstep(-.004,.004,dn)*mix(lens,1.,smoothstep(0.,.25,dn))*fr;
    transformed.y-=uOpen*.17*jw*mix(1.,.8,smoothstep(.1,.5,ax));transformed.z-=uOpen*.05*jw;transformed.x*=1.-uOpen*.05*jw;
    float cr=fr*exp(-pow((ax-.255)/.09,2.)-pow((position.y+.5)/.07,2.));transformed.y+=cr*(uMood*.05+.014);transformed.x+=sign(position.x)*cr*max(uMood,0.)*.03;
    float bi=fr*exp(-pow((position.y-.36)/.1,2.));transformed.y+=bi*(uMood*.05*smoothstep(.34,.08,ax)+max(-uMood,0.)*.03*smoothstep(.25,.45,ax));transformed.x+=bi*sign(position.x)*uMood*.03*smoothstep(.3,.1,ax);`);
  { const base = face.onBeforeCompile; face.onBeforeCompile = q => { base(q); q.fragmentShader = q.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
    {float ax=abs(vO.x),f=step(0.,vO.z);roughnessFactor=mix(roughnessFactor,.2,f*smoothstep(.265,.225,ax)*smoothstep(.115,.09,abs(vO.y+.522))*smoothstep(.008,.016,abs(vO.y+.502)));roughnessFactor-=.09*f*(exp(-pow(ax/.1,2.))*smoothstep(-.34,-.2,vO.y)+exp(-dot(vec2(ax-.42,vO.y+.1),vec2(ax-.42,vO.y+.1))*30.));}`); }; }   // wet lips, a little shine on nose and cheeks
  const phis = spread(128, u => 1 + 3.2 * Math.exp(-(((u - .5) * 6.283 / .5) ** 2))), rows = spread(132, v => { const y = .98 * Math.cos(v * Math.PI); return 1 + 5 * Math.exp(-(((y + .5) / .07) ** 2)) + 2 * Math.exp(-(((y + .1) / .28) ** 2)); });
  add(surface(phis, rows, (u, v) => sk((u - .5) * 2 * Math.PI, Math.max(.0001, Math.min(3.1415, v * Math.PI)))), face, 0, 0, 0, head);

  // ---- eyes: wet eyeball, iris, lids that close
  const white = paint(`vec3 n=normalize(p);float a=acos(clamp(n.z,-1.,1.)),t=atan(n.y,n.x);vec3 k=mix(${c('#efe6dc')},${c('#d9b3a2')},smoothstep(.55,1.3,a));k=mix(k,${c('#b5483c')},smoothstep(.8,.86,ns(vec3(t*9.,a*7.,2.)))*smoothstep(.6,1.,a)*.4);
    vec3 ir=mix(${c('#3a2012')},${c('#1c0e07')},ns(vec3(t*14.,a*9.,5.)));ir=mix(ir,${c('#5e3519')},smoothstep(.34,.2,a)*.5);k=mix(k,ir,smoothstep(.475,.44,a));k=mix(k,${c('#120805')},smoothstep(.06,.0,abs(a-.455))*.8);return mix(k,vec3(.003),smoothstep(.215,.19,a));`, .06);
  const glint = new THREE.MeshBasicMaterial({ color: '#ffffff' }), lidM = skinny(`${TONE}return k*mix(vec3(.84,.69,.65),vec3(.98,.93,.92),smoothstep(.02,.13,p.y));`, PORES + '+.004*sin(p.y*90.)', .5), dark = std({ color: '#140b09', roughness: .7 });
  const eyes = [-1, 1].map(s => { const g = new THREE.Group(); const R = .178; let z = 0; for (let a = 0; a < 1; a += .005) { const p = sk(a, 1.418); if (p.x <= .35) z = p.z; } g.position.set(s * .35, .145, z - .1); head.add(g);
    const b = add(new THREE.SphereGeometry(R, 32, 24), white, 0, 0, 0, g), lid = (r) => new THREE.SphereGeometry(r, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const up = add(lid(R * 1.075), lidM, 0, 0, 0, g), lo = add(lid(R * 1.06), lidM, 0, 0, 0, g);
    const lash = add(new THREE.TorusGeometry(R * 1.08, .0085, 6, 30, Math.PI).rotateX(Math.PI / 2), dark, 0, 0, 0, up, false);
    const hairs = (par, n, len, y, curve) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), a = lerp(.32, 2.82, u), oute = s > 0 ? 1 - u : u, l = len * (.6 + .6 * oute) * (.88 + .24 * ((i * 7) % 5) / 4), d = V(Math.cos(a), 0, Math.sin(a)), p = d.clone().multiplyScalar(R * 1.07), dir = V(d.x * .8 + s * .3 * oute, 0, d.z);
      const cv = new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(dir, l * .7), p.clone().addScaledVector(dir, l).add(V(0, y * l * curve, 0))), t = new THREE.TubeGeometry(cv, 6, .004, 4), P = t.attributes.position; for (let j = 0; j <= 6; j++) { const c0 = cv.getPointAt(j / 6), k = 1 - j / 6 * .85; for (let q = 0; q < 5; q++) { const o = j * 5 + q; P.setXYZ(o, c0.x + (P.getX(o) - c0.x) * k, c0.y + (P.getY(o) - c0.y) * k, c0.z + (P.getZ(o) - c0.z) * k); } } add(t, dark, 0, 0, 0, par, false); } };
    hairs(up, 26, .036, 1, .6); hairs(lo, 13, .012, 1, .4);
    const wet = add(new THREE.SphereGeometry(.013, 12, 10), glint, -.034, .024, R * .985, g, false); wet.scale.z = .3; const wet2 = add(new THREE.SphereGeometry(.006, 10, 8), glint, .03, -.02, R * 1.0, g, false); wet2.scale.z = .3;
    g.rotation.set(0, s * .2, s * .1); return { g, b, up, lo }; });
  // ---- ears and gold hoops
  const skin = skinny(`${TONE}return k;`, PORES, .55), gold = std({ color: '#e8b23a', metalness: .95, roughness: .22 });
  for (const s of [-1, 1]) { const e = new THREE.Group(); e.position.set(s * .75, -.06, -.06); e.rotation.set(.12, s * -.45, s * -.1); head.add(e);
    ball(skin, 0, 0, 0, .05, .2, .125, e); add(new THREE.TorusGeometry(.125, .03, 10, 30).scale(.82, 1.4, 1).rotateY(Math.PI / 2), skin, s * .035, .01, .0, e); ball(skin, s * .02, -.17, .03, .045, .07, .06, e); add(new THREE.TorusGeometry(.085, .014, 10, 30), gold, s * .05, -.31, .04, e, false); }

  // ---- long wavy red hair, parted at the side, under a band of satin rosettes
  const strand = (bg, lo, hi) => canvasTex(512, 64, g => { g.fillStyle = bg; g.fillRect(0, 0, 512, 64); for (let i = 0; i < 1100; i++) { g.globalAlpha = .08 + Math.random() * .26; g.fillStyle = Math.random() < .5 ? lo : hi; g.fillRect(Math.random() * 512, 0, .5 + Math.random() * 1.8, 64); } });
  const hairTex = strand(...(W.hair || ['#cf1228', '#a00a1c', '#ea2c40'])), bumpTex = strand('#888', '#222', '#eee'); const hairM = std({ map: hairTex, bumpMap: bumpTex, bumpScale: .45, roughness: .42, side: 2 });
  const cap = surface(even(W.hair ? 128 : 84), even(W.hair ? 84 : 46), (u, v) => { const a = (u - .5) * 2 * Math.PI, t = Math.max(.0001, v * Math.PI * .84), p = skull(a, t, true), f = Math.cos(a), line = f > 0 ? lerp(-.35, .93, smoothstep(f, .2, .8)) : lerp(-.35, -.8, smoothstep(-f, 0, .5));
    const o = smoothstep(p.y, line - .02, line + .16); return p.multiplyScalar(lerp(.8, 1.1, o ** .5)); });
  const tile = (g, k) => { const t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setX(i, t.getX(i) * k); return g; }; add(tile(cap, 10), hairM, 0, 0, 0, head);
  // hundreds of fine strands blended between guide curves; most are swept over one shoulder and wind into ringlets
  const P = [], C = [], NR = [], UV = [], I = [], F = [], rnd = (a, b) => a + Math.random() * (b - a), O = V(0, -.3, -.1);
  function hair(guides, curls, n, w) { for (let i = 0; i < n; i++) {
    const g = rnd(0, guides.length - 1.001), k = g | 0, f = g - k, jit = V(rnd(-.05, .05), rnd(0, .035), rnd(-.05, .05)), cl = curls.length ? curls[Math.min(curls.length - 1, (g + rnd(-.3, .3)) / guides.length * curls.length | 0)] ?? curls[0] : null, ph = rnd(-.85, .85), off = rnd(.45, 1.15), end = rnd(.86, 1), wd = w * rnd(.6, 1.25), tone = rnd(.72, 1.18);
    const cv = new THREE.CatmullRomCurve3(guides[k].map((p, m) => V(...p).lerp(V(...guides[k + 1][m]), f).addScaledVector(jit, m ? 1 : .4))), L = cl ? 22 : 13, A = 4, pt = [], step = m => cl ? m < 7 ? m / 7 * .42 : .42 + (m - 7) / (L - 7) * .58 : m / L; const cc = cl && new THREE.CatmullRomCurve3(cl.p.map(p => V(...p)));
    for (let m = 0; m <= L; m++) { const v = step(m) * end, p = cv.getPoint(v); if (cl) { const b = smoothstep(v, .42, .7), q = v * cl.turns * 6.283 + cl.ph + ph, R = cl.r * off * (.35 + .65 * smoothstep(v, .5, .8)) * (1 - .35 * smoothstep(v, .88, 1)); p.lerp(cc.getPoint(v).add(V(Math.cos(q) * R, 0, Math.sin(q) * R)), b); } pt.push(p); }
    const base = P.length / 3; for (let m = 0; m <= L; m++) { const p = pt[m], T = V().subVectors(pt[Math.min(L, m + 1)], pt[Math.max(0, m - 1)]).normalize(), out = p.clone().sub(O).setY(0).normalize(), side = V().crossVectors(T, out).normalize(); out.crossVectors(side, T); const v = step(m), z = wd * Math.min(1, v * 6 + .35) * (1 - .92 * smoothstep(v, .8, 1));
      for (let q = 0; q < A; q++) { const a = q / A * 6.283, c0 = Math.cos(a), s0 = Math.sin(a); P.push(p.x + (side.x * c0 + out.x * s0 * .45) * z, p.y + (side.y * c0 + out.y * s0 * .45) * z, p.z + (side.z * c0 + out.z * s0 * .45) * z);
        NR.push(side.x * c0 * .6 + out.x * s0, side.y * c0 * .6 + out.y * s0, side.z * c0 * .6 + out.z * s0); const d = tone * (.82 + .18 * smoothstep(v, 0, .2)); C.push(d, d * .96, d); UV.push(q / A * .11 + i * .37, v);
        if (m < L) { const x = base + m * A + q, y = base + m * A + (q + 1) % A; I.push(x, x + A, y, y, x + A, y + A); if (m % 2 === 0 && q < 2) { const e = base + Math.min(m + 2, L) * A + q; F.push(x, e, x + 2, x + 2, e, e + 2); } } } } } }
  if (W.hair) {   // a blunt bob parted in the middle; under a head wrap it is cut shorter
    const half = [
      [[0, 1.08, .42], [.34, .98, .78], [.73, .52, .8], [.94, -.1, .64], [1, -.6, .54], [1, -1, .52], [.94, -1.28, .56], [.88, -1.4, .62]],
      [[0, 1.1, .3], [.4, .98, .66], [.8, .5, .7], [1, -.1, .56], [1.06, -.6, .48], [1.05, -1, .46], [.98, -1.3, .5], [.9, -1.45, .56]],
      [[0, 1.13, .1], [.5, 1.02, .4], [.94, .5, .42], [1.1, -.1, .34], [1.17, -.6, .28], [1.17, -1, .26], [1.12, -1.35, .3], [1.02, -1.5, .36]],
      [[0, 1.13, -.1], [.5, 1.02, 0], [1, .48, .02], [1.16, -.1, 0], [1.23, -.6, -.02], [1.22, -1, -.02], [1.16, -1.35, 0], [1.06, -1.55, .02]],
      [[0, 1.12, -.25], [.5, 1, -.35], [.96, .44, -.42], [1.1, -.15, -.42], [1.14, -.6, -.42], [1.1, -1, -.42], [1.02, -1.35, -.42], [.94, -1.5, -.4]],
      [[0, 1.08, -.35], [.32, .96, -.7], [.66, .4, -.88], [.76, -.2, -.86], [.78, -.6, -.82], [.74, -1, -.8], [.68, -1.35, -.78], [.6, -1.5, -.76]],
      [[0, 1.05, -.4], [.04, .92, -.86], [.06, .35, -1.04], [.06, -.3, -1], [.06, -.7, -.96], [.05, -1, -.94], [.05, -1.35, -.92], [.05, -1.5, -.9]]].slice(W.wrap ? 2 : 0), tuck = y => W.wrap ? THREE.MathUtils.lerp(.97, .78, smoothstep(y, .05, .4)) : 1;   // hair stays inside the wrap
    for (const s of [-1, 1]) hair(half.map(g => g.map(([x, y, z]) => [x * s * tuck(y), W.wrap ? y * (y < 0 ? .5 : y > .6 ? .82 : 1) : y, z * tuck(y)])), [], 380, .055);
  } else {
  const sweep = [                                                              // viewer's left, front to back: all of it ends up over that shoulder
    [[.3, 1.07, .36], [.12, .96, .76], [-.26, .66, .95], [-.66, .16, .83], [-.93, -.45, .55], [-1, -1.2, .74], [-.88, -1.9, 1.05], [-.7, -2.6, 1.2]],
    [[.25, 1.1, .2], [-.36, .98, .56], [-.76, .56, .6], [-.98, -.02, .44], [-1.06, -.6, .4], [-1.1, -1.25, .7], [-1, -1.95, 1.04], [-.86, -2.7, 1.16]],
    [[.18, 1.13, .05], [-.5, 1.02, .2], [-.95, .5, .2], [-1.08, -.1, .16], [-1.14, -.7, .2], [-1.2, -1.3, .56], [-1.12, -2, .96], [-1, -2.8, 1.1]],
    [[.06, 1.13, -.15], [-.5, 1.02, -.22], [-.97, .46, -.25], [-1.1, -.15, -.2], [-1.18, -.75, -.06], [-1.3, -1.35, .34], [-1.25, -2, .84], [-1.12, -2.75, 1]],
    [[.05, 1.1, -.32], [-.36, .98, -.62], [-.76, .4, -.78], [-.95, -.2, -.66], [-1.08, -.8, -.46], [-1.3, -1.35, .04], [-1.34, -2, .7], [-1.22, -2.6, .92]],
    [[.03, 1.06, -.4], [.02, .92, -.84], [-.12, .35, -1.02], [-.4, -.3, -.92], [-.7, -.85, -.72], [-1.05, -1.35, -.3], [-1.3, -1.9, .4], [-1.28, -2.5, .8]]];
  const curl = (x, z, y, r, turns, ph) => ({ p: [[-.4, 1, .3], [-.8, .4, .4], [-1, -.3, .4], [-1.06, -1, .56], [x, -1.6, z - .1], [x, -2.1, z], [x + .04, y, z]], r, turns, ph });
  hair(sweep, [curl(-.5, 1.34, -2.6, .25, 1.9, 0), curl(-.82, 1.42, -3.15, .3, 1.8, 2), curl(-1.14, 1.28, -3.3, .3, 1.9, 4), curl(-1.38, 1.04, -2.9, .26, 2.1, 1), curl(-.9, 1.16, -2.7, .28, 1.7, 5)], 680, .044);
  hair([                                                                               // the other side is tucked behind the shoulder
    [[.3, 1.07, .36], [.42, .9, .72], [.6, .6, .83], [.8, .14, .69], [.93, -.42, .36], [.96, -1, -.1], [.92, -1.7, -.62], [.8, -2.4, -.95]],
    [[.25, 1.1, .2], [.46, .98, .5], [.8, .56, .54], [.98, -.02, .36], [1.02, -.55, .1], [1.02, -1.1, -.28], [.96, -1.7, -.75], [.84, -2.5, -1]],
    [[.18, 1.13, .05], [.55, 1.02, .16], [.96, .5, .16], [1.07, -.1, .06], [1.08, -.65, -.12], [1.04, -1.15, -.46], [.92, -1.75, -.85], [.8, -2.5, -1.05]],
    [[.06, 1.13, -.15], [.52, 1.02, -.25], [.96, .46, -.28], [1.06, -.15, -.32], [1.05, -.7, -.44], [.96, -1.2, -.7], [.8, -1.8, -.95], [.65, -2.5, -1.1]],
    [[.05, 1.1, -.32], [.36, .98, -.62], [.76, .4, -.78], [.86, -.2, -.78], [.8, -.75, -.8], [.66, -1.25, -.9], [.5, -1.8, -1.02], [.4, -2.5, -1.1]],
    [[.03, 1.06, -.4], [.02, .92, -.84], [.1, .35, -1.02], [.14, -.3, -.98], [.1, -.8, -.94], [.05, -1.3, -.98], [0, -1.8, -1.04], [0, -2.5, -1.1]]], [], 300, .055);
  }
  { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', NR, 3], ['color', C, 3], ['uv', UV, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); add(shade(g, I, F), std({ map: hairTex, color: '#ffe4e4', bumpMap: bumpTex, bumpScale: .5, vertexColors: true, roughness: .34, side: 2 }), 0, 0, 0, head); }

  // headband: gathered white satin, tallest on top
  if (W.wrap) {
    const cloth = skinny(`return mix(${c(W.wrap)},${c('#fff2a8')},smoothstep(.72,.78,ns(p*7.))*.8);`, '.02*ns(p*vec3(4.,9.,4.))', .7); cloth.side = 2;
    add(surface(even(60), even(24), (u, v) => { const a = (u - .5) * 2 * Math.PI; return skull(a, Math.max(.0001, v * lerp(1.0, 1.55, .5 - .5 * Math.cos(a))), true).multiplyScalar(1.17); }), cloth, 0, 0, 0, head);
    ball(cloth, -1.02, .46, -.25, .16, .15, .15, head); for (const [x, y, r] of [[-1.3, .62, .9], [-1.28, .26, 2]]) ball(cloth, x, y, -.25, .13, .32, .06, head).rotation.z = r;
  }
  if (!W.hair) {
  const satin = std({ color: '#eee8f1', roughness: .34, side: 2 });
  const puffs = [0, 1.7, 3.1, 4.6].map(e => surface(even(36), even(18), (u, v) => { const a = u * 6.2832, t = Math.max(.001, v * Math.PI), pl = Math.abs(Math.sin(a * 2.5 + e + 1.1 * Math.sin(t * 2 + e))), q = 1 - .3 * (1 - pl) ** 3 * Math.sin(t) + .1 * Math.sin(a + e * 3) * Math.sin(t); return V(Math.sin(t) * Math.sin(a) * q, Math.cos(t) * .8 * (1 - .35 * Math.exp(-((Math.sin(t) / .3) ** 2))), Math.sin(t) * Math.cos(a) * q * .85); }));   // cushions pinched along their seams
  for (let i = -6; i < 7; i++) { const a = i * .232, big = Math.exp(-((i / 3.4) ** 2)), z = .32 - Math.abs(a) * .12; for (let k = 0; k < 2; k++) { const o = add(puffs[(i * 3 + k + 60) % 4], satin, Math.sin(a + (k - .5) * .1) * (1.12 + .05 * big), .06 + Math.cos(a + (k - .5) * .1) * (1.19 + .09 * big), z + (k - .5) * .1, head); o.scale.set(.15 + .055 * big, .13 + .06 * big, .15 + .05 * big); o.rotation.set((k - .5) * 1.1, i * .9 + k * 1.6, -a + (k - .5) * .9); o.castShadow = false; } }
  const bandC = new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => { const a = (i - 7) * .215; return V(Math.sin(a) * 1.07, .06 + Math.cos(a) * 1.13, .28 - Math.abs(a) * .12); })); add(new THREE.TubeGeometry(bandC, 50, .085, 10), std({ color: '#17131a', roughness: .5 }), 0, 0, 0, head);
  }

  // ---- neck, collarbones, body, duster
  const neckM = skinny(`${TONE}return k*.93;`, PORES + '-.003*smoothstep(.8,1.,sin(p.y*17.+ns(p*3.)*3.))', .55);
  add(surface(even(48), even(24), (u, v) => { const a = u * 2 * Math.PI, y = lerp(4.55, 2.95, v), w = .63 + .02 * smoothstep(v, .3, .55) + .06 * smoothstep(v, .56, 1); const x = Math.sin(a), z = Math.cos(a), cord = .025 * Math.exp(-(((Math.abs(x) - .35) / .14) ** 2)) * (z > 0 ? 1 : 0) * (1 - smoothstep(v, .5, .8)); return V(x * w * 1.05, y, z * (Math.min(w, .5 + w * .1) + cord) + .02 + .06 * (1 - v)); }), neckM, 0, 0, 0, B);
  // body and tank top are one mesh: the shader decides what is skin and what is fabric
  const top = skinny(`${TONE}float ax=abs(p.x);float q=ax/1.02,sc=(p.z<0.?2.9:2.44)${W.hair ? '+.5' : ''}+1.6*pow(q,6.),gr=9.4*pow(q,5.);
    float edge=min((sc-p.y)/sqrt(1.+gr*gr),1.42+.6*smoothstep(3.05,2.35,p.y)-ax${W.hair ? '+2.' : ''});edge=min(edge,p.y-.98+.05*cos(p.x*1.6)${W.hair ? '+9.' : ''});float on=smoothstep(-.008,.008,edge);k*=1.-.45*step(0.,p.z)*smoothstep(.075,.02,length((p.xy-vec2(0.,.62))*vec2(1.,.7)));
    vec3 t=mix(${c('#e2776a')},${c('#d4675c')},ns(p*vec3(5.,2.,5.)));t*=.98+.02*sin(p.x*150.);${W.cloth || ''}t*=1.-.22*smoothstep(.014,.006,abs(edge-.05));return mix(k,t,on);`,
    `return ${PORES}+.0035*sin(p.y*26.+ns(vec3(p.x*2.2,p.y*1.4,p.z))*9.)*smoothstep(2.1,1.5,p.y)*smoothstep(1.1,1.3,p.y);`, .62);
  const body = (prof, mat, flare) => { const cv = new THREE.CatmullRomCurve3([...prof].reverse().map(([y, x, z]) => V(x, y, z)));
    return add(surface(even(84), even(56), (u, v) => { const q = cv.getPoint(1 - v), a = u * 2 * Math.PI, sx = Math.sin(a), sz = Math.cos(a), front = Math.max(0, sz), f = 1 + flare * .03 * Math.sin(a * 11) * smoothstep(-q.y, -.6, 2);
      const bust = .13 * front * (bell(sx * q.x, q.y, .58, 2.05, .46, .4) + bell(sx * q.x, q.y, -.58, 2.05, .46, .4)) * (1 - flare); return V(sx * q.x * f, q.y, sz * (q.z + bust) * f); }), mat, 0, 0, 0, B); };
  body([[3.72, .55, .48], [3.56, 1, .56], [3.38, 1.46, .66], [3.06, 1.78, .8], [2.5, 1.74, 1], [2.05, 1.66, 1.1], [1.5, 1.6, 1.08], [.95, 1.7, 1.24], [.5, 1.76, 1.3], [.1, 1.7, 1.2], [-.3, 1.7, 1.15]], top, 0);
  body([[.22, 1.76, 1.27], [.1, 1.8, 1.3], [-.3, 1.84, 1.28], [-1, 1.85, 1.2], [-5, 2.1, 1.3]], std({ color: W.legs || '#20222e', roughness: .85, side: 2 }), 1);

  // ---- arms and hands with fingers
  const nail = std({ color: '#a8243a', roughness: .2 });
  function hand(s) { const g = new THREE.Group(), joints = []; ball(skin, 0, .2, 0, .17, .24, .085, g); ball(skin, s * -.1, .14, .04, .085, .15, .08, g);
    const finger = (x, y, len, r, rz, th) => { let par = new THREE.Group(); par.position.set(x, y, 0); par.rotation.z = rz; g.add(par); for (let i = 0; i < 3 - th; i++) { const l = len * [1, .68, .52][i], rr = r * (1 - i * .1); const j = new THREE.Group(); if (i) j.position.y = len * [1, 1, .68][i]; par.add(j); joints.push([j, th]); add(new THREE.CapsuleGeometry(rr, l, 5, 12).translate(0, l / 2, 0), skin, 0, 0, 0, j); if (i === 2 - th) ball(nail, 0, l * .92, -rr * .72, rr * .62, rr * .95, rr * .35, j).castShadow = false; par = j; } };
    [[-.12, .4, .15, .042], [-.04, .43, .17, .044], [.04, .42, .16, .043], [.115, .38, .125, .037]].forEach(([x, y, l, r], i) => finger(x * -s * -1, y, l, r, x * -.5, 0)); finger(s * -.15, .16, .15, .048, s * .75, 1); N.add(g);
    return { g, joints: joints.map(([j]) => j), curl: k => joints.forEach(([j, th]) => j.rotation.x = k * (th ? .35 : 1)) }; }
  const sleeve = W.sleeve ? paint(W.sleeve, .8) : skin, limb = (r0, r1, m0 = skin) => { const m = add(surface(even(24), even(14), (u, v) => { const a = u * 2 * Math.PI, r = lerp(r0, r1, smoothstep(v, 0, 1)); return V(Math.sin(a) * r, .5 - v, Math.cos(a) * r); }), m0, 0, 0, 0, N); return m; };   // y = .5 end is the start of the limb
  const arms = [-1, 1].map(s => ({ s, up: limb(.47, W.sleeve ? .39 : .34, sleeve), lo: limb(.35, .18), el: ball(skin, 0, 0, 0, .345, .345, .345, N), wr: ball(skin, 0, 0, 0, .18, .18, .16, N), cap: ball(W.cap ? std({ color: W.cap, roughness: .8 }) : skin, 0, 0, 0, ...Array(3).fill(W.cap ? .5 : .472), N), hand: hand(s), at: V(s * 1.8, 1, .6), sh: V(), curl: .4 }));
  const down = V(0, -1, 0), tmp = V(), X = V(1, 0, 0), span = (m, a, b, len) => { const d = tmp.subVectors(b, a), l = d.length(); d.divideScalar(l || 1); m.quaternion.setFromUnitVectors(down, d); m.scale.y = len ?? l; m.position.copy(a).addScaledVector(d, (len ?? l) / 2); };
  // a closed hand modelled around the slipper's heel, in the slipper's own space, so nothing can poke through the sole
  const grip = new THREE.Group(); ball(skin, 0, -1.02, -.21, .4, .42, .17, grip); ball(skin, 0, -1.44, -.17, .27, .25, .2, grip);
  const wrap = (pts, r, to = grip) => { const cv = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), a = cv.getPoint(1), b = cv.getPoint(.94); add(new THREE.TubeGeometry(cv, 26, r, 10), skin, 0, 0, 0, to); ball(skin, a.x, a.y, a.z, r, r, r, to); ball(nail, lerp(a.x, b.x, .2), lerp(a.y, b.y, .2), a.z + r * .62, r * .7, r * .62, r * .5, to); };
  [[-1.28, .39, .075], [-1.1, .45, .083], [-.91, .48, .086], [-.72, .49, .08]].forEach(([y, w, r]) => wrap([[-.1, y, -.24], [-w - .06, y, -.16], [-w - .12, y, .1], [-w + .02, y + .01, .25 + r], [-.14, y + .03, .24 + r]], r));
  wrap([[.12, -1.28, -.22], [.46, -1.14, -.12], [.56, -.98, .12], [.43, -.82, .33], [.17, -.62, .33]], .092);
  // the same idea around a spoon handle (spoon space: the handle runs down -y from 0). Its wrist is at FIST
  const fist = new THREE.Group(); ball(skin, -.19, -.58, -.03, .13, .21, .11, fist); ball(skin, -.3, -.6, -.04, .13, .16, .11, fist);
  [[-.75, .044], [-.655, .05], [-.555, .052], [-.455, .05]].forEach(([y, r]) => wrap([[-.27, y, .02], [-.16, y, .1], [0, y + .01, .105], [.1, y + .015, .04], [.07, y + .015, -.07], [-.05, y + .01, -.1]], r, fist));
  wrap([[-.24, -.5, -.02], [-.17, -.4, .05], [-.07, -.34, .085], [.02, -.27, .08]], .052, fist);
  // a hand that touches the body lies flat on it, fingers to the front, instead of going in. The body is taken as an oval, 1.74 wide and 1.27 deep
  const nrm = V(), fwd = V(), across = V(), flat = new THREE.Quaternion(), turned = new THREE.Matrix4();
  function rest({ at: p }, lean) { const mid = p.y * lean, high = smoothstep(p.y, -.7, -.1) * (1 - smoothstep(p.y, 1.6, 2.4)); let e = Math.hypot(p.x / 1.74, (p.z - mid) / 1.27); if (!high || e < .6 || e > 1.3) return 0;
    if (e < 1.09) { const k = lerp(1, 1.09 / e, high); p.x *= k; p.z = mid + (p.z - mid) * k; e *= k; } nrm.set(p.x / 3.03, 0, (p.z - mid) / 1.61).normalize(); return high * (1 - smoothstep(e, 1.12, 1.3)); }
  bake(N, [B, head, ...eyes.flatMap(e => [e.b, e.up, e.lo]), ...arms.flatMap(a => [a.up, a.lo, a.el, a.wr, a.cap, a.hand.g, ...a.hand.joints])]); bake(grip); bake(fist);
  N.traverse(m => { const g = m.geometry, f = g?.userData.far, n = f?.[0]; if (f) { m.onBeforeShadow = () => g.setDrawRange(...f); m.onAfterShadow = () => g.setDrawRange(0, n); } });
  let smooth = 0;
  return { N, arms, grip, fist, FIST: V(-.4, -.62, -.05),
    // mood -1..1, loud 0..1, at[] = wrist targets in N space, out[] = how far elbows stick out, curl[] = finger curl, twist[] = wrist roll
    pose(t, dt, { mood, loud, lean, turn, at, out, curl, twist, wink = 0, drop = 0, tilt = 0 }) {
      smooth += (Math.min(1, loud * 1.7) - smooth) * (1 - Math.exp(-28 * dt)); uOpen.value = smooth; uMood.value = mood;
      B.rotation.x = lean; head.rotation.set(-lean * .7 + .05 - loud * .1, turn, Math.sin(t * 1.7) * .025 + Math.sin(t * 5.1) * loud * .07 - wink * .1 + tilt);
      const bl = t % 3.7, shut = bl < .16 ? Math.sin(bl / .16 * Math.PI) : 0, gx = Math.sin(t * .8) * .05, squint = Math.max(0, -mood) * .1;
      eyes.forEach((e, i) => { const sh = Math.max(shut, i * wink); e.up.rotation.x = lerp(squint * .8 - .235 - loud * .16, .2, sh); e.lo.rotation.x = Math.PI + .225 - squint * .5 - sh * .2 - i * wink * .1; e.b.rotation.set(.04, gx, 0); });
      arms.forEach((a, i) => { a.at.lerp(at[i], 1 - Math.exp(-(a.fast ? 30 : 9) * dt)); a.curl += (curl[i] - a.curl) * (1 - Math.exp(-9 * dt)); a.sh.set(a.s * 1.66, 2.98, 0).applyAxisAngle(X, lean); const on = rest(a, lean);
        const el = a.sh.clone().lerp(a.at, .5).add(V(a.s * out[i], -.45 - i * drop, -.15 + i * drop * .3)); a.el.position.copy(el); span(a.up, a.sh, el); span(a.lo, el, a.at); a.cap.position.copy(a.sh); a.cap.quaternion.copy(a.up.quaternion); a.wr.position.copy(a.at);
        a.hand.g.position.copy(a.at); a.hand.g.quaternion.setFromUnitVectors(V(0, 1, 0), tmp.subVectors(a.at, el).normalize()); a.hand.g.rotateY(twist[i]);
        if (on) { fwd.copy(tmp); fwd.z += .9; fwd.addScaledVector(nrm, -fwd.dot(nrm)).normalize(); nrm.negate(); a.hand.g.quaternion.slerp(flat.setFromRotationMatrix(turned.makeBasis(across.crossVectors(fwd, nrm), fwd, nrm)), on); } a.hand.curl(lerp(a.curl, .2, on)); }); },
  };
}
