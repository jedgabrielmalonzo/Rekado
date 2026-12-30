// Everything on the table that breaks: what it looks like whole, and the pieces it leaves. Those are cut like any ingredient.
import * as THREE from './three.min.js';
import { paint, glc as c } from './food.js';
import { slicePart } from './slice.js';

export function makeCrockery({ add, std, lathe, canvasTex, buildGeo }) {
  const soup = g => { const q = g.index ? g.toNonIndexed() : g; return { p: [...q.attributes.position.array], n: [...q.attributes.normal.array] }; };
  const whole = (geo, mats) => ({ skin: soup(geo), flesh: { p: [], n: [] }, mats }), pts = p => p.map(([x, y]) => new THREE.Vector2(x, y)), rod = (r, l, seg = 8) => new THREE.CylinderGeometry(r, r, l, seg);
  // hollow ware breaks into wedges of its own profile, with the broken edge filled in. layers: [profile, skin, edge]
  const wedges = (at, ...layers) => at.slice(1).map((b, i) => layers.map(([prof, skin, edge]) => { const a = at[i], P = pts(prof), cap = q => soup(new THREE.ShapeGeometry(new THREE.Shape(P)).rotateY(q - Math.PI / 2)), A = cap(a), B = cap(b);
    return { skin: soup(new THREE.LatheGeometry(P, 10, a, b - a)), flesh: { p: [...A.p, ...B.p], n: [...A.n, ...B.n] }, mats: [skin, edge] }; }));
  const split = (L, ...planes) => planes.reduce((L, [x, y, z, d]) => { const l = Math.hypot(x, y, z); return L.flatMap(P => { const A = [], B = [];
    for (const p of P) slicePart(p, [x / l, y / l, z / l], d / l).forEach((q, i) => { if (q.skin.p.length + q.flesh.p.length) (i ? B : A).push({ ...q, mats: p.mats }); }); return [A, B].filter(q => q.length); }); }, L);
  const SIX = [0, .9, 2.1, 2.9, 4.1, 5.2, 6.283], FIVE = [0, 1.3, 2.4, 3.9, 5, 6.283];
  const china = std({ color: '#f8f6ef', roughness: .2, side: 2 }), edge = std({ color: '#d9cdb4', roughness: .9, side: 2 }), blue = std({ color: '#1f5fa8', side: 2 }), glass = std({ color: '#d9f0ee', roughness: .04, transparent: true, opacity: .24 });
  const label = (w, txt, color) => std({ roughness: .7, map: canvasTex(w, 128, g => { g.fillStyle = color; g.fillRect(0, 0, w, 128); g.fillStyle = '#fff'; g.font = '54px Londrina, sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) g.fillText(txt, w / 6 + i * w / 3, 87); }) });
  const tint = color => [std({ color, roughness: .12, side: 2 }), std({ color: new THREE.Color(color).lerp(new THREE.Color('#fff'), .35), roughness: .1, side: 2 })];

  // toyo, suka, patis: coloured glass that breaks into solid chunks
  const BOTTLE = [[0, 0], [.42, 0], [.45, .08], [.45, 1.35], [.17, 1.85], [.17, 2.25], [0, 2.25]];
  const bottle = (x, z, body, cap, color, txt, s = 1) => ({ x, z, s, r: .45, h: 2.46 * s, juice: body, wet: 1.05,
    look(g) { add(lathe(BOTTLE), std({ color: body, roughness: .08 }), 0, 0, 0, g); add(rod(.2, .28, 20), std({ color: cap }), 0, 2.32, 0, g); add(new THREE.CylinderGeometry(.46, .46, .75, 32, 1, true), label(512, txt, color), 0, .72, 0, g).rotation.y = Math.PI / 6 * 5 + .25; },
    bits: () => split([[whole(lathe(BOTTLE, 24), tint(body)), whole(rod(.462, .75, 24).translate(0, .72, 0), tint(color)), whole(rod(.2, .28, 16).translate(0, 2.32, 0), tint(cap))]], [.3, 1, .15, 1.42], [1, .35, .4, .28], [-.5, .6, 1, .4]) });

  // sawsawan
  const DISH = [[0, .04], [.45, .04], [.95, .42], [1, .42], [.5, 0], [0, 0]];
  const dish = { x: 6.1, z: .4, r: 1, h: .45, juice: '#2b1006', wet: .85, lie: [.05, .3],
    look(g) { add(lathe(DISH), std({ color: '#f8f6ef', roughness: .15, side: 2 }), 0, 0, 0, g); add(new THREE.CircleGeometry(.72, 28).rotateX(-Math.PI / 2), std({ color: '#2b1006', roughness: .06 }), 0, .27, 0, g); add(new THREE.TorusGeometry(.97, .035, 6, 40).rotateX(Math.PI / 2), std({ color: '#1f5fa8' }), 0, .42, 0, g); },
    bits: () => wedges(SIX, [DISH, china, edge], [[[.93, .42], [.97, .455], [1.01, .42], [.97, .385], [.93, .42]], blue, blue]) };

  // palayok: a clay pot, black from the fire below and orange above
  const POT = [[0, 0], [.55, 0], [1, .34], [1.18, .78], [1.06, 1.16], [.8, 1.36], [.78, 1.44], [.96, 1.6], [.88, 1.62], [.68, 1.45], [.7, 1.32], [.95, 1.1], [1.06, .76], [.9, .42], [.5, .12], [0, .1]], LID = [[0, 1.5], [.7, 1.5], [.9, 1.6], [.86, 1.67], [.5, 1.82], [.16, 1.9], [.14, 1.98], [.25, 2.06], [.2, 2.15], [0, 2.17]];
  const clay = paint(`vec3 k=mix(${c('#2b150d')},${c('#b4532a')},smoothstep(.1,.85,p.y+ns(p*4.)*.4));k=mix(k,${c('#d98a55')},smoothstep(1.4,1.62,p.y)*.5);return k*(.86+.24*ns(p*vec3(3.,26.,3.)));`, .82), broken = std({ color: '#d58350', roughness: .95, side: 2 });
  const palayok = { far: -9.6, near: 7.7, z: -3.6, r: 1.2, h: 2.17, juice: '#6b2f12', chip: '#c8683a', wet: 1.3, lie: [.5, 1.3], clay: 1,
    look(g) { add(lathe(POT), clay, 0, 0, 0, g); add(lathe(LID), clay, 0, 0, 0, g); },
    bits: () => [...split(wedges(FIVE, [POT, clay, broken]), [.2, 1, .1, .85]), ...split([[whole(lathe(LID, 28), [clay, broken])]], [1, .1, .35, .1], [-.3, .1, 1, -.05])] };

  // itlog na pula: salted eggs with a red shell, one of them cut open
  const CUP = [[0, 0], [.5, 0], [.56, .08], [.9, .34], [1.02, .62], [.95, .64], [.82, .4], [.48, .16], [0, .14]], teal = std({ color: '#2f9284', roughness: .22, side: 2 });
  const shell = new THREE.SphereGeometry(1, 20, 14); { const a = shell.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i), k = .31 * (1 - .15 * z); a.setXYZ(i, a.getX(i) * k, a.getY(i) * k, z * .4); } shell.computeVertexNormals(); }
  const red = std({ color: '#b81a50', roughness: .32 }), inside = paint(`float r=length(p*vec3(1.,1.,.86)+vec3(0.,0.,.03));return mix(mix(${c('#e2600a')},${c('#f7921a')},ns(p*22.)),${c('#fffaf0')},smoothstep(.165,.18,r));`, .4), egg = whole(shell, [red, inside]), half = { ...slicePart(egg, [0, 1, 0], 0)[1], mats: egg.mats };
  const NEST = [[egg, -.42, .46, .16, .5], [egg, .14, .46, .45, 1.9], [egg, .47, .46, -.1, 2.9], [egg, -.05, .48, -.42, 5], [half, .02, .86, .06, 1.2]];
  const eggs = { far: -9.7, near: 6.9, z: -1.15, r: 1.02, h: 1, juice: '#fff3d6', wet: .8, lie: [.05, .35],
    look(g) { add(lathe(CUP), teal, 0, 0, 0, g); for (const [e, x, y, z, a] of NEST) { const m = add(buildGeo(e), e.mats, x, y, z, g); m.rotation.set(e === half ? .5 : 0, a, 0, 'XYZ'); } },
    bits: () => [...wedges(FIVE, [CUP, teal, edge]), ...NEST.map(([e, ...at]) => Object.assign([e], { spot: at }))] };

  // sago't gulaman
  const TUMBLER = [[0, 0], [.32, 0], [.36, .05], [.48, 1.15], [.44, 1.15], [.32, .09], [0, .08]], straw = color => std({ color, roughness: .5 }), sago = std({ color: '#f3e4c6', roughness: .25 }), jelly = std({ color: '#3d120c', roughness: .15 });
  const DOTS = Array.from({ length: 9 }, (_, i) => [Math.cos(i * 2.4) * .29 * Math.sqrt((i + .6) / 9), .93, Math.sin(i * 2.4) * .29 * Math.sqrt((i + .6) / 9)]), pearl = new THREE.SphereGeometry(.085, 10, 8);
  const drink = { far: -8.8, near: 6.9, z: .3, r: .48, h: 1.3, juice: '#8a4a18', wet: .75, lie: [1, 1.6],
    look(g) { add(lathe(TUMBLER), glass, 0, 0, 0, g, false); add(lathe([[0, .09], [.315, .1], [.415, .9], [0, .9]]), std({ color: '#a34f12', roughness: .1 }), 0, 0, 0, g); DOTS.forEach(([x, y, z], i) => i % 3 ? add(pearl, sago, x, y, z, g) : add(new THREE.BoxGeometry(.15, .15, .15), jelly, x, y, z, g).rotation.set(i, i, 0)); add(rod(.045, 1.6), straw('#e8281e'), .1, .98, -.05, g).rotation.set(-.12, 0, -.22); },
    bits: () => [...wedges(FIVE, [TUMBLER, glass, glass]), [whole(rod(.045, 1.6).translate(0, .9, 0), [straw('#e8281e'), sago])], ...DOTS.filter((_, i) => i % 3).map(at => Object.assign([whole(pearl, [sago, sago])], { spot: [...at, 0] }))] };

  // a pitcher of calamansi juice
  const JUG = [[0, 0], [.5, 0], [.57, .06], [.7, .55], [.65, 1.05], [.5, 1.42], [.5, 1.58], [.64, 1.84], [.59, 1.84], [.45, 1.6], [.45, 1.42], [.6, 1.04], [.65, .55], [.52, .1], [0, .08]], handle = new THREE.TorusGeometry(.4, .07, 8, 20, Math.PI).rotateZ(-Math.PI / 2).translate(.55, 1.02, 0).rotateY(-.5);
  const ice = std({ color: '#f6ffff', roughness: .08, transparent: true, opacity: .7 }), cube = new THREE.BoxGeometry(.27, .27, .27), rind = std({ color: '#5f9a2a', roughness: .4 }), pulp = std({ color: '#eef0a4', roughness: .4 });
  const pitcher = { far: -7.15, near: 7, z: -4.05, r: .72, h: 1.84, juice: '#d9d060', wet: 1.05, lie: [.8, 1.5],
    look(g) { add(lathe(JUG), glass, 0, 0, 0, g, false); add(handle, glass, 0, 0, 0, g, false); add(lathe([[0, .09], [.51, .1], [.635, .55], [.585, 1.04], [.52, 1.24], [0, 1.24]]), std({ color: '#d9d060', roughness: .1 }), 0, 0, 0, g); for (const [x, z, a] of [[-.2, .1, .4], [.18, -.16, 1.1], [.12, .24, 2]]) add(cube, ice, x, 1.25, z, g, false).rotation.set(a, a * 2, .3);
      for (const [x, z] of [[-.16, -.24], [.3, .05]]) { add(rod(.17, .05, 20), rind, x, 1.27, z, g); add(rod(.14, .06, 20), pulp, x, 1.272, z, g); } },
    bits: () => [...wedges(FIVE, [JUG, glass, glass]), [whole(handle, [glass, glass])], ...[0, 1, 2].map(i => Object.assign([whole(cube, [ice, ice])], { spot: [i * .2 - .2, 1.2, i % 2 * .2, i] }))] };

  // atsara and bagoong, in jars
  const JAR = [[0, 0], [.64, 0], [.76, .08], [.8, .2], [.8, 1.15], [.66, 1.38], [.66, 1.5], [.6, 1.5], [.6, 1.36], [.73, 1.13], [.73, .2], [.62, .09], [0, .08]], FILL = [[0, .09], [.61, .1], [.72, .2], [.72, 1.12], [.6, 1.34], [0, 1.34]];
  const jar = (o, txt, color, lid, food, fill) => ({ jar: 1, r: .82, h: 1.72, juice: food, wet: 1.1, lie: [.7, 1.5], ...o,
    look(g) { add(lathe(JAR), glass, 0, 0, 0, g, false); add(lathe(FILL), fill, 0, 0, 0, g); add(rod(.74, .27, 32), std({ color: lid, roughness: .35 }), 0, 1.59, 0, g); add(new THREE.CylinderGeometry(.815, .815, .56, 40, 1, true), label(1024, txt, color), 0, .66, 0, g).rotation.y = Math.PI / 6 * 5 + o.turn; },
    bits: () => { const m = std({ color: food, roughness: .5, side: 2 }); return [...wedges(FIVE, [JAR, glass, glass]), Object.assign([whole(rod(.74, .27, 28), tint(lid))], { spot: [0, 1.5, 0, 0], lie: [.1, .4] }), ...split([[whole(lathe(FILL, 24), [m, m])]], [.2, 1, .1, .7], [1, .2, .3, .05])]; } });
  const shreds = std({ roughness: .5, map: canvasTex(512, 256, g => { g.fillStyle = '#e9c878'; g.fillRect(0, 0, 512, 256); for (let i = 0; i < 520; i++) { g.strokeStyle = ['#f7e6b0', '#fff3cf', '#dcae52', '#f08a24', '#d8431c', '#6d9a35'][i % 13 < 9 ? i % 3 : 3 + i % 3]; g.lineWidth = 3 + Math.random() * 4; g.lineCap = 'round'; const x = Math.random() * 512, y = Math.random() * 256, a = Math.random() * 6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 22, y + Math.sin(a) * 22, x + Math.cos(a + .7) * 40, y + Math.sin(a + .7) * 40); g.stroke(); } }) });

  // the good plates
  const PLATE = [[0, 0], [.6, 0], [1, .17], [1.05, .21], [1, .23], [.6, .07], [0, .07]], LINE = [[.98, .2], [1.045, .185], [1.07, .22], [1.02, .25], [.98, .2]], rims = ['#1f5fb8', '#d8201a', '#13756c'].map(color => std({ color, roughness: .3, side: 2 }));
  const plates = { far: 9.6, near: 7.8, z: -1.1, r: 1.07, h: .85, juice: '#e9f2f4', wet: .01, lie: [.05, .3],
    look(g) { for (let i = 0; i < 6; i++) { const x = Math.sin(i * 2.3) * .05, z = Math.cos(i * 1.9) * .05; add(lathe(PLATE), china, x, i * .115, z, g); add(lathe(LINE, 48), rims[i % 3], x, i * .115, z, g, false); } },
    bits: () => [0, 1, 2].flatMap(i => wedges([0, 1.9, 4, 6.283].map(a => a + i * .7), [PLATE, china, edge], [LINE, rims[i], rims[i]]).map(P => Object.assign(P, { spot: [0, i * .25, 0, 0] }))) };

  // a cold orange soda with a straw
  const SODA = [[0, 0], [.27, 0], [.32, .05], [.32, .6], [.26, .8], [.3, 1], [.14, 1.46], [.13, 1.76], [.17, 1.78], [.17, 1.86], [0, 1.86]];
  const soda = { far: 8.95, near: 7.4, z: .95, r: .32, h: 1.95, juice: '#ee6a14', wet: .8,
    look(g) { add(lathe(SODA), std({ color: '#ee6a14', roughness: .08 }), 0, 0, 0, g); add(rod(.327, .3, 32), std({ color: '#fff8ea', roughness: .5 }), 0, .36, 0, g); add(rod(.045, 1.1), straw('#fff8ea'), .05, 2.02, 0, g).rotation.z = -.14; },
    bits: () => [...split([[whole(lathe(SODA, 20), tint('#ee6a14')), whole(rod(.33, .3, 20).translate(0, .36, 0), tint('#fff8ea'))]], [.3, 1, .15, 1.1], [1, .35, .4, .2], [-.5, .6, 1, .35]), [whole(rod(.045, 1.4).translate(0, .8, 0), [straw('#fff8ea'), straw('#fff8ea')])]] };

  // far: where it stands on a wide screen, near: the closest it may come to the middle on a narrower one. First come, first served
  return [bottle(4.4, -4, '#1c0c06', '#d8201a', '#d8201a', 'TOYO'), bottle(5.6, -3.9, '#d9e3c8', '#13756c', '#13756c', 'SUKA', 1.05), bottle(6.8, -3.7, '#9c4a10', '#f2c230', '#b8860b', 'PATIS', .95), dish,
    palayok, eggs, drink, pitcher, jar({ far: 8.4, near: 8.1, z: -3.8, turn: .2 }, 'ATSARA', '#2f7d3a', '#d8201a', '#ecc46a', shreds), plates, soda, jar({ far: 10.6, near: 9.75, z: -3.35, s: .8, r: .68, h: 1.4, turn: -.15 }, 'BAGOONG', '#7a2340', '#f2c230', '#6e2430', std({ color: '#6e2430', roughness: .35 }))]
    .map(o => { const g = new THREE.Group(); o.look(g); return { s: 1, lie: [1.2, 1.8], ...o, g }; });
}
