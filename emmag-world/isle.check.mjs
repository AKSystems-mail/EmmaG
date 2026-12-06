// The island's one check: node isle.check.mjs
// Not a test suite — the four things that break the whole world if they break.
import { makeIsle, S, B, H, NAME } from './src/isle.js';

const isle = makeIsle(1234, {});
const st = isle.stats();
console.log('tris', st.tris, 'chunks', st.chunks, 'draws', st.draws);

const hub = isle.ground(isle.hub.x, isle.hub.z);
console.log('hub floor', hub);
if (hub !== 5) throw new Error('hub is not the flat 5 the pads are placed from');

// every pad must be reachable-ish: its centre is above sea level and inside the grid
for (const p of isle.pads) {
  const y = isle.ground(p.x + 0.5, p.z + 0.5);
  if (y <= 2 || y >= H) throw new Error(`pad ${p.i} has no floor (${y})`);
}

// the sea is a wall, not a floor
if (isle.ground(2.5, 2.5) !== 8) throw new Error('the waterline is walkable');

// looking down from above the hub must find the hub floor, from above
const hit = isle.ray(isle.hub.x, 12, isle.hub.z, 0, -1, 0, 12);
console.log('ray down hits', hit && `${hit.x},${hit.y},${hit.z}`);
if (!hit || hit.y !== 4) throw new Error('a ray from the sky did not land on the hub floor');

// breaking removes it from the grid, the save and the floor
const edits = {};
const i2 = makeIsle(1234, edits);
const top = { x: Math.floor(i2.hub.x) + 3, z: Math.floor(i2.hub.z) };
const before = i2.ground(top.x + 0.5, top.z + 0.5);
i2.set(top.x, before - 1, top.z, B.air);
const after = i2.ground(top.x + 0.5, top.z + 0.5);
console.log('break: floor', before, '->', after, 'edits', Object.values(edits));
if (after !== before - 1) throw new Error('breaking a block did not lower the floor');
if (Object.keys(edits).length !== 1) throw new Error('the break was not written to the save');
if (!NAME[B.air] === undefined) throw new Error('name table');

// and the edit survives a reload, which is the whole point of the save
const i3 = makeIsle(1234, edits);
if (i3.ground(top.x + 0.5, top.z + 0.5) !== after) throw new Error('the edit did not come back');
console.log('reload keeps the hole: ok');

// the island's goal is seven plugged gates: none open at the start, and clearing the
// bushes out of one mouth is the whole of "progress" out here
{
  const g0 = i2.gates();
  if (g0.length !== 7 || g0.some((g) => g.open)) throw new Error('gates should be seven and all blocked at the start');
  const pad = i2.pads[0];
  for (let x = pad.x - 14; x <= pad.x + 14; x++) for (let z = pad.z - 14; z <= pad.z + 14; z++)
    for (let y = 0; y < 16; y++) if (i2.at(x, y, z) === B.bramble) i2.set(x, y, z, 0);
  const g1 = i2.gates();
  if (g1.filter((g) => g.open).length !== 1) throw new Error('clearing one mouth should open exactly one gate');
  console.log('seven gates, one opens: ok');
}

// the wall test: a bramble gate is two blocks tall, so it must stop her
const py = 5;
const gates = [];
for (let x = 0; x < S; x++) for (let z = 0; z < S; z++) {
  const t = i3.topOf(x, z);
  if (t > py + 1.05 && t < 8) gates.push([x, z, t]);
}
console.log('columns taller than one step:', gates.length);
if (gates.length < 40) throw new Error('the overgrowth is not high enough to be a gate');

// ---------------------------------------------------------------- the shape
// a top-down map, so a wrong island is visible without a browser
const RAMP = ' .:-=+*#%@';
for (let z = 0; z < S; z += 2) {
  let row = '';
  for (let x = 0; x < S; x += 2) {
    const t = i3.topOf(x, z);
    row += t >= 8 ? '~' : RAMP[Math.min(9, t)];
  }
  console.log(row);
}

// walking out of the hub has to be stopped by bramble, then be possible once it is
// cleared: a corridor plugged by two blocks is a gate, a corridor of one-block steps
// is a slide
function walkTest(isle, px, pz, dx, dz, steps = 40) {
  let py = isle.ground(px, pz), worst = 0, at = 0;
  for (let i = 1; i <= steps; i++) {
    const x = px + dx * i, z = pz + dz * i;
    const g = isle.ground(x, z);
    const jump = g - py;
    if (jump > worst) { worst = jump; at = i; }
    py = g;
  }
  return { worst, at };
}
// the real rule pushOut uses: walk in quarter-metre steps, and a column inside her
// body that is more than one block above her feet stops her
function canWalk(isle, x0, z0, dx, dz, len) {
  let py = isle.ground(x0, z0);
  for (let t = 0.25; t <= len; t += 0.25) {
    const x = x0 + dx * t, z = z0 + dz * t;
    let blocked = false, best = py;
    for (let bx = Math.floor(x - 0.36); bx <= Math.floor(x + 0.36); bx++)
      for (let bz = Math.floor(z - 0.36); bz <= Math.floor(z + 0.36); bz++) {
        const ty = isle.topOf(bx, bz);
        const top = isle.at(bx, ty - 1, bz);
        if (ty > py + 1.05 || top === 11 || top === 9) blocked = true;   // 11 bramble, 9 leaves
        else if (ty > best) best = ty;
      }
    if (blocked) return { blocked: true, at: +t.toFixed(1), y: py };
    py = best;
  }
  return { blocked: false, y: py };
}
const line = (p) => {
  const d = Math.hypot(p.x - i3.hub.x, p.z - i3.hub.z);
  return { d, dx: (p.x - i3.hub.x) / d, dz: (p.z - i3.hub.z) / d };
};
const gate = i3.pads.map((p) => { const l = line(p); return canWalk(i3, i3.hub.x, i3.hub.z, l.dx, l.dz, l.d - 1); });
console.log('walking out (blocked at):', gate.map((g) => g.blocked ? g.at : '-').join(' '));
if (gate.every((g) => !g.blocked)) throw new Error('every pad is reachable without clearing anything: no gate');

// clear the bramble along one corridor and the same walk must go through
const i4 = makeIsle(1234, {});
const l0 = line(i4.pads[6]);
for (let t = 10; t <= l0.d; t += 0.5) {
  for (let off = -3; off <= 3; off++) {
    const x = Math.round(i4.hub.x + l0.dx * t - l0.dz * off);
    const z = Math.round(i4.hub.z + l0.dz * t + l0.dx * off);
    // clear what GREW, not what the island is made of: bramble and leaves only
    for (let y = 3; y < 16; y++) { const id = i4.at(x, y, z); if (id === B.bramble || id === B.leaves) i4.set(x, y, z, 0); }
  }
}
const afterClear = canWalk(i4, i4.hub.x, i4.hub.z, l0.dx, l0.dz, l0.d - 1);
console.log('after clearing the workshop way:', JSON.stringify(afterClear));
if (afterClear.blocked) throw new Error('clearing the overgrowth did not open the way');

// a hole she digs stays a hole: three blocks out and the column must not become a wall
const i5 = makeIsle(1234, {});
for (let k = 0; k < 3; k++) i5.set(48, 4 - k, 52, 0);
const hole = i5.ground(48, 52);
if (hole !== 2) throw new Error(`dug hole reports ${hole}, expected 2`);
// one bramble block is a wall, not a one-block step: otherwise she climbs the gate
const i6 = makeIsle(1234, {});
i6.set(48, i6.topOf(48, 52), 52, 11);
const [qx, qz] = i6.pushOut(48.5, 52.6, 5);
if (Math.hypot(qx - 48.5, qz - 52.6) < 0.01) throw new Error('a single bramble block did not stop her');
console.log('OK');
