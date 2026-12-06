
import { makeIsle } from './src/isle.js';
const i = makeIsle(1234, {});
const base = makeIsle(1234, {});
const p = i.pads[6];
const d = Math.hypot(p.x - i.hub.x, p.z - i.hub.z);
const dx = (p.x - i.hub.x) / d, dz = (p.z - i.hub.z) / d;
const x = Math.round(i.hub.x + dx * 19.3), z = Math.round(i.hub.z + dz * 19.3);
console.log('probe at', x, z, 'top', i.topOf(x,z), 'base', base.topOf(x,z));
const col = [];
for (let y = 0; y < 12; y++) col.push(i.at(x, y, z));
console.log('column', col.join(','));
for (let ox = -2; ox <= 2; ox++) {
  const row = [];
  for (let oz = -2; oz <= 2; oz++) row.push(`${i.topOf(x+ox,z+oz)}/${base.topOf(x+ox,z+oz)}`);
  console.log(ox, row.join(' '));
}
