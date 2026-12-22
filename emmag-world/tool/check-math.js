import assert from 'node:assert';
import { makeProblem, stepLevel, MAX_LEVEL } from '../src/math.js';

const bag = { res: 'stone', have: 3, need: 4 };
const TWO = ['compare', 'evenodd'];   // word answers: two buttons, not four

for (let lv = 0; lv <= MAX_LEVEL; lv++) {
  for (let i = 0; i < 4000; i++) {
    const p = makeProblem(lv, i % 3 === 0 ? bag : {});
    assert.equal(p.choices.length, TWO.includes(p.kind) ? 2 : 4, `choices for ${p.kind}: ${p.q}`);
    assert.equal(new Set(p.choices).size, p.choices.length, `choices distinct: ${p.q}`);
    assert.ok(p.choices.includes(p.answer), `answer present: ${p.q} -> ${p.answer} in ${p.choices}`);
    assert.ok(typeof p.answer === 'string' || p.answer >= 0, `no negative answers: ${p.q}`);
    if (p.choices.every((c) => typeof c === 'number')) assert.ok(p.choices.every((c) => c >= 0), `no negative choices: ${p.q}`);
    const n = (p.q.match(/\d+/g) || []).map(Number);
    if (p.kind === 'add20' || p.kind === 'add100' || p.kind === 'add100r' || p.kind === 'word-add') {
      assert.equal(p.answer, n[0] + n[1], p.q);
    }
    if (p.kind === 'sub20' || p.kind === 'sub100' || p.kind === 'sub100r' || p.kind === 'word-sub') {
      assert.equal(p.answer, n[0] - n[1], p.q);
    }
    if (p.kind === 'add100' || p.kind === 'sub100') {
      // no regrouping: the ones never carry or borrow
      assert.ok(p.kind === 'add100' ? (n[0] % 10) + (n[1] % 10) < 10 : n[0] % 10 >= n[1] % 10, `regrouped: ${p.q}`);
    }
    if (p.kind === 'add100r') assert.ok((n[0] % 10) + (n[1] % 10) >= 10, `no carry: ${p.q}`);
    if (p.kind === 'sub100r') assert.ok(n[0] % 10 < n[1] % 10, `no borrow: ${p.q}`);
    if (p.kind === 'skip') assert.equal(p.answer, n[2] + (n[1] - n[0]), p.q);
    if (p.kind === 'place') {
      const pl = /in the (\w+) place of (\d+)\?/.exec(p.q);
      assert.ok(pl, p.q);
      const div = pl[1] === 'hundreds' ? 100 : pl[1] === 'tens' ? 10 : 1;
      assert.equal(p.answer, Math.floor(+pl[2] / div) % 10, p.q);
      assert.ok(p.answer <= 9);
    }
    if (p.kind === 'placeval') {
      const m = /What does the (\d) mean in (\d+)\?/.exec(p.q);
      assert.ok(m, p.q);
      const idx = String(m[2]).indexOf(m[1]);
      assert.equal(p.answer, +m[1] * 10 ** (String(m[2]).length - 1 - idx), p.q);
    }
    if (p.kind === 'expand') {
      const m = /([\d?]+ \+ [\d?]+ \+ [\d?]+) = (\d+)/.exec(p.q);
      assert.ok(m, p.q);
      const parts = m[1].split(' + ').map((s) => (s === '?' ? p.answer : +s));
      assert.equal(parts[0] + parts[1] + parts[2], +m[2], p.q);
    }
    if (p.kind === 'moreless') {
      const m = /What is (\d+) (more|less) than (\d+)\?/.exec(p.q);
      assert.ok(m, p.q);
      assert.equal(p.answer, m[2] === 'more' ? +m[3] + +m[1] : +m[3] - +m[1], p.q);
      assert.ok(p.answer >= 0, p.q);
    }
    if (p.kind === 'half') assert.equal(p.answer, n[0] / 2, p.q);
    if (p.kind === 'arrays') assert.equal(p.answer, n[0] * n[1], p.q);
    if (p.kind === 'evenodd') {
      const last = +String(n[0]).slice(-1);
      assert.equal(p.answer, last % 2 ? 'odd' : 'even', p.q);
    }
    if (p.kind === 'compare') assert.equal(p.answer, Math.max(n[0], n[1]), p.q);
    if (p.kind === 'time') {
      const m = /(\d+) minutes after (\d+):(\d+)\?/.exec(p.q);
      assert.ok(m, p.q);
      const tot = (+m[2]) * 60 + (+m[3]) + (+m[1]);
      assert.equal(p.answer, `${Math.floor(tot / 60) % 24}:${String(tot % 60).padStart(2, '0')}`, p.q);
    }
    if (p.kind === 'mul' || p.kind === 'mul2') assert.equal(p.answer, n[0] * n[1], p.q);
    if (p.kind === 'big') assert.equal(p.answer, n[0] + n[1], p.q);
    if (p.kind === 'bigsub') assert.equal(p.answer, n[0] - n[1], p.q);
    if (p.kind === 'mul2x2') assert.equal(p.answer, n[0] * n[1], p.q);
    if (p.kind === 'div') assert.equal(p.answer, n[0] / n[1], p.q);
    if (p.kind === 'rem') assert.equal(p.answer, n[0] % n[1], p.q);
    if (p.kind === 'dec') {
      const [x, y] = p.q.match(/\d+\.\d+/g).map(Number);
      assert.ok(Math.abs(p.answer - (x + y)) < 1e-9, p.q);
      assert.ok(p.choices.every((c) => Math.abs(c * 10 - Math.round(c * 10)) < 1e-9), `not tenths: ${p.q}`);
    }
    if (p.kind === 'frac') {
      const [a, d, b] = n;
      assert.equal(p.answer, /−/.test(p.q) ? a - b : a + b, p.q);
      assert.ok(p.answer > 0 && p.answer <= d, p.q);
    }
    if (p.kind === 'area') {
      const ok = p.answer === n[0] * n[1] || p.answer === 2 * (n[0] + n[1]);
      assert.ok(ok, p.q);
    }
    if (p.kind === 'round') {
      const unit = /nearest 10\b/.test(p.q) ? 10 : 100;
      assert.equal(p.answer, Math.round(n[0] / unit) * unit, p.q);
    }
  }
}

// level 0 is place value first: no arithmetic beyond 20, but place questions
// reach the tens and hundreds digits
const L0 = new Set(['place', 'evenodd', 'compare', 'add20', 'sub20']);
for (let i = 0; i < 3000; i++) {
  const p = makeProblem(0, {});
  assert.ok(L0.has(p.kind), `level 0 gave ${p.kind}`);
  if (p.kind === 'add20' || p.kind === 'sub20') assert.ok(p.answer <= 20, p.q);
}
// every kind must actually be reachable, or the asserts above never run
const seen = new Set();
for (let lv = 0; lv <= MAX_LEVEL; lv++) for (let i = 0; i < 2000; i++) seen.add(makeProblem(lv, {}).kind);
for (const k of ['place', 'evenodd', 'compare', 'placeval', 'expand', 'moreless', 'skip', 'add100', 'sub100',
  'add100r', 'sub100r', 'half', 'time', 'arrays', 'mul2', 'mul2x2', 'div', 'rem', 'dec', 'frac', 'area']) {
  assert.ok(seen.has(k), `missing kind ${k}`);
}

// the shape of the ladder: L0-L3 are 2nd grade, L4 bridges, L5+ unchanged
const tier = (lv) => new Set(Array.from({ length: 2000 }, () => makeProblem(lv, {}).kind));
const l2 = tier(2), l4 = tier(4), bridge = tier(5), top = tier(MAX_LEVEL);
assert.ok(l2.has('add100r') && l2.has('sub100r') && l2.has('half') && l2.has('time'), `L2: ${[...l2]}`);
assert.ok(l4.has('mul') && !l4.has('mul2'), `L4 bridge: ${[...l4]}`);
assert.ok(bridge.has('mul2') && !bridge.has('big'), `bridge tier leaked: ${[...bridge]}`);
assert.ok(top.has('frac') && top.has('dec'), `top tier: ${[...top]}`);
assert.ok(MAX_LEVEL === 8, `level count ${MAX_LEVEL}`);
// the streak ladder: up at 3 clean, down at 3 wrong, never out of range
let st = { lvl: 0, streak: 0, miss: 0 };
for (let i = 0; i < 3; i++) st = stepLevel(st.lvl, st.streak, st.miss, 'clean');
assert.equal(st.lvl, 1, 'three clean answers promote');
st = { lvl: MAX_LEVEL, streak: 0, miss: 0 };
for (let i = 0; i < 9; i++) st = stepLevel(st.lvl, st.streak, st.miss, 'clean');
assert.equal(st.lvl, MAX_LEVEL, 'never above the top tier');
for (let i = 0; i < 3; i++) st = stepLevel(st.lvl, st.streak, st.miss, 'wrong');
assert.equal(st.lvl, MAX_LEVEL - 1, 'three misses step back one');
st = { lvl: 0, streak: 0, miss: 0 };
for (let i = 0; i < 9; i++) st = stepLevel(st.lvl, st.streak, st.miss, 'wrong');
assert.equal(st.lvl, 0, 'never below zero');
assert.deepEqual(stepLevel(3, 2, 1, 'sloppy'), { lvl: 3, streak: 0, miss: 1 }, 'sloppy keeps the level');
assert.deepEqual(stepLevel(3, 2, 2, 'wrong'), { lvl: 2, streak: 0, miss: 0 }, 'third miss drops');

// bag word problems replace only the add/sub kinds: levels without one never get a word problem
for (const lv of [4, 5, 7, 8]) {
  for (let i = 0; i < 1000; i++) {
    const p = makeProblem(lv, { ...bag, bias: 1 });
    assert.ok(!/^word-/.test(p.kind), `word problem on a level with no add/sub: L${lv} ${p.q}`);
  }
}
assert.ok(Array.from({ length: 300 }, () => makeProblem(0, { ...bag, bias: 1 }).kind).some((k) => k.startsWith('word-')), 'bag word problems still appear on add/sub kinds');

console.log(`math: ${(MAX_LEVEL + 1) * 4000 + 3000} problems OK across ${MAX_LEVEL + 1} levels`);
