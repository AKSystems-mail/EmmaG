// Stone chair -> stone giant: all six sites done, the chair's Fly menu lists
// only the giant, the hop has an updraft every ~130 m, and she lands beside him.
import { Browser, sleep } from './cdp.mjs';
const URL = process.env.FLY_URL || 'http://localhost:4173/?awake&hour=12&debug&seed=777';
const b = await Browser.launch({ width: 1000, height: 640 });
const p = await b.newPage({ width: 1000, height: 640, dsf: 1 });
const ev = (x) => p.eval(x);
const J = async (x) => JSON.parse(await ev(`JSON.stringify(${x})`));
const step = (n) => ev(`window.__w.flyStep(${n}, 0.05)`);
const fl = () => J(`window.__w.flight()`);

await p.goto(URL, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
await ev(`localStorage.removeItem('emmaworld.v2')`);
await p.goto(URL, { timeoutMs: 120000, settleMs: 3500, cacheBust: true });
console.log('bootErr:', await ev(`String(window.__bootErr || '')`));
await ev(`document.querySelector('#go')?.click()`);
await sleep(2500);
await ev(`window.__w.workFill()`);

// the other five done, then finish the chair for real so its camp exists
for (let i = 0; i < 5; i++) await ev(`window.__w.workSet(${i}, 3)`);
await ev(`window.__w.workGo(5)`); await sleep(500);
for (let st = 0; st < 3; st++) {
  const before = (await J(`window.__w.works()`))[5].stage;
  await ev(`window.__w.workTap()`);
  for (let t = 0; t < 25; t++) { await sleep(250); if (await J(`window.__w.gateQ()`)) break; }
  await ev(`window.__w.gateAns()`);
  for (let t = 0; t < 30; t++) { await sleep(250); if ((await J(`window.__w.works()`))[5].stage > before) break; }
  await ev(`window.__w.workFill()`);
}
console.log('stages:', JSON.stringify((await J(`window.__w.works()`)).map((w) => w.stage)));
const camps = await J(`JSON.parse(localStorage.getItem('emmaworld.v2')).camps`);
const ci = camps.findIndex((c) => c.work === 'chair');
console.log('chair camp idx', ci, 'at', camps[ci].x, camps[ci].z, 'giant', JSON.stringify(await J(`window.__w.giantDbg().at`)));

let picked = false;
for (const [ox, oz] of [[-1.2, 1.2], [1.2, 1.2], [1.2, -1.2], [-1.2, -1.2], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]]) {
  await ev(`window.__w.tp(${camps[ci].x + ox}, ${camps[ci].z + oz})`);
  await sleep(900);
  const act = await ev(`document.querySelector('#act').textContent + '|' + document.querySelector('#prompt').textContent`);
  if (act.startsWith('Sit|')) { picked = true; break; }
}
if (!picked) { console.log('NO CAMP PROMPT'); process.exit(1); }
await ev(`window.__w.workTap()`); await sleep(300);
console.log('camp menu:', await J(`[...document.querySelectorAll('#tplist button')].map((b) => b.textContent)`));
await ev(`[...document.querySelectorAll('#tplist button')].find((b) => b.textContent === 'Fly')?.click()`); await sleep(300);
const fm = await J(`[...document.querySelectorAll('#tplist button')].map((b) => b.textContent)`);
console.log('fly menu:', fm);
await ev(`[...document.querySelectorAll('#tplist button')].find((b) => b.textContent.includes('Giant'))?.click()`); await sleep(300);
let f = await fl();
console.log('to', f.to, 'drafts', f.drafts.length, 'first', JSON.stringify(f.drafts.slice(0, 3)));
await sleep(4200);                       // real frames: cruise with the shafts on screen
await p.screenshot({ path: 'tool/.giant-cruise.png' });
await step(40);
console.log('after real 4s:', JSON.stringify({ phase: (await fl()).phase, y: (await fl()).y, dist: (await fl()).dist }));

// hold forward, steer onto the line (runs in-page: ~120 s of flight in one go)
console.log('autopilot:', await ev(`(() => { const w = window.__w;
  for (let i = 0; i < 400; i++) { const f = w.flight(); if (!f || f.phase !== 'cruise') break;
    const g = w.giantDbg().at, dx = g[0] + 2 - f.x, dz = g[1] - 2 - f.z;
    const err = ((Math.atan2(dx, dz) - f.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    w.move(Math.abs(err) < 0.05 ? 0 : -Math.sign(err), -1); w.flyStep(6, 0.05); }
  w.move(0, 0); const f = w.flight(); return f ? [f.phase, f.x, f.y, f.z, f.dist] : 'ended'; })()`));
await step(80);
await sleep(900);
console.log('after:', JSON.stringify(await J(`window.__w.flight()`)), 'where:', JSON.stringify(await J(`window.__w.where()`)));
console.log('toast:', await ev(`document.querySelector('#toast')?.textContent || ''`));
const g = await J(`window.__w.giantDbg().at`), w = await J(`window.__w.where()`);
console.log('dist to giant:', Math.hypot(w.x - g[0], w.z - g[1]).toFixed(1), 'inWater:', await ev(`__w.wet ? 1 : 0`));
await p.screenshot({ path: 'tool/.giant-land.png' });
process.exit(0);
