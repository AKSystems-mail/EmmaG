// Run: node tool/spin-check.mjs — checks the windmill rotor and belltower bell split rules
// against the two shipped GLBs (shares of their height; see src/spin.js).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import fs from 'fs';
import assert from 'assert';
import { spinSplit } from '../src/spin.js';

const partsOf = (gl) => { gl.scene.updateMatrixWorld(true); const out = []; gl.scene.traverse((o) => { if (o.isMesh) out.push({ geo: o.geometry.clone().applyMatrix4(o.matrixWorld), mat: o.material }); }); return out; };
const fitAll = (ps, h) => {
  const box = new THREE.Box3();
  for (const p of ps) { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox); }
  const k = h / box.getSize(new THREE.Vector3()).y;
  const dx = -(box.min.x + box.max.x) / 2, dy = -box.min.y, dz = -(box.min.z + box.max.z) / 2;
  for (const p of ps) p.geo.translate(dx, dy, dz).scale(k, k, k);
  return ps;
};
const load = (n) => new Promise((res, rej) => {
  const b = fs.readFileSync(`public/models/works/${n}.glb`).buffer;
  new GLTFLoader().parse(b, '', (gl) => res(fitAll(partsOf(gl), 1)), rej);
});
const boxOf = (ps) => { const b = new THREE.Box3(); for (const p of ps) { p.geo.computeBoundingBox(); b.union(p.geo.boundingBox); } return b; };

const wm = spinSplit('windmill', await load('windmill'), 1);
const wb = boxOf(wm.mov), ws = boxOf(wm.stay);
console.log('windmill mov x', wb.min.x.toFixed(3), wb.max.x.toFixed(3), 'y', wb.min.y.toFixed(3), wb.max.y.toFixed(3), 'z', wb.min.z.toFixed(3), wb.max.z.toFixed(3), '| stay y', ws.max.y.toFixed(3), 'z', ws.max.z.toFixed(3));
assert(wb.max.x > 0.39 && wb.min.x < -0.39, 'rotor reaches the sail tips');
assert(wb.min.y > 0.15 && wb.min.y < 0.2 && wb.max.y > 0.95, 'rotor is the hub-to-tip disc, not the crate at its foot');
assert(wb.min.z > 0.13, 'crate (z 0.10-0.21) must stay put');
assert(wm.stay.some((p) => p.mat.name === 'Stone' && p.geo.attributes.position.count > 100), 'the tower stays');

const bt = spinSplit('belltower', await load('belltower'), 1);
const bb = boxOf(bt.mov), bs = boxOf(bt.stay.filter((p) => p.mat.name === 'Bell'));
console.log('belltower mov y', bb.min.y.toFixed(3), bb.max.y.toFixed(3), '| stay Bell y', bs.max.y.toFixed(3), 'x', bs.max.x.toFixed(3));
assert(bb.min.y > 0.57 && bb.min.y < 0.60 && bb.max.y < 0.725, 'the bell body and its loop swing');
assert(bs.max.y > 0.73 && bs.max.y < 0.74, 'the headstock stays');
console.log('spin split OK');
