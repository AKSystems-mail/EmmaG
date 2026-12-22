// checks the 304 x 304 island without a browser: layout, gates, collision, edits, cull, cost.
// run: node tool/isle-check.mjs
import assert from 'node:assert';
import { makeIsle, S, H, CH, NCH, B } from '../src/isle.js';

const t0 = performance.now();
const isle = makeIsle(777);
const ms = Math.round(performance.now() - t0);
console.log(`makeIsle ${S}x${S}x${H} (${NCH}x${NCH} chunks of ${CH}): ${ms} ms`);

assert.equal(S, 304);
assert.equal(NCH, Math.ceil(S / CH));
assert.equal(isle.pads.length, 7);
for (const p of isle.pads) {
  const r = Math.hypot(p.x - S / 2, p.z - S / 2);
  assert(r > 85 && r < 105, `pad ${p.i} at ${r.toFixed(0)} m`);
  assert(isle.ground(p.x + 0.5, p.z + 0.5) > isle.WATER_Y, `pad ${p.i} is under water`);
}
// hub: flat, dry, and the door stands in it
const hub = isle.ground(isle.hub.x, isle.hub.z);
assert(hub >= 5, `hub height ${hub}`);
let flat = true;
for (let dx = -9; dx <= 9; dx++) for (let dz = -9; dz <= 9; dz++)
  if (isle.ground(isle.hub.x + dx, isle.hub.z + dz) !== hub) flat = false;
assert(flat, 'hub is not flat');
assert(isle.at(isle.door.x - 2, isle.door.y, isle.door.z) === B.glow, 'door frame missing');

// the coastal rim is sea on every side, and the map edge is sand under water
for (const [x, z] of [[0, 0], [S - 1, 0], [0, S - 1], [S - 1, S - 1], [S / 2, 1], [1, S / 2]])
  assert(isle.at(Math.floor(x), 0, Math.floor(z)) === B.sand, `corner ${x},${z} is not sea floor`);
assert(Math.hypot(isle.pads[0].x - S / 2, isle.pads[0].z - S / 2) > 85, 'pads did not move out');

// the gates: seven, each plugged with bramble, each a job
const gates = isle.gates();
assert.equal(gates.length, 7);
assert(gates.every((g) => !g.open), 'a gate starts open');
// the mouth of a pad: padR + 1 out from the centre, straight at the hub
const C = S / 2, PADR = 28;
const mouth = (p) => {
  const a = Math.atan2(p.z - C, p.x - C);
  const gx = p.x - Math.cos(a) * (PADR + 1), gz = p.z - Math.sin(a) * (PADR + 1);
  const cells = [];
  for (let t = -10; t <= 10; t++)
    cells.push([Math.round(gx + Math.cos(a + Math.PI / 2) * t), Math.round(gz + Math.sin(a + Math.PI / 2) * t)]);
  return cells;
};
let plug = 0;
for (const p of isle.pads) {
  for (const [x, z] of mouth(p)) for (let y = 0; y < H; y++) if (isle.at(x, y, z) === B.bramble) plug++;
}
console.log(`gate mouths: ${plug} bramble blocks total (${(plug / 7).toFixed(0)} a gate)`);
assert(plug >= 7 * 20, `gate plugs too small: ${plug}`);

// collision: she can stand on the hub, and the sea is a wall
assert(isle.topOf(1, 1) === 8, 'the water is not a wall');
assert(isle.topOf(S - 2, S - 2) === 8, 'the sea rim is not a wall');
let [px, pz] = isle.pushOut(isle.hub.x, isle.hub.z, hub);
assert(Number.isFinite(px) && Number.isFinite(pz), 'pushOut broke on the hub');

// looking: down from 30 m lands on the hub ground
const hit = isle.ray(isle.hub.x, 30, isle.hub.z, 0, -1, 0, 40);
assert(hit && hit.y === hub - 1, `ray down hit ${JSON.stringify(hit)}`);

// edits: break a gate wall, it stays broken and the gate opens
const g0 = gates[0];
let broke = 0;
const before = isle.editCount();
for (const [x, z] of mouth(isle.pads[0])) for (let y = 0; y < H; y++) {
  if (isle.at(x, y, z) !== B.bramble) continue;
  isle.set(x, y, z, 0); broke++;
}
assert(broke > 0, 'no bramble at the gate');
assert(isle.editCount() === before + broke, `edits: ${isle.editCount()} vs ${before + broke}`);
assert(isle.gates()[0].open, 'gate 0 did not open after its plug was cleared');
for (const [x, z] of mouth(isle.pads[0])) for (let y = 1; y < H; y++)
  assert(isle.at(x, y, z) !== B.bramble, `bramble left in the cleared mouth at ${x},${y},${z}`);
assert(!isle.gates()[1].open, 'gate 1 opened by itself');
const st = isle.stats();
console.log(`broke ${broke} blocks; edits saved ${isle.editCount()}`);
console.log(`stats: ${(st.tris / 1000).toFixed(0)}k tris, ${st.chunks} chunks, ${st.draws} draws (all visible)`);

// cull: from the hub only the chunks inside the fog (150 m + a margin) stay visible
isle.cull(isle.hub.x, isle.hub.z, 150);
const mid = isle.stats();
isle.cull(S - 1, S - 1, 150);
const corner = isle.stats();
console.log(`draws: ${mid.draws} at the hub, ${corner.draws} at a corner`);
assert(mid.draws < st.draws, 'cull hid nothing at the hub');
assert(corner.draws < mid.draws, 'cull does not follow the player');
assert(mid.tris < 1.6e6, `too many triangles: ${mid.tris}`);

// determinism: a second call with no edits is the same island
const a = makeIsle(777), b = makeIsle(777);
assert(a.ground(10.5, 10.5) === b.ground(10.5, 10.5) && a.ground(120.5, 200.5) === b.ground(120.5, 200.5));
// collision under a roof, a canopy, and a dug pit after a reload
{
  const i2 = makeIsle(777);
  let canopy = 0, under = 0;
  for (let x = 1; x < S - 1 && canopy < 20; x++) for (let z = 1; z < S - 1 && canopy < 20; z++) for (let y = 3; y < H - 3; y++) {
    if (i2.at(x, y, z) !== B.leaves || i2.at(x, y - 1, z) || i2.at(x, y - 2, z)) continue;
    let g = y - 1; while (g >= 0 && !i2.at(x, g, z)) g--;
    canopy++;
    const [qx, qz] = i2.pushOut(x + 0.5, z + 0.5, g + 1);
    if (Math.hypot(qx - x - 0.5, qz - z - 0.5) < 0.05) under++;
    break;
  }
  assert(canopy > 0 && under === canopy, `walkable under canopy: ${under}/${canopy}`);
  const cx = 150, cz = 150, base = i2.ground(cx, cz);
  for (let k = 1; k <= 3; k++) i2.set(cx, base - k, cz, 0);
  const j = makeIsle(777, JSON.parse(JSON.stringify(i2.edits)));
  assert(j.ground(cx, cz, base) === base - 3, `dug pit reloaded at ${j.ground(cx, cz, base)}`);
  const rx0 = 155, rz0 = 150, rb = i2.ground(rx0, rz0);
  i2.set(rx0, rb + 2, rz0, B.plank);
  const [rx, rz] = i2.pushOut(rx0 + 0.5, rz0 + 0.5, rb);
  assert(Math.hypot(rx - rx0 - 0.5, rz - rz0 - 0.5) < 0.05, 'a plank over her head shoved her');
}
console.log('isle-check: OK');
