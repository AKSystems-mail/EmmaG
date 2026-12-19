// loads the four shipped structure models and shoots each finished site
import { Browser, sleep } from './cdp.mjs';
const URL = 'http://localhost:4173/?awake&hour=12&debug&seed=777';
const b = await Browser.launch({ width: 1000, height: 640 });
const p = await b.newPage({ width: 1000, height: 640, dsf: 1 });
const ev = (x) => p.eval(x);
const J = async (x) => JSON.parse(await ev(`JSON.stringify(${x})`));
await p.goto(URL, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
await ev(`localStorage.removeItem('emmaworld.v2')`);
await p.goto(URL, { timeoutMs: 120000, settleMs: 3500, cacheBust: true });
await ev(`document.querySelector('#go')?.click()`);
await sleep(1500);
// mark the first four works finished and reload so workModel() runs on start-up
await ev(`(() => { const s = JSON.parse(localStorage.getItem('emmaworld.v2')); s.works = [3,3,3,3,3,0]; s.seenWork = 1; localStorage.setItem('emmaworld.v2', JSON.stringify(s)); return 1; })()`);
await p.goto(URL, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
await ev(`document.querySelector('#go')?.click()`);
await sleep(13000);
const works = await J(`window.__w.works()`);
console.log(works.map((w) => `${w.id}: stage=${w.stage} model=${w.model} solid=${w.solid} kids=${w.kids} h=${(w.box[1][1] - w.box[0][1]).toFixed(1)}`).join('\n'));
for (const i of [0, 1, 2, 4]) {
  await ev(`window.__w.workGo(${i}, 78, 0.16)`);
  await sleep(900);
  await p.screenshot({ path: `tool/.wm-${i}.png` });
}
await b.close();
