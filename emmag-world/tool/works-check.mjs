// Builds the first work from scratch through the real gate and checks the six sites.
import { Browser, sleep } from './cdp.mjs';
const URL = process.env.WORKS_URL || 'http://localhost:4173/?awake&hour=12&debug&seed=777';
const b = await Browser.launch({ width: 1000, height: 640 });
const p = await b.newPage({ width: 1000, height: 640, dsf: 1 });
const ev = (x) => p.eval(x);
const J = async (x) => JSON.parse(await ev(`JSON.stringify(${x})`));

await p.goto(URL, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
await ev(`localStorage.removeItem('emmaworld.v2')`);
await p.goto(URL, { timeoutMs: 120000, settleMs: 3500, cacheBust: true });
console.log('errors:', await ev(`String(window.__bootErr || '')`));
await ev(`document.querySelector('#go')?.click()`);
await sleep(2500);

const works = await J(`window.__w.works()`);
console.log('sites:', works.map((w) => `${w.id}@${w.x},${w.z} st=${w.stage} vis=${w.vis}`).join(' | '));
for (let i = 1; i < works.length; i++) console.log('gap', i, Math.hypot(works[i].x - works[i - 1].x, works[i].z - works[i - 1].z).toFixed(0), 'm');
console.log('first site from spawn:', Math.hypot(works[0].x, works[0].z).toFixed(0), 'm');
console.log('heights:', works.map((w) => `${w.id}:${(w.box[1][1] - w.box[0][1]).toFixed(1)}`).join(' '));
await p.screenshot?.({ path: 'tool/.works-spawn.png' }).catch(() => {});

await ev(`window.__w.workFill()`);
const res0 = await J(`window.__w.res ? window.__w.res() : null`);
await ev(`window.__w.workGo(0)`);
await sleep(800);
await ev(`window.__w.tp(${works[0].x + 3}, ${works[0].z})`);   // stand inside where stage 1 lands
await sleep(300);
for (let st = 1; st <= 3; st++) {
  await ev(`window.__w.workTap()`);
  await sleep(400);
  const q = await J(`window.__w.gateQ()`);
  const res = await J(`({ ...window.__w.res() })`);
  await ev(`window.__w.gateAns()`);
  await sleep(900);
  const w = (await J(`window.__w.works()`))[0];
  console.log(`step ${st}: "${q && q.q}" -> ${q && q.a} [${q && q.head}] stage=${w.stage} kids=${w.kids} solid=${w.solid} res=${JSON.stringify(res)}`);
  const pp = await J(`window.__w.pose()`), d = Math.hypot(pp.x - w.x, pp.z - w.z);
  if (d < w.solid) throw new Error(`stage ${st}: base swallowed her, ${d.toFixed(2)} m from the centre, solid ${w.solid}`);
  console.log(`  push: ${d.toFixed(2)} m from centre (solid ${w.solid})`);
  if (st === 1) await p.screenshot?.({ path: 'tool/.works-s1.png' }).catch(() => {});
  if (st === 3) await p.screenshot?.({ path: 'tool/.works-s3.png' }).catch(() => {});
}
console.log('camps after:', await J(`JSON.parse(localStorage.getItem('emmaworld.v2')).camps.length`), JSON.stringify(await J(`JSON.parse(localStorage.getItem('emmaworld.v2')).camps.slice(-1)`)));
// next site locked, then jumps out of view -> silhouette takes over
await ev(`window.__w.workGo(1)`);
await sleep(600);
console.log('site 1 locked prompt:', await J(`document.querySelector('#act')?.textContent`));
await ev(`window.__w.workGo(0, 400)`);
await sleep(800);
console.log('far from site 0:', JSON.stringify((await J(`window.__w.works()`))[0].vis));
await b.close();
