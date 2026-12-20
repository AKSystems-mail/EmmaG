import * as THREE from 'three';

// The moving parts inside the baked models/works GLBs. The windmill's rotor is the boards
// and cloth round its hub; the bell is whatever hangs below the headstock. Numbers are
// shares of the model height, measured off the two files (tool/spin-check.mjs checks them).
export const SPIN = {
  windmill: { mats: ['Wood', 'Fabric'], hub: [0, 0.586], r: 0.3, zmin: 0.12 },
  belltower: { mats: ['Bell'], top: 0.728 },
};

// Split the parts that move out of the fitted [{ geo, mat }] list. Islands are welded by
// position and kept whole, so a board or the bell is never cut in half.
export function spinSplit(id, ps, h) {
  const def = SPIN[id];
  if (!def) return null;
  const stay = [], mov = [];
  for (const p of ps) {
    if (!def.mats.includes(p.mat && p.mat.name)) { stay.push(p); continue; }
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo;
    const pos = g.attributes.position, n = pos.count;
    const par = new Int32Array(n);
    for (let i = 0; i < n; i++) par[i] = i;
    const find = (a) => { while (par[a] !== a) { par[a] = par[par[a]]; a = par[a]; } return a; };
    const join = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    const weld = new Map();
    for (let i = 0; i < n; i++) {
      const k = `${Math.round(pos.getX(i) * 4096)},${Math.round(pos.getY(i) * 4096)},${Math.round(pos.getZ(i) * 4096)}`;
      if (weld.has(k)) join(i, weld.get(k)); else weld.set(k, i);
    }
    for (let t = 0; t < n; t += 3) { join(t, t + 1); join(t, t + 2); }
    const isl = new Map();
    for (let i = 0; i < n; i++) {
      const r = find(i);
      let o = isl.get(r);
      if (!o) { o = { c: new THREE.Vector3(), bb: new THREE.Box3(), n: 0 }; isl.set(r, o); }
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      o.c.add(v); o.bb.expandByPoint(v); o.n++;
    }
    const moves = new Map();
    for (const [r, o] of isl) {
      o.c.multiplyScalar(1 / o.n);
      moves.set(r, def.r !== undefined
        ? o.c.z > def.zmin * h && Math.hypot(o.c.x - def.hub[0] * h, o.c.y - def.hub[1] * h) < def.r * h
        : o.bb.max.y < def.top * h);
    }
    const mt = [], st = [];
    for (let t = 0; t < n; t += 3) (moves.get(find(t)) ? mt : st).push(t);
    if (!mt.length) { stay.push(p); continue; }
    const slice = (tris) => {
      const g2 = new THREE.BufferGeometry();
      for (const a of ['position', 'normal']) {
        const s = g.attributes[a];
        if (!s) continue;
        const arr = new Float32Array(tris.length * 3 * s.itemSize);
        let o = 0;
        for (const t of tris) for (let k = 0; k < 3; k++) {
          arr.set(s.array.subarray((t + k) * s.itemSize, (t + k + 1) * s.itemSize), o);
          o += s.itemSize;
        }
        g2.setAttribute(a, new THREE.BufferAttribute(arr, s.itemSize));
      }
      return g2;
    };
    mov.push({ geo: slice(mt), mat: p.mat });
    if (st.length) stay.push({ geo: slice(st), mat: p.mat });
  }
  return { stay, mov };
}
