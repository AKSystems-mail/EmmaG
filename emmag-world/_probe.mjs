
import { makeIsle } from './src/isle.js';
const i = makeIsle(1234, {});
console.log('door', JSON.stringify(i.door));
for (let dx = -1; dx <= 1; dx++) {
  const col = [];
  for (let y = 0; y < 12; y++) col.push(i.at(i.door.x + dx, y, i.door.z));
  console.log(dx, col.join(','));
}
