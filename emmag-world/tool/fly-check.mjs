// Paper plane end to end, stepped deterministically: two finished works, camp
// menu -> Fly -> ride -> updraft -> land, then off-course -> set down at start.
import { Browser, sleep } from './cdp.mjs';
const URL = process.env.FLY_URL || 'http://localhost:4173/?awake&hour=12&debug&seed=777';
const b = await Browser.launch({ width: 1000, height: 640 });
const p = await b.newPage({ width: 1000, height: 640, dsf: 1 });
const ev = (x) => p.eval(x);
const J = async (x) => JSON.parse(await ev(`JSON.stringify(${x})`));
const shot = (n) => p.screenshot({ path: `tool/${n}.png` }).catch((e) => console.log('shot err', e.message));
const step = (n) => ev(`window.__w.flyStep(${n}, 0.05)`);
const fl = () => J(`window.__w.flight()`);

await p.goto(URL, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
await ev(`localStorage.removeItem('emmaworld.v2')`);
await p.goto(URL, { timeoutMs: 120000, settleMs: 3500, cacheBust: true });
console.log('bootErr:', await ev(`String(window.__bootErr || '')`));
await ev(`document.querySelector('#go')?.click()`);
await sleep(2500);

await ev(`window.__w.workFill()`);
const stepUp = async (i) => {
  const before = (await J(`window.__w.works()`))[i].stage;
  await ev(`window.__w.workTap()`);
  for (let t = 0; t < 25; t++) { await sleep(250); if (await J(`window.__w.gateQ()`)) break; }
  await ev(`window.__w.gateAns()`);
  for (let t = 0; t < 30; t++) { await sleep(250); if ((await J(`window.__w.works()`))[i].stage > before) return true; }
  return false;
};
for (const i of [0, 1]) {
  await ev(`window.__w.workGo(${i})`);
  await sleep(500);
  let ok = true;
  for (let st = 0; st < 3 && ok; st++) ok = await stepUp(i);
  console.log('work', i, 'stage', (await J(`window.__w.works()`))[i].stage, 'flySite(camp ' + i + ')', await ev(`window.__w.flySite(${i})`));
}
const camps = await J(`JSON.parse(localStorage.getItem('emmaworld.v2')).camps`);
const lhCamp = camps.findIndex((c) => c.work === 'lighthouse');
console.log('camps:', camps.length, 'lh idx', lhCamp, 'hasFly?', await ev(`window.__w.flySite(${lhCamp})`));

// camp menu at the lighthouse camp
let picked = false;
for (const [ox, oz] of [[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) {
  await ev(`window.__w.tp(${camps[lhCamp].x + ox}, ${camps[lhCamp].z + oz})`);
  await sleep(900);
  const act = await ev(`document.querySelector('#act').textContent + '|' + document.querySelector('#prompt').textContent`);
  if (act.startsWith('Sit|')) { picked = true; console.log('camp spot', ox, oz, act); break; }
}
if (!picked) { console.log('NO CAMP PROMPT'); process.exit(1); }
await ev(`window.__w.workTap()`); await sleep(300);
console.log('camp menu:', await J(`[...document.querySelectorAll('#tplist button')].map((b) => b.textContent)`));
await ev(`[...document.querySelectorAll('#tplist button')].find((b) => b.textContent === 'Fly')?.click()`); await sleep(300);
console.log('fly menu:', await J(`[...document.querySelectorAll('#tplist button')].map((b) => b.textContent)`));
await ev(`[...document.querySelectorAll('#tplist button')].find((b) => b.textContent.includes('Windmill'))?.click()`); await sleep(300);
console.log('rise start:', JSON.stringify(await fl()));
await step(40);            // 2 s -> cruise
let f = await fl();
console.log('cruise:', JSON.stringify(f));
await sleep(700); await shot('.fly-cruise');

// no input: she sinks
await step(40);
let f2 = await fl();
console.log('2 s no input: y', f.y, '->', f2.y, 'off', f2.off, 'dist', f2.dist);

// steer right 0.5 s: yaw rises, roll/turn
await ev(`window.__w.move(1, 0)`); await step(10); f = await fl(); await ev(`window.__w.move(0, 0)`);
console.log('steer right 0.5 s: yaw', f2.yaw, '->', f.yaw, 'off', f.off, 'arrow', f.arrow, f.color);

// steer back to the line, then fly it home holding forward
for (let i = 0; i < 30; i++) {
  f = await fl();
  const dx = 194 + 2 - f.x, dz = -554 - 2 - f.z;
  const err = ((Math.atan2(dx, dz) - f.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (Math.abs(err) < 0.03) break;
  await ev(`window.__w.move(${Math.sign(err)}, 0)`); await step(3);
}
await ev(`window.__w.move(0, -1)`); await sleep(600); await shot('.fly-forward');
let last = '';
for (let i = 0; i < 200; i++) {
  await step(10);
  f = await fl();
  const ph = f ? f.phase : 'done';
  if (ph !== last) { console.log(`  +${(i * 0.5).toFixed(1)}s`, ph, JSON.stringify(f && { y: f.y, v: f.vy, dist: f.dist, off: f.off })); last = ph; }
  if (ph === 'done') break;
}
await ev(`window.__w.move(0, 0)`); await sleep(400);
console.log('arrived:', JSON.stringify(await J(`window.__w.where()`)), 'toast:', await ev(`document.querySelector('#toast').textContent`), 'arrowHidden:', await ev(`document.querySelector('#flyArrow').hidden`));

// ---- updraft: fly from the windmill camp back and steer into a draft
console.log('flyStart:', await ev(`window.__w.flyStart('windmill', 'lighthouse')`));
await step(40);
f = await fl();
console.log('from windmill drafts:', JSON.stringify(f.drafts), 'y', f.y);
let caught = false;
for (let i = 0; i < 120; i++) {
  f = await fl();
  if (!f || f.phase !== 'cruise') break;
  const d = f.drafts.reduce((a, b) => (Math.hypot(f.x - b[0], f.z - b[1]) < Math.hypot(f.x - a[0], f.z - a[1]) ? b : a));
  const dd = Math.hypot(f.x - d[0], f.z - d[1]);
  if (dd < d[2] - 1 && f.vy > 6) { caught = true; console.log('IN DRAFT: y', f.y, 'vy', f.vy, 'dist to core', dd.toFixed(1)); break; }
  const err = ((Math.atan2(d[0] - f.x, d[1] - f.z) - f.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  await ev(`window.__w.move(${Math.abs(err) > 0.05 ? Math.sign(err) : 0}, 0)`);
  await step(4);
}
console.log('caught draft?', caught);
await sleep(500); await shot('.fly-draft');

// ---- off course: turn away from the lighthouse until ~120 deg off, release, let offT run out
for (let i = 0; i < 200; i++) {
  f = await fl();
  if (!f || f.phase !== 'cruise') break;
  if (f.off >= 115 && f.off <= 150) break;
  await ev(`window.__w.move(${f.off > 180 ? -1 : f.off < 115 ? 1 : f.off > 150 ? -1 : 0}, 0)`);
  await step(2);
}
await ev(`window.__w.move(0, 0)`);
console.log('turned off:', JSON.stringify({ off: f.off, color: f.color, arrow: f.arrow }));
let zone = 0;
last = '';
for (let i = 0; i < 200; i++) {
  await ev(`window.__w.move(0, 0)`);
  await step(10);
  f = await fl();
  const ph = f ? f.phase : 'done';
  if (f && f.off > 62 && f.off < 88 && zone !== 1) { console.log('  yellow zone:', f.off, f.color, f.arrow); zone = 1; }
  if (ph !== last) { console.log(`  off +${(i * 0.5).toFixed(1)}s`, ph, JSON.stringify(f && { y: f.y, off: f.off, offT: f.offT, color: f.color })); last = ph; }
  if (ph === 'done') break;
}
await sleep(400);
console.log('after off-course:', JSON.stringify(await J(`window.__w.where()`)), 'toast:', await ev(`document.querySelector('#toast').textContent`), 'arrowHidden:', await ev(`document.querySelector('#flyArrow').hidden`));
console.log('flySite at lh after crash:', await ev(`window.__w.flySite(${lhCamp})`));
await b.close?.();
process.exit(0);
