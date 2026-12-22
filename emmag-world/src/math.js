// 2nd grade plan, place value first. L0: which digit is in which place, even or
// odd, which number is greater, add/sub within 20. L1: what a digit means (the
// 4 in 347 is 400), expanded form, 10/100 more or less, skip counting by
// 2/5/10/100, two-digit add/sub with no regrouping. L2: regrouping across ten,
// halves, time after the hour. L3: three-digit add/sub, rounding to 10/100,
// rows of stars. L4 bridges to the times tables. L5 is times tables with
// two-digit x one-digit, L6 is 3rd grade, L7-L8 are 4th grade: two-digit
// multiplication, division with remainders, tenths, fractions, area.
// Questions ramp by `level` (0..8) and, when the game passes its inventory,
// some are word problems about what Emma is actually carrying.

const ri = (a, b, rnd) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
const mix = (a, rand) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const PLAN = [
  ['place', 'place', 'evenodd', 'compare', 'add20', 'sub20'],
  ['placeval', 'expand', 'moreless', 'skip', 'add100', 'sub100'],
  ['add100r', 'sub100r', 'placeval', 'moreless', 'skip', 'half', 'time'],
  ['big', 'bigsub', 'round', 'arrays', 'placeval', 'moreless'],
  ['mul', 'mul', 'arrays', 'round', 'placeval', 'time'],
  ['mul', 'mul', 'mul2', 'round', 'place'],
  ['mul', 'mul', 'big', 'bigsub', 'round'],
  ['mul2', 'mul2x2', 'div', 'rem', 'round'],
  ['mul2x2', 'div', 'rem', 'dec', 'frac', 'area'],
];

export const MAX_LEVEL = PLAN.length - 1;

// The ramp lives here so it can be tested without a running game. 'clean' is a
// first-try answer, 'sloppy' a correct one after a miss, 'wrong' a miss.
export function stepLevel(lvl, streak, miss, kind) {
  if (kind === 'clean') {
    streak += 1;
    if (streak >= 3) return { lvl: Math.min(MAX_LEVEL, lvl + 1), streak: 0, miss: 0 };
    return { lvl, streak, miss: 0 };
  }
  if (kind === 'sloppy') return { lvl, streak: 0, miss };
  miss += 1;
  return miss >= 3 ? { lvl: Math.max(0, lvl - 1), streak: 0, miss: 0 } : { lvl, streak: 0, miss };
}

const NAMES = { wood: 'twigs', stone: 'stones', bloom: 'flowers', spark: 'sparkles' };
const WORDY = new Set(['add20', 'sub20', 'add100', 'sub100', 'add100r', 'sub100r', 'big', 'bigsub']);

export function makeProblem(level = 0, ctx = {}, rand = Math.random) {
  const lv = Math.max(0, Math.min(PLAN.length - 1, level | 0));
  const kinds = PLAN[lv];
  const kind = pick(kinds, rand);
  let q, answer, hint;
  const extra = [];          // hand-picked wrong answers, better than random noise

  // answers that are words: two options, no bag word problem
  if (kind === 'evenodd') {
    const n = ri(12, 989, rand);
    answer = n % 2 ? 'odd' : 'even';
    return { q: `Is ${n} even or odd?`, answer, choices: [answer, answer === 'odd' ? 'even' : 'odd'],
      hint: 'Only the last digit matters: 0, 2, 4, 6, 8 is even; 1, 3, 5, 7, 9 is odd.', kind };
  }
  if (kind === 'compare') {
    const a = ri(105, 989, rand);
    let b = a + pick([-1, 1], rand) * ri(1, 45, rand);
    if (b < 100) b = a + ri(5, 40, rand);
    if (b === a) b = a + 1;
    answer = Math.max(a, b);
    return { q: `Which number is greater: ${a} or ${b}?`, answer, choices: mix([a, b], rand),
      hint: 'Compare the hundreds first, then the tens, then the ones.', kind };
  }
  if (kind === 'time') {
    const h = ri(1, 11, rand), m = pick([0, 10, 15, 20, 30, 40, 45, 50], rand), add = pick([10, 20, 30, 45, 60], rand);
    const tot = h * 60 + m + add;
    const fmt = (x) => `${Math.floor(x / 60) % 24}:${String(x % 60).padStart(2, '0')}`;
    answer = fmt(tot);
    const wrong = [fmt(tot + 10), fmt(tot - 10), fmt(tot + 60), fmt(tot - 30)].filter((s) => s !== answer);
    const ch = [answer];
    for (const s of mix(wrong, rand)) { if (ch.length >= 4) break; if (!ch.includes(s)) ch.push(s); }
    return { q: `What time is it ${add} minutes after ${fmt(h * 60 + m)}?`, answer, choices: mix(ch, rand),
      hint: `Add the minutes: ${m} + ${add}. If the minutes pass 60, the hour goes up by one.`, kind };
  }

  if (kind === 'add20') {
    const a = ri(2, 9, rand), b = ri(2, 9, rand);
    q = `${a} + ${b} = ?`; answer = a + b;
    hint = `Start at ${a} and count up ${b} more.`;
  } else if (kind === 'sub20') {
    const a = ri(11, 20, rand), b = ri(2, 9, rand);
    q = `${a} − ${b} = ?`; answer = a - b;
    hint = `Start at ${a} and count back ${b}.`;
  } else if (kind === 'add100') {
    // no regrouping: the ones stay under ten, the tens stay under a hundred
    const ao = ri(1, 7, rand), bo = ri(1, 9 - ao, rand), at = ri(1, 5, rand), bt = ri(1, 8 - at, rand);
    const a = at * 10 + ao, b = bt * 10 + bo;
    q = `${a} + ${b} = ?`; answer = a + b;
    hint = `Add the ones first: ${ao} + ${bo} = ${ao + bo}, then the tens.`;
  } else if (kind === 'sub100') {
    // no borrowing: she never takes away more ones than she has
    const at = ri(3, 9, rand), bt = ri(1, at - 1, rand), ao = ri(2, 9, rand), bo = ri(1, ao, rand);
    const a = at * 10 + ao, b = bt * 10 + bo;
    q = `${a} − ${b} = ?`; answer = a - b;
    hint = `Take the ones first: ${ao} − ${bo} = ${ao - bo}, then the tens.`;
  } else if (kind === 'add100r') {
    const ao = ri(3, 9, rand), bo = ri(10 - ao, 9, rand), at = ri(1, 5, rand), bt = ri(1, 8 - at, rand);
    const a = at * 10 + ao, b = bt * 10 + bo;
    q = `${a} + ${b} = ?`; answer = a + b;
    hint = `Add the ones: ${ao} + ${bo} = ${ao + bo}. That is a ten and ${ao + bo - 10} — carry the ten!`;
  } else if (kind === 'sub100r') {
    const at = ri(4, 9, rand), bt = ri(1, at - 1, rand), ao = ri(1, 8, rand), bo = ri(ao + 1, 9, rand);
    const a = at * 10 + ao, b = bt * 10 + bo;
    q = `${a} − ${b} = ?`; answer = a - b;
    hint = `${ao} is smaller than ${bo}, so borrow a ten: ${ao} + 10 = ${ao + 10}, then take away.`;
  } else if (kind === 'mul') {
    const a = ri(2, 9, rand), b = ri(2, 10, rand);
    q = `${a} × ${b} = ?`; answer = a * b;
    hint = `Think of ${b} rows of ${a}. Count up by ${a}s.`;
  } else if (kind === 'mul2') {
    const a = ri(12, 29, rand), b = ri(2, 5, rand);
    q = `${a} × ${b} = ?`; answer = a * b;
    hint = `Split ${a} into tens and ones: ${Math.floor(a / 10) * 10} × ${b}, then ${a % 10} × ${b}.`;
  } else if (kind === 'mul2x2') {
    const a = ri(12, 29, rand), b = ri(11, 19, rand);
    q = `${a} × ${b} = ?`; answer = a * b;
    hint = `Split ${b} into ${Math.floor(b / 10) * 10} and ${b % 10}: ${a} × ${Math.floor(b / 10) * 10}, then ${a} × ${b % 10}.`;
  } else if (kind === 'div') {
    const b = ri(2, 9, rand), k = ri(3, 12, rand);
    q = `${b * k} ÷ ${b} = ?`; answer = k;
    hint = `How many ${b}s fit in ${b * k}?`;
  } else if (kind === 'rem') {
    const b = ri(3, 9, rand), k = ri(2, 9, rand), r = ri(1, b - 1, rand);
    q = `${b * k + r} ÷ ${b} — what is the remainder?`; answer = r;
    hint = `Find the biggest multiple of ${b} that fits, then count what is left.`;
  } else if (kind === 'dec') {
    const a = ri(11, 89, rand), b = ri(11, 89, rand);   // tenths, kept as integers
    q = `${(a / 10).toFixed(1)} + ${(b / 10).toFixed(1)} = ?`; answer = a + b;
    hint = `Line up the decimal points, add the tenths, then the ones.`;
  } else if (kind === 'frac') {
    const d = pick([4, 5, 6, 8, 10], rand), sub = rand() < 0.45;
    const hi = ri(2, d - 1, rand), lo = ri(1, hi - 1, rand);
    const [a, b] = sub ? [hi, lo] : [lo, ri(1, d - lo, rand)];
    q = `${a}/${d} ${sub ? '−' : '+'} ${b}/${d} = ?/${d}`;
    answer = sub ? a - b : a + b;
    hint = `The bottoms match, so ${sub ? 'subtract' : 'add'} the tops: ${a} ${sub ? '−' : '+'} ${b}.`;
  } else if (kind === 'area') {
    const w = ri(3, 12, rand), h = ri(3, 12, rand), per = rand() < 0.5;
    q = per ? `A rectangle is ${w} by ${h}. What is the distance all the way around?`
      : `A rectangle is ${w} by ${h}. What is the area?`;
    answer = per ? 2 * (w + h) : w * h;
    hint = per ? `Go all the way round: ${w} + ${h} + ${w} + ${h}.` : `Area is length × width: ${w} × ${h}.`;
  } else if (kind === 'big') {
    const a = ri(150, 640, rand), b = ri(105, 299, rand);
    q = `${a} + ${b} = ?`; answer = a + b;
    hint = `Add the hundreds, then the tens, then the ones.`;
  } else if (kind === 'bigsub') {
    const a = ri(320, 980, rand), b = ri(115, 289, rand);
    q = `${a} − ${b} = ?`; answer = a - b;
    hint = `Take away the hundreds first, then the tens, then the ones.`;
  } else if (kind === 'round') {
    const n = ri(112, 989, rand), tens = rand() < 0.5;
    const unit = tens ? 10 : 100;
    q = `What is ${n} rounded to the nearest ${tens ? 10 : '100'}?`;
    answer = Math.round(n / unit) * unit;
    hint = tens ? `Look at the ones digit: 1–4 rounds down, 5–9 rounds up.`
      : `Look at the tens digit: 1–4 rounds down, 5–9 rounds up.`;
  } else if (kind === 'skip') {
    const step = pick([2, 5, 10, 100], rand), start = step * ri(1, 4, rand);
    q = `${start}, ${start + step}, ${start + step * 2}, ?`;
    answer = start + step * 3;
    hint = `What are we counting by? Keep the same step.`;
  } else if (kind === 'place') {
    const three = rand() < 0.65;
    const n = three ? ri(100, 989, rand) : ri(12, 99, rand);
    const pl = pick(three ? ['ones', 'tens', 'hundreds'] : ['ones', 'tens'], rand);
    const div = pl === 'ones' ? 1 : pl === 'tens' ? 10 : 100;
    q = `Which digit is in the ${pl} place of ${n}?`;
    answer = Math.floor(n / div) % 10;
    hint = pl === 'ones' ? 'The ones digit is the last one.'
      : pl === 'tens' ? 'The tens digit is the second one from the right.'
      : 'The hundreds digit is the third one from the right.';
  } else if (kind === 'placeval') {
    // the digit asked about appears once in the number, or the question has two right answers
    let n, digits, cands;
    do {
      n = rand() < 0.75 ? ri(102, 989, rand) : ri(12, 99, rand);
      digits = String(n).split('');
      cands = digits.map((_, k) => k).filter((k) => digits[k] !== '0' && digits.filter((x) => x === digits[k]).length === 1);
    } while (!cands.length);
    const idx = pick(cands, rand);
    const dgt = +digits[idx], place = digits.length - 1 - idx;
    answer = dgt * 10 ** place;
    q = `What does the ${dgt} mean in ${n}?`;
    hint = place === 0 ? `It is in the ones place, so it means ${dgt}.`
      : place === 1 ? `It is in the tens place: ${dgt} tens = ${answer}.`
      : `It is in the hundreds place: ${dgt} hundreds = ${answer}.`;
    extra.push(dgt, dgt * 10, dgt * 100, dgt * 1000);
  } else if (kind === 'expand') {
    const h = ri(1, 9, rand) * 100, t = ri(1, 9, rand) * 10, o = ri(1, 9, rand), n = h + t + o;
    const parts = [h, t, o], miss = Math.floor(rand() * 3);
    q = `What number is missing? ${parts.map((v, k) => (k === miss ? '?' : v)).join(' + ')} = ${n}`;
    answer = parts[miss];
    hint = `${n} splits into hundreds, tens and ones. What does this place hold?`;
    const dgt = answer >= 100 ? answer / 100 : answer >= 10 ? answer / 10 : answer;
    extra.push(dgt, dgt * 10, dgt * 100, dgt * 1000);
  } else if (kind === 'moreless') {
    const n = ri(105, 980, rand), step = rand() < 0.5 ? 10 : 100, add = rand() < 0.5;
    q = `What is ${step} ${add ? 'more' : 'less'} than ${n}?`;
    answer = add ? n + step : n - step;
    hint = `Only the ${step === 10 ? 'tens' : 'hundreds'} digit changes: one ${add ? 'more' : 'less'}.`;
    extra.push(n, n + (add ? -step : step), answer + step, answer - step, n + (add ? 100 : -100), n + (add ? 10 : -10));
  } else if (kind === 'half') {
    const n = ri(3, 20, rand) * 2;
    q = `What is half of ${n}?`; answer = n / 2;
    hint = `Share ${n} into 2 equal groups.`;
    extra.push(n * 2, n - 2, answer + 1, answer - 1);
  } else if (kind === 'arrays') {
    const r = ri(2, 5, rand), c = ri(2, 6, rand);
    q = `${r} rows of ${c} stars. How many stars?`; answer = r * c;
    hint = `Count by ${c}s: ${Array.from({ length: r }, (_, k) => c * (k + 1)).join(', ')}.`;
  }

  // word problems built from her real bag, so the maths is about the game — but only
  // on the add/sub kinds: swapping them in regardless of kind made every stone gate
  // a subtraction question, whatever her level
  const res = ctx.res, have = ctx.have | 0, need = ctx.need | 0;
  let kindOut = kind;
  if (res && NAMES[res] && WORDY.has(kind) && rand() < (ctx.bias ?? 0.45)) {
    const things = NAMES[res];
    if (need > have) {
      q = `You need ${need} ${things} for this build. You have ${have}. How many more?`;
      answer = need - have;
      hint = `Count up from ${have} until you reach ${need}.`;
      kindOut = 'word-sub';
    } else {
      const more = ri(2, 9, rand);
      q = `You have ${have} ${things} and find ${more} more. How many now?`;
      answer = have + more;
      hint = `Start at ${have} and count up ${more}.`;
      kindOut = 'word-add';
    }
    extra.length = 0;
  }

  const choices = new Set([answer]);
  extra.forEach((c) => { if (choices.size < 4 && c >= 0 && c !== answer) choices.add(c); });
  // rounding is a four-way choice a kid can reason about, not a number soup
  if (kindOut === 'round') {
    const unit = /nearest 10\b/.test(q) ? 10 : 100;
    [answer - unit, answer + unit, Math.round((answer + ri(1, 40, rand)) / unit) * unit].forEach((c) => c >= 0 && choices.add(c));
    while (choices.size < 4) choices.add(answer + unit * choices.size);
  }
  const spread = kindOut === 'place' ? 4
    : kindOut === 'round' || kindOut === 'moreless' || kindOut === 'half' ? 10
    : kindOut === 'mul2' ? 20
    : kindOut === 'mul2x2' ? 40
    : kindOut === 'div' || kindOut === 'rem' ? 5
    : kindOut === 'frac' ? 3
    : kindOut === 'dec' ? 12
    : kindOut === 'area' ? 14
    : kindOut === 'big' || kindOut === 'bigsub' ? 30
    : Math.max(4, Math.round(Math.abs(answer) * 0.4));
  let guard = 0;
  while (choices.size < 4 && guard++ < 80) {
    const off = ri(1, Math.max(3, spread), rand) * (rand() < 0.5 ? -1 : 1);
    const c = answer + off;
    if (c >= 0 && c !== answer) choices.add(c);
  }
  let fill = 0;
  while (choices.size < 4) choices.add(answer + 3 + fill++);

  const arr = mix([...choices], rand);
  // tenths stay integers until here: 2.7 + 1 is not 3.7 in binary floating point
  if (kindOut === 'dec') return { q, answer: answer / 10, choices: arr.map((c) => c / 10), hint, kind };
  return { q, answer, choices: arr, hint, kind: kindOut };
}
