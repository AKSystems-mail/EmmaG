// The portal + the 304 m island in the real app:
//  - winter: no ring, no light, no island goal, even with ?portal
//  - spring: the ring is the goal, and the island is 304 m with seven pads
import { Browser, sleep } from './cdp.mjs';
import { writeFileSync } from 'node:fs';

const b = await Browser.launch({ width: 1000, height: 640 });
const p = await b.newPage({ width: 1000, height: 640, dsf: 1 });
const ev = (x) => p.eval(x);
const J = async (x) => JSON.parse(await ev(`JSON.stringify(${x})`));
const base = 'http://localhost:4173/';
let fails = 0;
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// ---------------------------------------------------------------- winter
{
  const url = base + '?awake&hour=12&season=winter&portal&seed=777';
  await p.goto(url, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
  await ev(`localStorage.removeItem('emmaworld.v2')`);
  await p.goto(url, { timeoutMs: 120000, settleMs: 3000, cacheBust: true });
  await ev(`document.querySelector('#go')?.click()`);
  await sleep(2000);
  const d = await J(`window.__w.dreams()`);
  const o = await J(`window.__w.obj()`);
  console.log('winter dreams:', JSON.stringify(d), '| obj:', o.list.map((x) => x.id + ':' + x.label).join(', ') || '(none)');
  ok(d.ringV === false, 'winter: the ring is not in the world');
  ok(d.open === false, 'winter: the door is shut');
  ok(!o.list.some((x) => /dream|portal|island/i.test(x.id + ' ' + x.label)), 'winter: no island goal on the HUD or map');
  ok((await ev(`window.__w.isleInfo()`)) === null, 'winter: the island is not even built');
}

// ---------------------------------------------------------------- spring
{
  const url = base + '?awake&hour=12&season=spring&portal&seed=777';
  await p.goto(url, { timeoutMs: 120000, settleMs: 2500, cacheBust: true });
  await ev(`localStorage.removeItem('emmaworld.v2')`);
  await p.goto(url, { timeoutMs: 120000, settleMs: 3000, cacheBust: true });
  await ev(`document.querySelector('#go')?.click()`);
  await sleep(2000);
  const d = await J(`window.__w.dreams()`);
  const o = await J(`window.__w.obj()`);
  ok(d.ringV === true, 'spring: the ring is in the world');
  ok(d.open === true, 'spring: the door is open');
  ok(o.list.some((x) => /portal|dream/i.test(x.id + ' ' + x.label)), 'spring: the portal is a goal: ' + o.list.map((x) => x.label).join(' / '));

  const t0 = Date.now();
  const info = await ev(`window.__w.isleGo()`);
  console.log('isleGo took', Date.now() - t0, 'ms (incl. the 1.5 s wait);', JSON.stringify(info));
  ok(info && info.in === true, 'island: she is on it');
  ok(info.chunks === 100, `island: ${info.chunks} chunks of 32 m`);
  ok(info.tris > 250000 && info.tris < 300000, `island: ${(info.tris / 1000).toFixed(0)}k triangles`);
  ok(info.draws <= 100, `island: ${info.draws} draws at the hub (fog culled)`);
  const rad = info.pads.map(([x, z]) => Math.round(Math.hypot(x - 152, z - 152)));
  ok(rad.every((r) => r > 85 && r < 105), `island: pads at ${rad.join('/')} m from the centre`);

  // the island's lesson, said once on arrival and then left to the button and the HUD
  const txt = (s) => ev(`(document.querySelector('${s}')?.textContent || '').trim()`);
  const showing = (s) => ev(`document.querySelector('${s}').classList.contains('on')`);
  ok((await txt('#toast')) === 'The island he built while he slept' && (await showing('#toast')), `arrival toast: "${await txt('#toast')}"`);
  ok((await txt('#prompt')) === 'Tap a block to clear it', `first lesson: "${await txt('#prompt')}"`);
  ok((await txt('#act')) === 'Break', `action button: "${await txt('#act')}"`);
  ok(/^The island he built\s*0\/7 paths open$/s.test(await ev(`document.querySelector('#obj').innerText`)), `HUD: "${(await txt('#obj'))}"`);
  await sleep(1900);
  ok((await txt('#toast')).startsWith('Seven paths hide under the bushes'), `second toast: "${await txt('#toast')}"`);

  // she walks on it
  const p0 = await J(`window.__w.pose()`);
  await ev(`window.__w.move(0, 1)`);
  await sleep(1400);
  await ev(`window.__w.move(0, 0)`);
  const p1 = await J(`window.__w.pose()`);
  const walked = Math.hypot(p1.x - p0.x, p1.z - p0.z);
  ok(walked > 1.5, `island: she walked ${walked.toFixed(1)} m`);

  // cull follows her
  ok(info.fog === 150, `island: fog far ${info.fog} m`);

  // rough frame rate over 2 s
  const fps = await ev(`new Promise((r) => { let n = 0; const t = performance.now(); (function f() { n++; performance.now() - t < 2000 ? requestAnimationFrame(f) : r(n / 2); })(); })`);
  console.log('fps (headless, software GL):', fps);

  const shot = '/home/hermes_agent/.hermes/cache/scratch/isle-hub.jpg';
  await p.screenshot({ path: shot });
  writeFileSync('/home/hermes_agent/.hermes/cache/scratch/isle-shot.txt', shot);
}
await b.close();
console.log(fails ? `isle-ui-check: ${fails} FAILED` : 'isle-ui-check: OK');
process.exit(fails ? 1 : 0);
