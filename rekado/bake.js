// Drawing a thousand small meshes is slow, so everything under root that shares a material becomes one mesh.
// free: the parts that move or hide by themselves. Each stays an object of its own, and what hangs on it is joined on it.
import * as THREE from './three.min.js';
const plain = THREE.Object3D.prototype.onBeforeRender;
export function bake(root, free = []) {
  const hosts = new Set([root, ...free]), sets = new Map(), gone = new Set(), v = new THREE.Vector3(), N = new THREE.Matrix3(); root.updateWorldMatrix(true, true);
  root.traverse(m => {
    if (!m.isMesh || m.isInstancedMesh || hosts.has(m) || m.onBeforeRender !== plain || m.geometry.userData.far) return;
    let h = m.parent; while (!hosts.has(h)) h = h.parent;
    const g = m.geometry, M = new THREE.Matrix4().copy(h.matrixWorld).invert().multiply(m.matrixWorld), end = Math.min(g.drawRange.count, (g.index || g.attributes.position).count);
    for (const { start, count, materialIndex: i } of Array.isArray(m.material) ? g.groups : [{ start: 0, count: end }]) {
      const mat = i === undefined ? m.material : m.material[i], k = [h.id, mat.id, m.castShadow, m.receiveShadow, !!g.attributes.color].join();
      if (!sets.has(k)) sets.set(k, { h, mat, L: [] }); sets.get(k).L.push({ m, g, M, from: start, to: Math.min(start + count, end) }); }
  });
  for (const { h, mat, L } of sets.values()) {
    if (L.length < 2 && !Array.isArray(L[0].m.material)) continue;   // nothing to join it with
    const I = [], P = { position: [], normal: [], uv: [], raw: [], ...(L[0].g.attributes.color && { color: [] }) }; let n = 0;
    for (const { m, g, M, from, to } of L) { const A = g.attributes, seen = new Map(); N.getNormalMatrix(M); gone.add(m);
      for (let k = from; k < to; k++) { const q = g.index ? g.index.getX(k) : k; let at = seen.get(q);
        if (at === undefined) { seen.set(q, at = n++); v.fromBufferAttribute(A.position, q).applyMatrix4(M); P.position.push(v.x, v.y, v.z); v.fromBufferAttribute(A.normal, q).applyMatrix3(N).normalize(); P.normal.push(v.x, v.y, v.z);
          for (const [a, to] of [[A.raw || A.position, P.raw], [A.color, P.color]]) if (to) to.push(a.getX(q), a.getY(q), a.getZ(q)); P.uv.push(A.uv ? A.uv.getX(q) : 0, A.uv ? A.uv.getY(q) : 0); }
        I.push(at); } }
    const g = new THREE.BufferGeometry(), b = new THREE.Mesh(g, mat); for (const k in P) g.setAttribute(k, new THREE.Float32BufferAttribute(P[k], k === 'uv' ? 2 : 3)); g.setIndex(I);
    b.castShadow = L[0].m.castShadow; b.receiveShadow = L[0].m.receiveShadow; b.matrixAutoUpdate = false; h.add(b);
  }
  for (const m of gone) { if (m.children.some(k => !gone.has(k))) throw Error('bake: a free part hangs on a joined one'); m.removeFromParent(); m.geometry.dispose(); }
  return root;
}
