// The island on the other side of the portal.
//
// The stone giant built it while he slept, so it is made of the same twelve
// things over and over: earth, wood, stone, and the seven colours the relics
// were. Nothing here is a texture — every block is flat vertex colour, which is
// what keeps the whole world a few kilobytes of code instead of a texture atlas.
//
// This module owns ONE thing: turning a seed into blocks. It knows nothing about
// Emma, the camera or the save file. main.js hands it edits and asks it where the
// floor is.

import * as THREE from 'three';
import { portalGlow } from './portal.js';

export const S = 304;       // blocks across; 1 block = 1 m (10x the area of the 96 x 96 walkthrough)
export const H = 16;        // how deep the world goes, underground included
export const CH = 32;       // chunk width -> 10 x 10 = 100 chunks, and cull() drops the ones past the fog
export const NCH = Math.ceil(S / CH);

// the id stays "bramble" so old saves keep loading; the word she reads is "Bushes"
export const B = { air: 0, grass: 1, dirt: 2, log: 3, plank: 4, stone: 5, cobble: 6, sand: 7, brick: 8, leaves: 9, crystal: 10, bramble: 11, glow: 12 };
export const NAME = { 1: 'Grass', 2: 'Earth', 3: 'Log', 4: 'Plank', 5: 'Stone', 6: 'Cobble', 7: 'Sand', 8: 'Brick', 9: 'Leaves', 10: 'Crystal', 11: 'Bushes', 12: 'Lantern' };
export const COL = {
  1: 0x7cb85a, 2: 0x8a6a46, 3: 0x563a24, 4: 0xc9a068, 5: 0xa8a8a0,
  6: 0x8e8e88, 7: 0xe4d5a6, 8: 0xd08a5a, 9: 0x4f9440, 10: 0xa8e6ff, 11: 0x3f6b32, 12: 0xffe2a0,
};
// the seven relics, in ring order: each pad is dressed in its relic's colour
const RELIC_COL = [0xa0d875, 0xd8b27a, 0xc9d4e6, 0xa8e6ff, 0xffd76e, 0xf6e7c8, 0xffc46b];
const SECTION = ['Grove', 'Timber', 'Quarry', 'Cave', 'Crossing', 'Sky', 'Workshop'];
const WATER_Y = 2;

// deterministic noise: the same seed has to give the same island on every device,
// and Math.random() does not
function hash(x, y, z, s) {
  let h = s ^ 0x9e3779b9;
  h = Math.imul(h ^ x, 0x85ebca6b); h ^= h >>> 13;
  h = Math.imul(h ^ y, 0xc2b2ae35); h ^= h >>> 16;
  h = Math.imul(h ^ z, 0x27d4eb2f); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

export function makeIsle(seed = 1, edits = {}) {
  const grid = new Uint8Array(S * S * H);
  const cols = new Uint8Array(S * S);      // highest solid block per column, +1 = bare
  const inside = (x, z) => x >= 0 && z >= 0 && x < S && z < S;
  const at = (x, y, z) => (inside(x, z) && y >= 0 && y < H) ? grid[(y * S + z) * S + x] : 0;

  // ---------------------------------------------------------------- generation
  // The shape is a height field, then a rule: no column is more than one block
  // taller than a neighbour. She can step exactly one block, so that rule is the
  // difference between an island she can walk across and a staircase she cannot.
  const cx = S / 2, cz = S / 2, sea = 139;
  // every horizontal measure below is the 96 x 96 walkthrough's layout scaled by K, so the
  // 304 x 304 island is the same shape with more room: hub 38-54 m, pads 28 m at 95 m, coast 139 m
  const K = S / 96;
  const padR = 28, padDist = 95;
  const lift = [0, 1, -2, 2, 0, 3, 1];        // quarry digs down, sky stands up
  const padAt = (i) => {
    const a = -Math.PI / 2 + i * Math.PI * 2 / 7;
    return { i, x: Math.round(cx + Math.cos(a) * padDist), z: Math.round(cz + Math.sin(a) * padDist) };
  };
  const pads = SECTION.map((_, i) => padAt(i));
  const smooth = THREE.MathUtils.smoothstep;

  // value noise, bilinear: a hill that rolls instead of a per-block dice roll
  const noise = (x, z, sc, sd) => {
    const fx = x / sc, fz = z / sc;
    const x0 = Math.floor(fx), z0 = Math.floor(fz);
    const u = fx - x0, v = fz - z0;
    const su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    const a = hash(x0, 0, z0, sd), b = hash(x0 + 1, 0, z0, sd);
    const c2 = hash(x0, 0, z0 + 1, sd), d = hash(x0 + 1, 0, z0 + 1, sd);
    return (a * (1 - su) + b * su) * (1 - sv) + (c2 * (1 - su) + d * su) * sv;
  };

  const hm = new Int16Array(S * S).fill(-1);   // -1 is sea
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
    const r = Math.hypot(x - cx, z - cz);
    const edge = sea + (noise(x, z, 26 * K, seed) - 0.5) * 7 * K;   // a coast that is not a circle
    if (r > edge) continue;
    let h = 4 + (noise(x, z, 22 * K, seed + 3) - 0.5) * 2.2 + (noise(x, z, 9 * K, seed + 4) - 0.5) * 1.1;
    const hubW = 1 - smooth(r, 12 * K, 17 * K);
    h = h * (1 - hubW) + 5 * hubW;                          // the hub she arrives on is flat
    for (const p of pads) {
      const w = 1 - smooth(Math.hypot(x - p.x, z - p.z), padR - 3, padR + 4);
      if (w > 0) h = h * (1 - w) + (5 + lift[p.i]) * w;     // pads are flat, eased into the land
    }
    h = h * (1 - smooth(r, edge - 7 * K, edge)) + 2 * smooth(r, edge - 7 * K, edge);
    hm[z * S + x] = Math.max(1, Math.round(h));
  }
  // the one-block rule, applied until nothing changes
  for (let pass = 0; pass < 48; pass++) {
    let changed = false;
    for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
      const i = z * S + x, h = hm[i];
      if (h < 0) continue;
      if (x === 0 || z === 0 || x === S - 1 || z === S - 1) { if (h > 2) { hm[i] = 2; changed = true; } continue; }
      for (const [ox, oz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const hn = hm[(z + oz) * S + (x + ox)];
        if (hn >= 0 && h > hn + 1) { hm[i] = hn + 1; changed = true; break; }
      }
    }
    if (!changed) break;
  }

  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
    const h = hm[z * S + x];
    if (h < 0) { fill(x, z, 1, B.sand); continue; }          // sea floor, under the water plane
    fill(x, z, h, h <= 3 ? B.sand : (h >= 6 ? B.stone : B.grass));
  }

  function fill(x, z, h, top) {
    for (let y = 0; y < Math.min(h, H); y++) grid[(y * S + z) * S + x] = y === h - 1 ? top : (y >= h - 3 ? B.dirt : B.stone);
  }
  function put(x, y, z, id) { if (inside(x, z) && y >= 0 && y < H) grid[(y * S + z) * S + x] = id; }
  function surfaceTop(x, z) {
    for (let y = H - 1; y >= 0; y--) { const b = at(x, y, z); if (b && b !== B.leaves) return y + 1; }
    return 0;
  }

  // each pad wears its relic: its own surface block and one landmark that says which
  // piece of the island this was
  pads.forEach((p, i) => {
    const base = hm[p.z * S + p.x] > 0 ? hm[p.z * S + p.x] : 5 + lift[i];
    const top = [B.grass, B.log, B.stone, B.crystal, B.plank, B.sand, B.brick][i]   // brick is the workshop floor;
    for (let x = p.x - padR; x <= p.x + padR; x++) for (let z = p.z - padR; z <= p.z + padR; z++) {
      if (!inside(x, z) || Math.hypot(x - p.x, z - p.z) > padR) continue;
      put(x, surfaceTop(x, z) - 1, z, top);
    }
    const y = surfaceTop(p.x, p.z);
    if (i === 0) tree(p.x, y, p.z, seed + 1);
    if (i === 1) for (let k = 0; k < 4; k++) put(p.x, y + k, p.z, B.log);
    if (i === 3) { put(p.x, y, p.z, B.crystal); put(p.x, y + 1, p.z, B.crystal); put(p.x + 1, y, p.z, B.crystal); }
    if (i === 5) { put(p.x, y, p.z, B.glow); put(p.x, y + 1, p.z, B.glow); }
    if (i === 6) { put(p.x, y, p.z, B.plank); put(p.x - 1, y, p.z, B.plank); put(p.x + 1, y, p.z, B.plank); }
    const ox = p.x + Math.round(5 * K), oz = p.z + Math.round(5 * K);   // one small thing in every paddock
    const oy = surfaceTop(ox, oz);
    if (i === 2 || i === 4) for (let k = 0; k < 3; k++) put(ox, oy + k, oz, i === 2 ? B.cobble : B.stone);
    if (i === 4 || i === 5) tree(ox, oy, oz, seed + i + 9);
    if (i === 0) put(ox, oy, oz, B.leaves);
  });

  // the way home. Three wide, four tall, unbreakable like crystal and glow,
  // because a door she can knock down is a door she can lose
  const door = { x: Math.round(cx), z: Math.round(cz) - Math.round(9 * K) };
  {
    const dy = surfaceTop(door.x, door.z);
    door.y = dy;
    for (let k = 0; k < 3; k++) { put(door.x - 2, dy + k, door.z, B.glow); put(door.x + 2, dy + k, door.z, B.glow); }
    for (let dx = -2; dx <= 2; dx++) put(door.x + dx, dy + 3, door.z, B.glow);   // three wide: unmistakable from across the hub
  }

  function tree(x, h, z, sd) {
    const th = 5 + Math.round(hash(x, 0, z, sd) * 2);
    for (let y = 0; y < th; y++) put(x, h + y, z, B.log);
    // two rings and a cap: enough silhouette to read as a tree from the hub, and
    // cheap enough that a pad can hold more than one
    for (const [dy, rr] of [[th - 2, 2], [th, 1], [th + 1, 1], [th + 2, 0]]) {
      for (let dx = -rr; dx <= rr; dx++) for (let dz = -rr; dz <= rr; dz++) {
        if (Math.abs(dx) + Math.abs(dz) > rr + 1) continue;
        if (dx === 0 && dz === 0 && dy <= th - 1) continue;
        if (at(x + dx, h + dy, z + dz) === B.air) put(x + dx, h + dy, z + dz, B.leaves);
      }
    }
  }

  // the overgrowth. It is the only gate in the game: nothing is locked, the way is
  // simply full of bramble, and what she clears stays cleared.
  for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
    const top = surfaceTop(x, z);
    if (!top || at(x, top - 1, z) === B.sand) continue;
    const r = Math.hypot(x - cx, z - cz);
    if (r < 13 * K) continue;                                // the hub is clear: she has to land somewhere
    if (pads.some((p) => Math.hypot(x - p.x, z - p.z) < padR + 1)) continue;
    const n = hash(x, 7, z, seed);
    if (n > 0.94) { put(x, top, z, B.bramble); put(x, top + 1, z, B.bramble); put(x, top + 2, z, B.bramble); }
    else if (n > 0.87) { put(x, top, z, B.bramble); put(x, top + 1, z, B.bramble); }
    else if (n > 0.80) put(x, top, z, B.bramble);
    else if (n > 0.76) put(x, top, z, B.leaves);
  }

  // and the mouth of every pad is plugged with a wall of it, so the order she visits
  // them in is her own business but the way through is always a job
  for (const p of pads) {
    const a = Math.atan2(p.z - cz, p.x - cx);
    const gx = p.x - Math.cos(a) * (padR + 1), gz = p.z - Math.sin(a) * (padR + 1);
    for (let t = -10; t <= 10; t++) {                       // a 21 m mouth on a 56 m pad
      const x = Math.round(gx + Math.cos(a + Math.PI / 2) * t), z = Math.round(gz + Math.sin(a + Math.PI / 2) * t);
      let top = surfaceTop(x, z);
      while (top > 1 && at(x, top - 1, z) === B.bramble) top--;   // the plug is the top of the stack, not a layer on it
      if (!top || top >= H - 2) continue;
      put(x, top, z, B.bramble); put(x, top + 1, z, B.bramble);
      (p.gate ||= []).push(`${x},${top},${z}`, `${x},${top + 1},${z}`);
    }
  }

  // ---------------------------------------------------------------- edits
  // columns she has touched keep their real height even if it is low, or a dug hole
  // three deep would reload as a wall and shove her out of it
  const dug = new Set();
  for (const k in edits) {
    const [x, y, z] = k.split(',').map(Number);
    put(x, y, z, edits[k]); dug.add(z * S + x);
  }
  recalc();

  const key = (x, y, z) => `${x},${y},${z}`;
  function recalcCol(x, z) {
    let y = H - 1;
    while (y >= 0 && !at(x, y, z)) y--;
    cols[z * S + x] = y + 1;
  }
  function recalc() {
    for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) recalcCol(x, z);
  }

  // ---------------------------------------------------------------- collision
  // she is one metre tall and a block is one metre, so a single step up is a whole
  // block: anything higher than STEP is a wall and has to be cleared out of the way
  const BODY = 0.36, STEP = 1.05;
  // the sea and the rim of the world are walls, not floors: she cannot swim yet, so
  // the shoreline is where the island ends. A wall she cannot see is kinder than a
  // metre of water she cannot get out of.
  // topOf takes her feet height: a canopy or a roof over her head is a ceiling, not a
  // wall, so only the highest block low enough to step on counts as the floor
  const topOf = (bx, bz, py = 1e3) => {
    if (!inside(bx, bz)) return 8;
    const k = bz * S + bx;
    let t = Math.min(cols[k], Math.floor(py + STEP));
    while (t > 0 && !at(bx, t - 1, bz)) t--;
    return t <= WATER_Y && !dug.has(k) ? 8 : t;
  };
  const ground = (x, z, py) => topOf(Math.floor(x), Math.floor(z), py);
  function pushOut(x, z, py) {
    for (let it = 0; it < 3; it++) {
      let hit = false;
      const x0 = Math.floor(x - BODY), x1 = Math.floor(x + BODY);
      const z0 = Math.floor(z - BODY), z1 = Math.floor(z + BODY);
      for (let bx = x0; bx <= x1; bx++) for (let bz = z0; bz <= z1; bz++) {
        const t = topOf(bx, bz, py);
        // bramble and leaves are never a step up: a wall she can walk over is a gate
        // she never has to clear, and the overgrowth is the only gate in the game
        const top = at(bx, t - 1, bz);
        if (t <= py + STEP && top !== B.bramble && top !== B.leaves) continue;
        const ox = Math.min(x + BODY - bx, bx + 1 - (x - BODY));
        const oz = Math.min(z + BODY - bz, bz + 1 - (z - BODY));
        if (ox < oz) x += (x < bx + 0.5 ? -1 : 1) * ox;
        else z += (z < bz + 0.5 ? -1 : 1) * oz;
        hit = true;
      }
      if (!hit) break;
    }
    return [x, z];
  }

  // ---------------------------------------------------------------- looking
  // a walk along the ray through the grid. Cheaper and more exact than raycasting
  // merged geometry: the hit comes back as a block and a face, which is what
  // placing needs.
  function ray(ox, oy, oz, dx, dy, dz, max = 32) {
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len; dy /= len; dz /= len;
    let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
    const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const dtx = Math.abs(1 / (dx || 1e-9)), dty = Math.abs(1 / (dy || 1e-9)), dtz = Math.abs(1 / (dz || 1e-9));
    let tx = (dx > 0 ? x + 1 - ox : ox - x) * dtx;
    let ty = (dy > 0 ? y + 1 - oy : oy - y) * dty;
    let tz = (dz > 0 ? z + 1 - oz : oz - z) * dtz;
    let nx = 0, ny = 0, nz = 0, d = 0;
    while (d <= max) {
      if (at(x, y, z)) return { x, y, z, nx, ny, nz };
      if (tx < ty && tx < tz) { x += sx; d = tx; tx += dtx; nx = -sx; ny = 0; nz = 0; }
      else if (ty < tz) { y += sy; d = ty; ty += dty; nx = 0; ny = -sy; nz = 0; }
      else { z += sz; d = tz; tz += dtz; nx = 0; ny = 0; nz = -sz; }
    }
    return null;
  }

  // ---------------------------------------------------------------- meshing
  // One geometry per 32x32 chunk, rebuilt only when a block in it changes. Faces
  // that cannot be seen are never made, which is why an island this size costs
  // a quarter million triangles instead of a million.
  const scene = new THREE.Scene();
  // the doorway gets the same swirl as his circle: rings standing in the opening and dots
  // of light climbing out, so the way home is the brightest thing on the hub
  const doorGlow = portalGlow(0x7ff0ff, { r: 1.5, n: 18, flat: false, h: 2.4 });   // same colour and dot count as the meadow's
  const doorLight = new THREE.PointLight(0x7ff0ff, 0.9, 8);
  doorLight.position.set(door.x + 0.5, door.y + 1.4, door.z + 1.2);
  scene.add(doorLight);
  doorGlow.group.position.set(door.x + 0.5, door.y + 1.5, door.z + 0.5);   // centred in the 3-tall opening
  scene.add(doorGlow.group);
  scene.background = new THREE.Color(0x9ec6d8);
  scene.fog = new THREE.Fog(0x9ec6d8, 60, 150);
  // copied from the overworld's sky every frame by setNight(): same hour, same mood,
  // never a second clock
  const hemiI = new THREE.HemisphereLight(0xdfefff, 0x5b7a45, 0.8);
  const sunI = new THREE.DirectionalLight(0xfff3d6, 1.0);
  sunI.position.set(70, 90, 60);
  scene.add(hemiI, sunI);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const meshes = [];
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const NIGHT_TINT = new THREE.Color(0x2a3f6b);   // hoisted: setNight runs every frame

  const FACE = [
    { n: [0, 1, 0], v: [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], s: 1.0 },      // top
    { n: [0, -1, 0], v: [[0, 0, 0], [0, 0, 1], [1, 0, 1], [1, 0, 0]], s: 0.62 },    // bottom
    { n: [1, 0, 0], v: [[1, 0, 0], [1, 0, 1], [1, 1, 1], [1, 1, 0]], s: 0.86 },
    { n: [-1, 0, 0], v: [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], s: 0.78 },
    { n: [0, 0, 1], v: [[0, 0, 1], [0, 1, 1], [1, 1, 1], [1, 0, 1]], s: 0.9 },
    { n: [0, 0, -1], v: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], s: 0.74 },
  ];

  function buildChunk(ci) {
    const cx0 = (ci % NCH) * CH, cz0 = Math.floor(ci / NCH) * CH;
    const pos = [], nor = [], col = [], idx = [];
    let n = 0;
    for (let x = cx0; x < cx0 + CH; x++) for (let z = cz0; z < cz0 + CH; z++) {
      const top = inside(x, z) ? cols[z * S + x] : 0;   // nothing above the top solid block
      for (let y = 0; y < top; y++) {
        const id = at(x, y, z);
        if (!id) continue;
        c.setHex(COL[id] || 0xffffff);
        // a hair of brightness variation per block: twelve flat colours over a whole
        // island read as a sticker sheet without it
        const j = 0.94 + hash(x, y, z, seed) * 0.12;
        for (const f of FACE) {
          if (y === 0 && f.n[1] === -1) continue;     // nothing under the world to see
          if (at(x + f.n[0], y + f.n[1], z + f.n[2])) continue;
          const sh = f.s * j;
          // corners are listed clockwise seen from outside, so they are walked
          // backwards here: three-js wants counter-clockwise for a front face
          for (const vi of [0, 3, 2, 1]) {
            const v = f.v[vi];
            pos.push(x + v[0], y + v[1], z + v[2]);
            nor.push(f.n[0], f.n[1], f.n[2]);
            col.push(c.r * sh, c.g * sh, c.b * sh);
          }
          idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
          n += 4;
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    return g;
  }

  function rebuild(ci) {
    const g = buildChunk(ci);
    const m = meshes[ci];
    if (m) { m.geometry.dispose(); m.geometry = g; }
    else { const mesh = new THREE.Mesh(g, mat); mesh.matrixAutoUpdate = false; scene.add(mesh); meshes[ci] = mesh; }
  }
  for (let i = 0; i < NCH * NCH; i++) rebuild(i);

  // the sea is one flat disc, not a million block faces: one draw call, no
  // transparency sorting to get wrong
  const water = new THREE.Mesh(
    new THREE.CircleGeometry(Math.hypot(S / 2, S / 2) + 8, 48),   // one disc over the whole map: no sand corners
    new THREE.MeshLambertMaterial({ color: 0x4aa8d8, transparent: true, opacity: 0.72 }),
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(cx, WATER_Y + 0.78, cz);
  scene.add(water);

  // ---------------------------------------------------------------- edits + save
  let changed = 0, nEdits = 0;
  for (const k in edits) nEdits++;
  // gates() is asked once a frame and a gate is ~52 keys: it is cached, and only an edit clears it
  const gateCache = [];
  function set(x, y, z, id) {
    if (!inside(x, z) || y < 0 || y >= H) return false;
    const was = at(x, y, z);
    if (was === id) return false;
    put(x, y, z, id);
    dug.add(z * S + x);
    recalcCol(x, z);
    rebuild(Math.floor(x / CH) + Math.floor(z / CH) * NCH);
    // a block on a chunk seam shows its neighbour's hole, so the neighbour goes too
    const lx = x % CH, lz = z % CH;
    if (lx === 0 && x > 0) rebuild(Math.floor((x - 1) / CH) + Math.floor(z / CH) * NCH);
    if (lx === CH - 1 && x < S - 1) rebuild(Math.floor((x + 1) / CH) + Math.floor(z / CH) * NCH);
    if (lz === 0 && z > 0) rebuild(Math.floor(x / CH) + Math.floor((z - 1) / CH) * NCH);
    if (lz === CH - 1 && z < S - 1) rebuild(Math.floor(x / CH) + Math.floor((z + 1) / CH) * NCH);
    if (id !== was) {
      const ek = key(x, y, z);
      if (!(ek in edits)) nEdits++;
      edits[ek] = id;
      changed++;
      gateCache.length = 0;
    }
    return true;
  }

  // the fog hides chunks past ~150 m, so nothing further is drawn: on a 304 m island the
  // far side is out of sight from anywhere, which is what keeps the cost near the 96 m one
  function cull(px, pz, far) {
    const lim = (far + CH * 0.75) ** 2;
    for (let i = 0; i < meshes.length; i++) {
      const m = meshes[i];
      if (!m) continue;
      const dx = (i % NCH) * CH + CH / 2 - px, dz = Math.floor(i / NCH) * CH + CH / 2 - pz;
      m.visible = dx * dx + dz * dz < lim;
    }
  }

  return {
    scene, set, ray, ground, pushOut, recalc, at, topOf, WATER_Y, cull,
    hub: { x: cx + 0.5, z: cz + 0.5, r: 13 * K },
    door,
    pads, SECTION,
    // a pad is open when the wall of bushes across its mouth is gone. Every gate is a
    // place she has to be, so this is the island's progress: nothing else is saved.
    gates: () => pads.map((p) => {
      if (gateCache[p.i] === undefined) {
        // how many bushes are still standing in that gate: the count is what a tap is
        // working on, and what she reads at the mouth
        let left = 0;
        for (const k of (p.gate || [])) {
          const [x, y, z] = k.split(',').map(Number);
          if (at(x, y, z) === B.bramble) left++;
        }
        gateCache[p.i] = left;
      }
      return { i: p.i, name: SECTION[p.i], x: p.x, z: p.z, open: !gateCache[p.i], left: gateCache[p.i] };
    }),
    padR,
    edits, editCount: () => nEdits,
    stats: () => {
      let tris = 0, draws = 0;
      for (const m of meshes) if (m) { tris += (m.geometry.attributes.position.count / 4) * 2; if (m.visible) draws++; }   // quads, two tris each
      return { tris, chunks: meshes.length, draws: draws + scene.children.length - meshes.filter(Boolean).length };
    },
    setNight(day, skyCol) {
      // setNight runs once a frame while she is out here, so the swirl rides on it
      doorGlow.tick(performance.now() / 1000, true);
      // the island has no sun of its own: it borrows the overworld's mood, lifted so
      // that night is moonlit blue rather than black, because she builds at 8pm
      scene.background.copy(skyCol).lerp(NIGHT_TINT, (1 - day) * 0.45);
      scene.fog.color.copy(scene.background);
      scene.fog.far = 150;
      hemiI.intensity = 0.42 + day * 0.5 + (1 - day) * 0.13;
      sunI.intensity = day * 0.9;
      // the blocks are flat colour, so a dimmed ambient is not enough on its own:
      // the paint itself cools and darkens, which is what sells it as night
      mat.color.setScalar(0.55 + 0.45 * day);
      sunI.position.set(cx + 40, 60 + day * 40, cz + 30);
    },
  };
}
