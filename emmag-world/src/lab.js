import * as THREE from 'three';

// ---------------------------------------------------------------- the puzzle lab
// Fork-only. One hall, one pedestal per puzzle type from docs/puzzles-and-voxel-path.md,
// so the real feel can be tested on the phone before any of it enters the main world.
// Progress lives in its own key: her save is untouched, nothing here can be lost.

const KEY = 'emmaworld.lab.v1';
const el = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const stars = (n) => '★'.repeat(Math.max(0, n | 0)) + '☆'.repeat(Math.max(0, 3 - (n | 0)));
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const keep = (p) => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* progress is nice to have */ } };

const CSS = `
#lab{position:fixed;inset:0;z-index:12;display:none;place-items:center;background:rgba(12,10,26,.64);backdrop-filter:blur(7px);padding:8px}
#lab.on{display:grid}
.labcard{width:min(780px,97vw);max-height:96dvh;display:flex;flex-direction:column;border-radius:20px;overflow:hidden;
  background:linear-gradient(170deg,#2a1c4a,#1c1233);border:1px solid rgba(183,156,232,.28);box-shadow:0 24px 70px rgba(0,0,0,.5)}
.labhead{display:flex;align-items:center;gap:10px;padding:8px 12px;border-bottom:1px solid rgba(183,156,232,.18)}
.labname{flex:1;font-size:13px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#b79ce8}
.labstar{font-size:16px;letter-spacing:.06em;color:#ffd9a0}
.labx{width:40px;height:36px;border-radius:11px;border:1px solid rgba(183,156,232,.3);background:rgba(253,246,236,.06);color:#fdf6ec;font-size:17px;font-weight:800}
.labbody{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:9px;align-items:center;justify-content:safe center}
.labfoot{padding:6px 12px 10px;min-height:34px;text-align:center;font-size:14px;font-weight:700;color:#ffd9a0;line-height:1.3}
.labrow{display:flex;gap:9px;flex-wrap:wrap;justify-content:center;align-items:center}
.labbtn{padding:12px 16px;border-radius:13px;border:1px solid rgba(183,156,232,.3);background:rgba(253,246,236,.07);
  color:#fdf6ec;font:inherit;font-size:19px;font-weight:800;min-width:64px}
.labbtn:active{background:rgba(183,156,232,.3)}
.labbtn.good{background:rgba(140,230,160,.26);border-color:rgba(140,230,160,.6)}
.labbtn.bad{background:rgba(240,120,120,.2);border-color:rgba(240,120,120,.5)}
.labbtn.sel{background:rgba(255,225,150,.22);border-color:rgba(255,225,150,.7)}
.labgrid{display:grid;gap:5px}
.cell{display:grid;place-items:center;border-radius:8px;background:rgba(253,246,236,.08);font-size:19px;font-weight:800;color:#fdf6ec}
.cell.on{background:rgba(255,225,150,.9);color:#2a1c4a}
.cell.hit{outline:3px solid rgba(140,230,160,.9);outline-offset:-3px}
.labcv{max-width:100%;border-radius:12px;background:#16233a;touch-action:none}
.labtiles{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}
.tile{width:46px;height:52px;border-radius:10px;background:rgba(253,246,236,.1);border:1px solid rgba(183,156,232,.3);
  color:#fdf6ec;font:inherit;font-size:22px;font-weight:900;text-transform:uppercase;display:grid;place-items:center}
.tile:active{background:rgba(183,156,232,.3)}
.slot{width:46px;height:52px;border-radius:10px;border:1px dashed rgba(183,156,232,.45);display:grid;place-items:center;font-size:22px;font-weight:900}
@media (max-height:520px){ .labbody{padding:6px 10px;gap:6px} .labbtn{padding:9px 13px;font-size:17px} .labfoot{padding:4px 10px 7px;font-size:13px}
  .tile{width:40px;height:46px;font-size:19px} .slot{width:40px;height:46px;font-size:19px} .labtiles{gap:4px} }
@media (max-height:420px){ .labhead{padding:5px 9px} .labfoot{min-height:26px;padding:3px 9px 5px;font-size:12px}
  .labbody{padding:4px 8px;gap:4px} .labx{height:32px} }
`;

export class Lab {
  constructor(d) {
    this.d = d;
    this.prog = Object.assign({}, load());
    this.st = [];
    this.cur = null;
    this.sel = 0;
  }

  // ------------------------------------------------------------ world side
  init() {
    const d = this.d;
    injectCss();
    this.at = this.findSpot(d.player.position.x, d.player.position.z);
    const g = new THREE.Group();
    g.position.set(this.at.x, 0, this.at.z);
    d.scene.add(g);
    this.group = g;

    // a flat pad, not a platform: 12 cm of floor she walks straight over, so the
    // hall needs no collision rule at all
    const slab = new THREE.Mesh(new THREE.BoxGeometry(24, 0.12, 14), new THREE.MeshToonMaterial({ color: 0x8f93a8 }));
    slab.position.set(0, 0.06, 0);
    slab.receiveShadow = true;
    g.add(slab);
    // a kerb so the pad reads as a place, not a stain on the grass
    for (const [x, z, w, dd] of [[0, -7, 24, 0.3], [0, 7, 24, 0.3], [-12, 0, 0.3, 14], [12, 0, 0.3, 14]]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, dd), new THREE.MeshToonMaterial({ color: 0x6c7085 }));
      r.position.set(x, 0.11, z);
      g.add(r);
    }
    // two lamp posts at the entrance, so the hall is findable from the field
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.1, 6), new THREE.MeshToonMaterial({ color: 0x4a3f2e }));
      post.position.set(sx * 3.4, 1.55, 8.2);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe6a8 }));
      lamp.position.set(sx * 3.4, 3.2, 8.2);
      g.add(post, lamp);
    }

    STATIONS.forEach((def, i) => {
      const row = i < 6 ? 0 : 1;
      const col = row ? i - 6 : i;
      const x = row ? (col - 2) * 3.9 : (col - 2.5) * 3.9;
      const z = row ? -3.4 : 2.4;
      const st = { ...def, i, x, z, wx: this.at.x + x, wz: this.at.z + z };

      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.95, 10), new THREE.MeshToonMaterial({ color: 0x9a8f7a }));
      ped.position.set(x, 0.68, z);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), new THREE.MeshBasicMaterial({ color: def.tint }));
      orb.position.set(x, 1.45, z);
      g.add(ped, orb);

      const cv = document.createElement('canvas');
      cv.width = 256; cv.height = 96;
      const tex = new THREE.CanvasTexture(cv);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.94), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
      sign.position.set(x, 2.05, z + 0.5);
      sign.rotation.y = 0;   // both rows face the way she walks in, from +z
      g.add(sign);
      st.sign = { cv, tex };
      this.st.push(st);
    });

    this.buildHallBoard(g);
    this.paintAll();

    this.panel = el('div', '', null);
    this.panel.id = 'lab';
    this.card = el('div', 'labcard');
    const head = el('div', 'labhead');
    this.nameEl = el('span', 'labname');
    this.starEl = el('span', 'labstar');
    const x = el('button', 'labx', '✕');
    x.onclick = () => this.close();
    head.append(this.nameEl, this.starEl, x);
    this.body = el('div', 'labbody');
    this.foot = el('div', 'labfoot');
    this.card.append(head, this.body, this.foot);
    this.panel.append(this.card);
    document.body.append(this.panel);

    if (new URLSearchParams(location.search).has('lab')) {
      d.player.position.set(this.at.x, 0.5, this.at.z + 11.4);
      d.player.rotation.y = Math.PI;
    }
  }

  // a clear, flat, dry patch near wherever she starts
  findSpot(px, pz) {
    const { hillAt, inWater, camps } = this.d;
    const ok = (x, z) => {
      for (let dx = -11; dx <= 11; dx += 5.5) {
        for (let dz = -7; dz <= 7; dz += 7) {
          if (hillAt(x + dx, z + dz) > 0.25 || inWater(x + dx, z + dz, 3)) return false;
        }
      }
      return !camps.some((c) => Math.hypot(c.x - x, c.z - z) < 16);
    };
    for (let r = 16; r <= 48; r += 8) {
      for (let a = 0; a < 12; a++) {
        const x = px + Math.cos((a / 12) * Math.PI * 2) * r;
        const z = pz + Math.sin((a / 12) * Math.PI * 2) * r;
        if (ok(x, z)) return { x, z };
      }
    }
    // ponytail: no clear patch found; walk out until the water is behind us and accept the grass
    for (let d = 18; d <= 42; d += 8) if (!inWater(px, pz + d, 3)) return { x: px, z: pz + d };
    return { x: px, z: pz + 18 };
  }

  near(px, pz, bd) {
    let best = null;
    for (const st of this.st) {
      const d = Math.hypot(st.wx - px, st.wz - pz);
      if (d < 2.1 && d < bd) { bd = d; best = { d, st }; }
    }
    return best;
  }

  buildHallBoard(g) {
    const cv = document.createElement('canvas');
    cv.width = 512; cv.height = 200;
    const tex = new THREE.CanvasTexture(cv);
    const board = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.8), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    board.position.set(0, 2.9, -6.6);   // back of the hall, facing the way she walks in
    board.rotation.y = 0;
    g.add(board);
    this.board = { cv, tex };
  }

  paintAll() {
    for (const st of this.st) paintSign(st, this.prog[st.id] | 0);
    paintBoard(this.board, this.st, this.prog);
  }

  // ------------------------------------------------------------ panel side
  open(st) {
    if (this.cur) return;
    this.d.stopMove?.();
    this.cur = st;
    const gen = this.gen = (this.gen | 0) + 1;
    this.nameEl.textContent = st.name;
    this.starEl.textContent = stars(this.prog[st.id] | 0);
    this.body.innerHTML = '';
    this.foot.textContent = '';
    this.panel.classList.add('on');
    const api = {
      say: (t) => { this.foot.textContent = t; },
      sfx: this.d.sfx,
      alive: () => this.cur === st && this.gen === gen,
      done: (n) => this.finish(st, n),
    };
    try { st.make(this.body, api); } catch (err) { api.say('Something broke — tap ✕ and play it again.'); console.error(err); }
  }

  finish(st, n) {
    const best = Math.max(this.prog[st.id] | 0, Math.min(3, n | 0));
    this.prog[st.id] = best;
    keep(this.prog);
    this.starEl.textContent = stars(best);
    paintSign(st, best);
    paintBoard(this.board, this.st, this.prog);
    this.d.sfx?.chime?.();
    this.d.burst?.(new THREE.Vector3(st.wx, 1.4, st.wz), 0xffe6a8, 16, 3);
    this.foot.textContent = best >= 3 ? 'ALL THREE STARS ★★★' : `STARS: ${stars(best)}`;
    const gen = this.gen;
    setTimeout(() => { if (this.cur === st && this.gen === gen) this.close(); }, 1500);
  }

  close() {
    this.cur = null;
    this.gen = (this.gen | 0) + 1;   // retires every timer and loop the old session left running
    this.panel.classList.remove('on');
    this.body.innerHTML = '';
    this.d.sfx?.blip?.(420, 0.08, 'sine', 0.1);
  }

  test() { return selftest(); }
}

// ---------------------------------------------------------------- stations
const STATIONS = [
  { id: 'lanterns', name: 'Pattern lanterns', tint: 0xffd08a, make: mkVault },
  { id: 'missing', name: 'Missing number', tint: 0x9fd8ff, make: mkMissing },
  { id: 'sort', name: 'Sort the harvest', tint: 0xbfe89a, make: mkSort },
  { id: 'riddles', name: 'Riddle friend', tint: 0xf2a0c8, make: mkRiddles },
  { id: 'queue', name: 'Fluffy path-queue', tint: 0xe8c46a, make: mkQueue },
  { id: 'pipes', name: 'Water pipes', tint: 0x8ad9e8, make: mkPipes },
  { id: 'balance', name: 'Balance scale', tint: 0xd8b8ff, make: mkBalance },
  { id: 'hidden', name: 'Hidden objects', tint: 0xffb98a, make: mkHidden },
  { id: 'maze', name: 'Maze with keys', tint: 0xa8e8c0, make: mkMaze },
  { id: 'words', name: 'Word tiles', tint: 0xfff0a0, make: mkWords },
  { id: 'mosaic', name: 'Build-a-picture', tint: 0xf0a0a0, make: mkMosaic },
];

const btn = (t, cls) => el('button', `labbtn ${cls || ''}`, String(t));
const shuffle = (a) => { const c = a.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; };
const seqOf = (n, max) => { const s = []; while (s.length < n) { const v = Math.floor(Math.random() * max); if (v !== s[s.length - 1]) s.push(v); } return s; };

// 1 ------------------------------------------------------------- lanterns
function mkVault(b, api) {
  const N = 4, row = el('div', 'labrow'), lamps = [];
  for (let i = 0; i < N; i++) {
    const d = el('div', 'cell', '🏮');
    d.style.cssText = 'width:72px;height:92px;border-radius:16px;font-size:34px;background:rgba(253,246,236,.1)';
    d.onclick = () => tap(i);
    row.append(d); lamps.push(d);
  }
  b.append(row);
  let round = 0, seq = [], turn = 0, playing = true;
  const play = async () => {
    playing = true; turn = 0;
    await wait(420);
    for (const i of seq) {
      if (!api.alive()) return;
      lamps[i].classList.add('on');
      api.sfx?.blip?.(520 + i * 90, 0.16, 'sine', 0.15);
      await wait(420);
      lamps[i].classList.remove('on');
      await wait(170);
    }
    if (!api.alive()) return;
    playing = false;
    api.say('Your turn — tap them in that order');
  };
  const next = () => {
    round += 1;
    if (round > 3) return api.done(3);
    seq = seqOf(2 + round, N);
    api.say(`Watch — round ${round} of 3`);
    play();
  };
  function tap(i) {
    if (playing || !api.alive()) return;
    if (i !== seq[turn]) {
      lamps[i].classList.add('bad');
      setTimeout(() => lamps[i].classList.remove('bad'), 340);
      api.sfx?.blip?.(150, 0.3, 'square', 0.2);
      api.say('Not that one — watch again');
      play();                      // play() locks taps again before it awaits
      return;
    }
    lamps[i].classList.add('on');
    setTimeout(() => lamps[i].classList.remove('on'), 200);
    api.sfx?.blip?.(620 + i * 90, 0.1, 'sine', 0.16);
    turn += 1;
    if (turn >= seq.length) { playing = true; api.say('Yes!'); setTimeout(() => { if (api.alive()) next(); }, 700); }
  }
  next();
}

// 2 ------------------------------------------------------------- missing number
function mkMissing(b, api) {
  const q = el('div', 'q');
  q.style.cssText = 'font-size:42px;font-weight:900;margin:2px 0 4px';
  const row = el('div', 'labrow');
  b.append(q, row);
  let round = 0, misses = 0, locked = false;
  const step = () => {
    locked = false;
    round += 1;
    if (round > 5) return api.done(misses === 0 ? 3 : misses <= 2 ? 2 : 1);
    const p = missingProblem(round);
    q.textContent = p.q;
    row.innerHTML = '';
    p.choices.forEach((c) => {
      const t = btn(c);
      t.onclick = () => {
        if (locked) return;
        if (c === p.ans) {
          locked = true;
          t.classList.add('good'); api.sfx?.chime?.(); api.say('Yes!');
          setTimeout(() => { if (api.alive()) step(); }, 540);
        } else {
          t.classList.add('bad'); misses += 1;
          api.sfx?.blip?.(150, 0.25, 'square', 0.2);
          api.say(`Not quite — it is ${p.ans}`);
        }
      };
      row.append(t);
    });
    api.say(`Round ${round} of 5`);
  };
  step();
}

// 3 ------------------------------------------------------------- sort
const SORT_ROUNDS = [
  { q: 'Sort by COLOUR', bins: [{ k: 'red', t: 'RED', s: 'background:#e2534f' }, { k: 'blue', t: 'BLUE', s: 'background:#4f7ce2' }, { k: 'green', t: 'GREEN', s: 'background:#4fa860' }],
    items: [['red', '🍎'], ['blue', '🫐'], ['green', '🥦'], ['red', '🍓'], ['green', '🥝'], ['blue', '🐳'], ['red', '🌹'], ['green', '🌿'], ['blue', '🫐']] },
  { q: 'Sort by SIZE', bins: [{ k: 's', t: 'SMALL' }, { k: 'm', t: 'MEDIUM' }, { k: 'l', t: 'BIG' }],
    items: [['s', '🪨', 13], ['m', '🪨', 22], ['l', '🪨', 34], ['s', '🪨', 13], ['l', '🪨', 34], ['m', '🪨', 22], ['m', '🪨', 22], ['s', '🪨', 13], ['l', '🪨', 34]] },
  { q: 'Does it float?', bins: [{ k: 'f', t: 'FLOATS' }, { k: 's', t: 'SINKS' }],
    items: [['f', '🦆'], ['s', '🪨'], ['f', '🍃'], ['s', '🔩'], ['f', '🪵'], ['s', '🧱'], ['f', '🛶'], ['s', '⚓']] },
];

function mkSort(b, api) {
  let round = 0;
  const step = () => {
    round += 1;
    if (round > SORT_ROUNDS.length) return api.done(3);
    const R = SORT_ROUNDS[round - 1];
    b.innerHTML = '';
    const title = el('div', '', R.q);
    title.style.cssText = 'font-size:15px;letter-spacing:.12em;font-weight:800;color:#b79ce8;text-transform:uppercase';
    const pile = el('div', 'labrow');
    const bins = el('div', 'labrow');
    b.append(title, pile, bins);
    const left = R.items.slice();
    let sel = -1;
    const draw = () => {
      pile.innerHTML = '';
      left.forEach((it, i) => {
        const n = el('div', 'cell', it[1]);
        n.style.cssText = `width:54px;height:54px;border-radius:12px;font-size:${it[2] || 24}px;${sel === i ? 'outline:3px solid #ffe6a8' : ''}`;
        n.onclick = () => { sel = (sel === i ? -1 : i); draw(); };
        pile.append(n);
      });
      if (!left.length) { api.say('All sorted!'); setTimeout(() => { if (api.alive()) step(); }, 600); }
    };
    R.bins.forEach((bn) => {
      const t = btn(bn.t);
      t.style.cssText = `font-size:16px;padding:14px 12px;min-width:96px;${bn.s || ''}`;
      t.onclick = () => {
        if (sel < 0) { api.say('Tap an item first'); return; }
        const it = left[sel];
        if (it[0] !== bn.k) { api.sfx?.blip?.(150, 0.22, 'square', 0.18); t.classList.add('bad'); setTimeout(() => t.classList.remove('bad'), 320); api.say(`That one does not go in ${bn.t}`); return; }
        api.sfx?.blip?.(640, 0.08, 'sine', 0.14);
        left.splice(sel, 1); sel = -1; draw();
      };
      bins.append(t);
    });
    draw();
    api.say(`Round ${round} of 3 — tap an item, then a basket`);
  };
  step();
}

// 4 ------------------------------------------------------------- riddles
const RIDDLES = [
  { q: 'I have hands but cannot clap. What am I?', a: ['A clock', 'A tree', 'A river'] },
  { q: 'The more you take, the more you leave behind. What are they?', a: ['Footsteps', 'Breaths', 'Coins'] },
  { q: 'I am tall when I am young and short when I am old. What am I?', a: ['A candle', 'A house', 'A snake'] },
  { q: 'What has to be broken before you can use it?', a: ['An egg', 'A stick', 'A window'] },
  { q: 'I fly but have no wings. I cry but have no eyes. What am I?', a: ['A cloud', 'A bird', 'A bee'] },
  { q: 'What gets wetter the more it dries?', a: ['A towel', 'A sponge', 'A puddle'] },
  { q: 'What has keys but cannot open a lock?', a: ['A piano', 'A door', 'A box'] },
  { q: 'What goes up but never comes down?', a: ['Your age', 'A kite', 'The sun'] },
  { q: 'What has a neck but no head?', a: ['A bottle', 'A scarf', 'A giraffe'] },
  { q: 'What can you catch but never throw?', a: ['A cold', 'A ball', 'A fish'] },
  { q: 'What has one eye but cannot see?', a: ['A needle', 'A storm', 'A potato'] },
  { q: 'I have legs but cannot walk. What am I?', a: ['A table', 'A dog', 'A river'] },
];

function mkRiddles(b, api) {
  const set = shuffle(RIDDLES).slice(0, 6);
  let i = 0, misses = 0, locked = false;
  const who = el('div', '', '🦊 PIP ASKS');
  who.style.cssText = 'font-size:11px;letter-spacing:.18em;font-weight:800;color:#b79ce8';
  const q = el('div', '');
  q.style.cssText = 'font-size:19px;font-weight:800;line-height:1.35;text-align:center;max-width:94%';
  const row = el('div', 'labrow');
  b.append(who, q, row);
  const step = () => {
    locked = false;
    if (i >= set.length) return api.done(misses === 0 ? 3 : misses <= 2 ? 2 : 1);
    const r = set[i];
    q.textContent = r.q;
    row.innerHTML = '';
    shuffle(r.a).forEach((a) => {
      const t = btn(a);
      t.style.fontSize = '17px';
      t.onclick = () => {
        if (locked) return;
        if (a === r.a[0]) { locked = true; t.classList.add('good'); api.sfx?.chime?.(); i += 1; api.say('Got it!'); setTimeout(() => { if (api.alive()) step(); }, 600); }
        else { t.classList.add('bad'); misses += 1; api.sfx?.blip?.(150, 0.25, 'square', 0.2); api.say('Not that one — try again'); }
      };
      row.append(t);
    });
    api.say(`Riddle ${i + 1} of ${set.length}`);
  };
  step();
}

// 5 ------------------------------------------------------------- Fluffy path-queue
const ARROWS = ['↑', '→', '↓', '←'];
const DELTA = [[0, -1], [1, 0], [0, 1], [-1, 0]];
const QUEUE_LEVELS = [
  { n: 4, start: [0, 3], bone: [3, 0], rocks: [[1, 1], [2, 2]], max: 8 },
  { n: 4, start: [0, 0], bone: [3, 3], rocks: [[1, 0], [1, 1], [1, 2]], max: 10 },
  { n: 5, start: [0, 4], bone: [4, 0], rocks: [[1, 1], [2, 2], [3, 3], [1, 3]], max: 12 },
];

function mkQueue(b, api) {
  let level = 0, plan = [], busy = false, L = QUEUE_LEVELS[0], pos = L.start.slice();
  const grid = el('div', 'labgrid');
  grid.style.margin = '0 auto';
  const tray = el('div', 'labtiles');
  const tools = el('div', 'labrow');
  b.append(grid, tray, tools);

  // phones in landscape are ~360 tall once the browser chrome is in: a 4x4 of 44s
  // plus the tray and the controls runs past the card, so the grid gives way first
  const px = () => (L.n >= 5 ? 36 : innerHeight < 420 ? 38 : 44);
  const draw = () => {
    const s = px();
    grid.style.gridTemplateColumns = `repeat(${L.n}, ${s}px)`;
    grid.innerHTML = '';
    for (let y = 0; y < L.n; y++) for (let x = 0; x < L.n; x++) {
      const c = el('div', 'cell');
      c.style.cssText = `width:${s}px;height:${s}px;font-size:${s * 0.56}px`;
      if (L.rocks.some((r) => r[0] === x && r[1] === y)) c.textContent = '🪨';
      if (L.bone[0] === x && L.bone[1] === y) c.textContent = '🦴';
      if (pos[0] === x && pos[1] === y) { c.textContent = '🐕'; c.classList.add('on'); }
      grid.append(c);
    }
  };
  const drawTray = () => {
    tray.innerHTML = '';
    plan.forEach((d, i) => {
      const t = el('button', 'tile', ARROWS[d]);
      t.onclick = () => { if (busy) return; plan.splice(i, 1); drawTray(); };
      tray.append(t);
    });
    for (let i = plan.length; i < L.max; i++) tray.append(el('div', 'slot', ''));
  };
  const load = () => {
    L = QUEUE_LEVELS[level];
    pos = L.start.slice();
    plan = [];
    busy = false;   // unlocked here, not before the walk settles
    draw(); drawTray();
    api.say(`Plan Fluffy's walk to the bone — level ${level + 1} of ${QUEUE_LEVELS.length}`);
  };
  ARROWS.forEach((a, d) => {
    const t = btn(a);
    t.onclick = () => { if (busy || plan.length >= L.max) return; plan.push(d); drawTray(); api.sfx?.blip?.(520 + d * 60, 0.05, 'sine', 0.1); };
    tools.append(t);
  });
  const go = btn('GO', 'good');
  go.style.fontSize = '17px';
  go.onclick = async () => {
    if (busy || !plan.length) { api.say('Add some arrows first'); return; }
    busy = true; pos = L.start.slice(); draw();
    for (const d of plan) {
      await wait(230);
      if (!api.alive()) return;
      const [dx, dy] = DELTA[d];
      const nx = pos[0] + dx, ny = pos[1] + dy;
      if (nx < 0 || ny < 0 || nx >= L.n || ny >= L.n || L.rocks.some((r) => r[0] === nx && r[1] === ny)) {
        api.sfx?.blip?.(160, 0.3, 'square', 0.2);
        api.say('Fluffy bumps into it — change a card and try again');
        busy = false;
        return;
      }
      pos = [nx, ny]; draw(); api.sfx?.blip?.(720, 0.04, 'sine', 0.08);
      if (pos[0] === L.bone[0] && pos[1] === L.bone[1]) break;   // she's home; spare cards are extra
    }
    await wait(220);
    if (!api.alive()) return;
    if (pos[0] === L.bone[0] && pos[1] === L.bone[1]) {
      api.sfx?.chime?.();
      level += 1;
      if (level >= QUEUE_LEVELS.length) return api.done(3);
      api.say('She got it!');
      setTimeout(() => { if (api.alive()) load(); }, 700);
    } else { busy = false; api.say('Not quite to the bone — add more cards'); }
  };
  const clear = btn('CLEAR');
  clear.style.fontSize = '15px';
  clear.onclick = () => { if (busy) return; plan = []; drawTray(); };
  tools.append(go, clear);
  load();
}

// 6 ------------------------------------------------------------- pipes
const PIPE_MASK = (m, k) => ((m << k) | (m >> (4 - k))) & 15;

function genPipes(n, turns, seed) {
  const rnd = mulberry(seed);
  const m = new Array(n * n).fill(0);
  let x = 0, y = 0;
  const N = 1, E = 2, S = 4, W = 8;
  while (x < n - 1 || y < n - 1) {
    const goX = x < n - 1 && (y >= n - 1 || rnd() < 0.55);
    if (goX) { m[y * n + x] |= E; m[y * n + x + 1] |= W; x += 1; }
    else { m[y * n + x] |= S; m[(y + 1) * n + x] |= N; y += 1; }
  }
  for (let i = 0; i < m.length; i++) {
    if (m[i]) continue;
    const opts = [];
    if (i % n < n - 1) opts.push([E, i + 1, W]);
    if (i + n < m.length) opts.push([S, i + n, N]);
    if (i % n > 0) opts.push([W, i - 1, E]);
    if (i - n >= 0) opts.push([N, i - n, S]);
    const pick = opts[Math.floor(rnd() * opts.length)];
    if (pick && m[pick[1]] === 0) { m[i] |= pick[0]; m[pick[1]] |= pick[2]; }
  }
  for (let i = 0; i < m.length; i++) m[i] = PIPE_MASK(m[i], Math.floor(rnd() * 4));
  for (let t = 0; t < turns; t++) {
    const i = Math.floor(rnd() * m.length);
    m[i] = PIPE_MASK(m[i], 1);
  }
  // a scramble can land on a solved board; turn one tile until it is not
  for (let t = 0; t < 40 && pipeReach(m, n).has(n * n - 1); t++) {
    const i = Math.floor(rnd() * m.length);
    m[i] = PIPE_MASK(m[i], 1);
  }
  return { n, m };
}

function pipeReach(m, n = 4) {
  const N = 1, E = 2, S = 4, W = 8;
  const seen = new Set([0]);
  const q = [0];
  while (q.length) {
    const i = q.shift();
    const x = i % n, y = (i - x) / n;
    const b = m[i];
    const tryGo = (bit, back, j) => { if ((b & bit) && (m[j] & back) && !seen.has(j)) { seen.add(j); q.push(j); } };
    if (y > 0) tryGo(N, S, i - n);
    if (x < n - 1) tryGo(E, W, i + 1);
    if (y < n - 1) tryGo(S, N, i + n);
    if (x > 0) tryGo(W, E, i - 1);
  }
  return seen;
}

function mkPipes(b, api) {
  const cv = el('canvas', 'labcv');
  cv.width = 232; cv.height = 232;
  cv.style.width = 'min(232px, 62vw)';
  b.append(cv);
  const c = cv.getContext('2d');
  let board, round = 0, locked = false;
  const paint = () => {
    const S = 58, n = 4;
    c.clearRect(0, 0, 232, 232);
    for (let i = 0; i < 16; i++) {
      const x = i % n, y = (i - x) / n;
      const m = board.m[i], cx = x * S + S / 2, cy = y * S + S / 2;
      c.strokeStyle = board.live.has(i) ? '#8ad9e8' : 'rgba(138,217,232,.32)';
      c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath();
      if (m & 1) { c.moveTo(cx, cy); c.lineTo(cx, cy - S / 2 + 4); }
      if (m & 2) { c.moveTo(cx, cy); c.lineTo(cx + S / 2 - 4, cy); }
      if (m & 4) { c.moveTo(cx, cy); c.lineTo(cx, cy + S / 2 - 4); }
      if (m & 8) { c.moveTo(cx, cy); c.lineTo(cx - S / 2 + 4, cy); }
      c.stroke();
      if (i === 0) { c.fillStyle = '#7fe0b0'; c.beginPath(); c.arc(cx, cy, 7, 0, Math.PI * 2); c.fill(); }
      if (i === 15) { c.fillStyle = '#ffe6a8'; c.beginPath(); c.arc(cx, cy, 9, 0, Math.PI * 2); c.fill(); }
    }
  };
  const load = () => {
    round += 1;
    locked = false;
    if (round > 3) return api.done(3);
    const g = genPipes(4, 6 + round * 3, (Math.random() * 1e9) | 0);
    board = { m: g.m, live: pipeReach(g.m) };
    paint();
    api.say(`Round ${round} of 3 — tap a pipe to turn it. Water starts at the green dot`);
  };
  cv.onclick = (e) => {
    if (locked) return;
    const r = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * 4);
    const y = Math.floor(((e.clientY - r.top) / r.height) * 4);
    if (x < 0 || y < 0 || x > 3 || y > 3) return;
    const i = y * 4 + x;
    board.m[i] = PIPE_MASK(board.m[i], 1);
    board.live = pipeReach(board.m);
    api.sfx?.blip?.(430, 0.05, 'sine', 0.1);
    paint();
    if (board.live.has(15)) { locked = true; api.sfx?.chime?.(); api.say('Water flows!'); setTimeout(() => { if (api.alive()) load(); }, 750); }
  };
  load();
}

// 7 ------------------------------------------------------------- balance
const BAL_ROUNDS = [{ pile: [1, 2, 3], fixed: 0 }, { pile: [1, 2, 3, 4], fixed: 0 }, { pile: [1, 2, 3], fixed: 5 }];

function mkBalance(b, api) {
  let round = 0, side = 'L', left = [], right = [], fixed = 0, pile = [], locked = false;
  const beam = el('div', '');
  beam.style.cssText = 'width:210px;height:6px;border-radius:3px;background:#b79ce8;transition:transform .35s';
  const pans = el('div', 'labrow');
  const stones = el('div', 'labrow');
  b.append(beam, pans, stones);
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const chip = (label, tap, dim) => {
    const n = el('button', 'tile', label);
    n.style.cssText = `width:36px;height:36px;font-size:17px;${dim ? 'opacity:.55' : ''}`;
    n.onclick = (e) => { e.stopPropagation(); tap(); };
    return n;
  };
  const draw = () => {
    pans.innerHTML = '';
    for (const k of ['L', 'R']) {
      const arr = k === 'L' ? left : right;
      const box = el('div', 'labbtn' + (side === k ? ' sel' : ''));
      box.style.cssText = 'min-width:122px;min-height:78px;display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;padding:8px';
      const head = el('div', '', k === 'L' ? 'LEFT' : 'RIGHT');
      head.style.cssText = 'font-size:10px;letter-spacing:.16em;opacity:.6';
      const tot = el('div', '', String(sum(arr) + (k === 'L' ? fixed : 0)));
      tot.style.cssText = 'font-size:22px';
      const row = el('div', 'labrow');
      row.style.gap = '4px';
      if (k === 'L' && fixed) row.append(chip('?', () => {}, true));
      arr.forEach((w, i) => row.append(chip(String(w), () => {
        const [gone] = arr.splice(i, 1);
        pile.push(gone);
        api.sfx?.blip?.(360, 0.05, 'sine', 0.1);
        draw();
        check();          // levelling it by taking a stone back counts
      })));
      box.append(head, tot, row);
      box.onclick = () => { side = k; draw(); };
      pans.append(box);
    }
    beam.style.transform = `rotate(${Math.max(-9, Math.min(9, (sum(left) + fixed - sum(right)) * 3))}deg)`;
    stones.innerHTML = '';
    pile.forEach((w, i) => stones.append(chip(String(w), () => {
      const [gone] = pile.splice(i, 1);
      (side === 'L' ? left : right).push(gone);
      api.sfx?.blip?.(560, 0.06, 'sine', 0.12);
      draw();
      check();
    })));
  };
  const check = () => {
    const L = sum(left) + fixed, R = sum(right);
    if (!locked && L > 0 && L === R) {
      locked = true;
      api.sfx?.chime?.();
      round += 1;
      if (round >= BAL_ROUNDS.length) return api.done(3);
      api.say('Balanced!');
      setTimeout(() => { if (api.alive()) start(); }, 760);
    }
  };
  const start = () => {
    const R = BAL_ROUNDS[round];
    locked = false;
    left = []; right = []; side = 'L'; fixed = R.fixed || 0; pile = R.pile.slice();
    draw();
    api.say(fixed ? `The stone on the left weighs ${fixed} — make the right match it` : 'Tap a pan to pick it, tap a stone to drop it in');
  };
  start();
}

// 8 ------------------------------------------------------------- hidden objects
const HIDE_ITEMS = [
  { n: 'star', d: (c, x, y) => { c.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 4 : 9; const a = -Math.PI / 2 + (i * Math.PI) / 5; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } c.closePath(); c.fill(); } },
  { n: 'key', d: (c, x, y) => { c.beginPath(); c.arc(x - 4, y, 4, 0, Math.PI * 2); c.fill(); c.fillRect(x, y - 1.5, 9, 3); c.fillRect(x + 6, y, 2.5, 5); } },
  { n: 'feather', d: (c, x, y) => { c.beginPath(); c.ellipse(x, y, 3, 8, 0.6, 0, Math.PI * 2); c.fill(); } },
  { n: 'mushroom', d: (c, x, y) => { c.beginPath(); c.arc(x, y, 6, Math.PI, 0); c.fill(); c.fillRect(x - 1.6, y, 3.2, 6); } },
  { n: 'bell', d: (c, x, y) => { c.beginPath(); c.moveTo(x - 6, y + 5); c.quadraticCurveTo(x, y - 9, x + 6, y + 5); c.closePath(); c.fill(); } },
];

function drawCamp(c, spots) {
  const W = 460, H = 240;
  const sky = c.createLinearGradient(0, 0, 0, H * 0.55);
  sky.addColorStop(0, '#2b3f63'); sky.addColorStop(1, '#4d6b6a');
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#3f5a3a'; c.fillRect(0, H * 0.55, W, H);
  c.fillStyle = '#35502f'; c.fillRect(0, H * 0.72, W, H);
  c.fillStyle = '#7a6a4a';
  for (let i = 0; i < 26; i++) { const x = (i * 97) % W, y = H * 0.58 + ((i * 41) % 90); c.fillRect(x, y, 14, 2); }
  // tent
  c.fillStyle = '#c9704f'; c.beginPath(); c.moveTo(70, 170); c.lineTo(130, 96); c.lineTo(190, 170); c.closePath(); c.fill();
  c.fillStyle = '#8f4a33'; c.beginPath(); c.moveTo(130, 96); c.lineTo(190, 170); c.lineTo(150, 170); c.closePath(); c.fill();
  // trees
  for (const [tx, ts] of [[300, 1], [370, 0.8], [420, 1.15]]) {
    c.fillStyle = '#4a3524'; c.fillRect(tx - 4 * ts, 120, 8 * ts, 60);
    c.fillStyle = '#2f5b34'; c.beginPath(); c.arc(tx, 112, 32 * ts, 0, Math.PI * 2); c.arc(tx - 22 * ts, 130, 22 * ts, 0, Math.PI * 2); c.arc(tx + 22 * ts, 130, 22 * ts, 0, Math.PI * 2); c.fill();
  }
  // rocks
  c.fillStyle = '#6b6f7a';
  for (const [rx, ry, rs] of [[40, 196, 16], [230, 205, 12], [400, 200, 18]]) { c.beginPath(); c.ellipse(rx, ry, rs, rs * 0.7, 0, 0, Math.PI * 2); c.fill(); }
  // fire
  c.fillStyle = '#e8a34a'; c.beginPath(); c.moveTo(210, 196); c.lineTo(222, 172); c.lineTo(234, 196); c.closePath(); c.fill();
  // the five, drawn in low-contrast colours so they have to be looked for
  c.fillStyle = 'rgba(220,225,190,.5)';
  spots.forEach((s, i) => HIDE_ITEMS[i].d(c, s[0], s[1]));
}

function mkHidden(b, api) {
  const cv = el('canvas', 'labcv');
  cv.width = 460; cv.height = 240;
  cv.style.width = 'min(460px, 94vw)';
  b.append(cv);
  const c = cv.getContext('2d');
  const spots = [[104, 140], [312, 128], [58, 200], [236, 206], [404, 198]];
  let found = 0;
  const drawIt = () => {
    drawCamp(c, spots);
    spots.forEach((s) => {
      if (!s[2]) return;
      c.strokeStyle = '#8ce6a0'; c.lineWidth = 3;
      c.beginPath(); c.arc(s[0], s[1], 18, 0, Math.PI * 2); c.stroke();
    });
    c.fillStyle = '#fdf6ec';
    c.font = '800 15px ui-rounded, Nunito, system-ui, sans-serif';
    c.fillText(`FOUND ${found} / 5`, 14, 26);
  };
  drawIt();
  cv.onclick = (e) => {
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * cv.width;
    const y = ((e.clientY - r.top) / r.height) * cv.height;
    for (let i = 0; i < spots.length; i++) {
      if (spots[i][2]) continue;
      if (Math.hypot(x - spots[i][0], y - spots[i][1]) < 22) {
        spots[i][2] = true; found += 1;
        api.sfx?.blip?.(700 + found * 40, 0.1, 'sine', 0.16);
        drawIt();
        if (found === 5) { api.say('All five!'); setTimeout(() => { if (api.alive()) api.done(3); }, 500); }
        return;
      }
    }
    api.sfx?.blip?.(180, 0.12, 'square', 0.14);
  };
  api.say('Find the star, key, feather, mushroom and bell');
}

// 9 ------------------------------------------------------------- maze
function genMaze(seed) {
  const n = 7;
  const wall = Array.from({ length: n }, () => new Array(n).fill(true));
  const rnd = mulberry(seed);
  const stack = [[1, 1]];
  wall[1][1] = false;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const dirs = shuffle2([[2, 0], [-2, 0], [0, 2], [0, -2]], rnd)
      .filter(([dx, dy]) => x + dx > 0 && y + dy > 0 && x + dx < n - 1 && y + dy < n - 1 && wall[y + dy][x + dx]);
    if (!dirs.length) { stack.pop(); continue; }
    const [dx, dy] = dirs[0];
    wall[y + dy / 2][x + dx / 2] = false;
    wall[y + dy][x + dx] = false;
    stack.push([x + dx, y + dy]);
  }
  const path = bfs(wall, [1, 1], [n - 2, n - 2]);
  if (!path.length) return null;
  const gates = [path[Math.floor(path.length * 0.4)], path[Math.floor(path.length * 0.75)]];
  const keys = [];
  for (let i = 0; i < gates.length; i++) {
    // a key that can be reached without crossing this gate or the next one
    const blocked = gates.slice(i);
    const reach = bfsSet(wall, [1, 1], blocked);
    const free = [...reach].filter((k) => {
      const [x, y] = k.split(',').map(Number);
      if (gates.some((g) => g[0] === x && g[1] === y) || (x === 1 && y === 1)) return false;
      return !keys.some((q) => q[0] === x && q[1] === y);   // one key per tile
    });
    if (!free.length) return null;
    const pick = free[Math.floor(rnd() * free.length)].split(',').map(Number);
    keys.push(pick);
  }
  return { n, wall, start: [1, 1], exit: [n - 2, n - 2], gates, keys };
}

function bfs(wall, from, to) {
  const n = wall.length, key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(...from), null]]);
  const q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) {
      const out = []; let k = key(x, y);
      while (k) { out.unshift(k.split(',').map(Number)); k = prev.get(k); }
      return out;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || wall[ny][nx] || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(x, y));
      q.push([nx, ny]);
    }
  }
  return [];
}

function bfsSet(wall, from, blockers) {
  const n = wall.length, seen = new Set([`${from[0]},${from[1]}`]), q = [from];
  const block = new Set(blockers.map(([x, y]) => `${x},${y}`));
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = `${nx},${ny}`;
      if (nx < 0 || ny < 0 || nx >= n || ny >= n || wall[ny][nx] || seen.has(k) || block.has(k)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  return seen;
}

function shuffle2(a, rnd) { const c = a.slice(); for (let i = c.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [c[i], c[j]] = [c[j], c[i]]; } return c; }

function mkMaze(b, api) {
  const cv = el('canvas', 'labcv');
  cv.width = 210; cv.height = 210;
  cv.style.cssText = 'height:min(210px,40vh);width:auto;max-width:56vw';
  const row = el('div', 'labrow');
  const status = el('div', '');
  status.style.cssText = 'font-size:13px;font-weight:800;color:#b79ce8;letter-spacing:.08em';
  b.append(cv, status, row);
  const c = cv.getContext('2d');
  let M, pos, held, level = 0, won = false;
  const load = () => {
    let seed = (Math.random() * 1e9) | 0, m = null;
    for (let i = 0; i < 200 && !m; i++) m = genMaze(seed + i);
    if (!m) return api.done(1);
    M = m; pos = M.start.slice(); held = new Set(); won = false;
    draw();
    api.say(`Level ${level + 1} of 2 — find a key, then walk through the gate`);
  };
  const draw = () => {
    const S = 30, n = M.n;
    c.fillStyle = '#16233a'; c.fillRect(0, 0, 210, 210);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      if (M.wall[y][x]) { c.fillStyle = '#3b3560'; c.fillRect(x * S, y * S, S, S); continue; }
      c.fillStyle = 'rgba(253,246,236,.05)'; c.fillRect(x * S + 1, y * S + 1, S - 2, S - 2);
    }
    c.fillStyle = '#8ce6a0';
    c.fillRect(M.exit[0] * S + 6, M.exit[1] * S + 6, S - 12, S - 12);
    M.keys.forEach((k, i) => {
      if (held.has(i)) return;
      c.fillStyle = '#ffd9a0';
      c.beginPath(); c.arc(k[0] * S + S / 2, k[1] * S + S / 2, 5, 0, Math.PI * 2); c.fill();
    });
    M.gates.forEach((g, i) => {
      c.fillStyle = held.has(i) ? 'rgba(140,230,160,.25)' : '#e2534f';
      c.fillRect(g[0] * S + 4, g[1] * S + 4, S - 8, S - 8);
    });
    c.fillStyle = '#fdf6ec';
    c.beginPath(); c.arc(pos[0] * S + S / 2, pos[1] * S + S / 2, 7, 0, Math.PI * 2); c.fill();
    status.textContent = `KEYS ${held.size} / ${M.keys.length}`;
  };
  const move = (dx, dy) => {
    if (won) return;
    const nx = pos[0] + dx, ny = pos[1] + dy;
    if (ny < 0 || nx < 0 || ny >= M.n || nx >= M.n || M.wall[ny][nx]) { api.sfx?.blip?.(170, 0.1, 'square', 0.14); return; }
    const gate = M.gates.findIndex((g) => g[0] === nx && g[1] === ny);
    if (gate >= 0 && !held.has(gate)) { api.sfx?.blip?.(150, 0.2, 'square', 0.18); api.say('Locked — find its key first'); return; }
    pos = [nx, ny];
    const key = M.keys.findIndex((k, i) => k[0] === nx && k[1] === ny && !held.has(i));
    if (key >= 0) { held.add(key); api.sfx?.chime?.(); api.say('A key!'); }
    api.sfx?.blip?.(700, 0.04, 'sine', 0.08);
    draw();
    if (pos[0] === M.exit[0] && pos[1] === M.exit[1]) {
      won = true;
      level += 1;
      if (level >= 2) return api.done(3);
      api.say('You found the way out!'); setTimeout(() => { if (api.alive()) load(); }, 700);
    }
  };
  [['↑', 0, -1], ['←', -1, 0], ['→', 1, 0], ['↓', 0, 1]].forEach(([t, dx, dy]) => {
    const b2 = btn(t);
    b2.onclick = () => move(dx, dy);
    row.append(b2);
  });
  load();
}

// 10 ------------------------------------------------------------ word tiles
const WORDS = [
  ['CAT', '🐱'], ['DOG', '🐶'], ['SUN', '☀️'], ['HAT', '🎩'], ['FISH', '🐟'],
  ['STAR', '⭐'], ['MOON', '🌙'], ['TREE', '🌳'], ['BOAT', '⛵'], ['CAKE', '🍰'],
];

function mkWords(b, api) {
  const set = shuffle(WORDS).slice(0, 5);
  let i = 0, misses = 0, picked = [], locked = false;
  const pic = el('div', '');
  pic.style.cssText = 'font-size:44px;line-height:1';
  const slots = el('div', 'labtiles');
  const tiles = el('div', 'labtiles');
  b.append(pic, slots, tiles);
  const step = () => {
    locked = false;
    if (i >= set.length) return api.done(misses === 0 ? 3 : misses === 1 ? 2 : 1);
    const [word, emoji] = set[i];
    picked = [];
    pic.textContent = emoji;
    slots.innerHTML = ''; tiles.innerHTML = '';
    for (let k = 0; k < word.length; k++) slots.append(el('div', 'slot', ''));
    const place = (ch, from) => {
      if (locked || picked.length >= word.length) return;
      picked.push(ch); from.remove();
      const s = slots.children[picked.length - 1];
      s.textContent = ch;
      [...slots.children].forEach((n, k) => { n.onclick = k === picked.length - 1 ? takeBack : null; });
      api.sfx?.blip?.(600 + picked.length * 60, 0.05, 'sine', 0.1);
      if (picked.length === word.length) {
          if (picked.join('') === word) { locked = true; api.sfx?.chime?.(); api.say('Yes!'); i += 1; setTimeout(() => { if (api.alive()) step(); }, 620); }
          else {
            misses += 1; api.sfx?.blip?.(150, 0.24, 'square', 0.2);
            api.say(`Not quite — it starts with ${word[0]}`);
            setTimeout(() => { if (api.alive()) step(); }, 900);
          }
        }
    };
    const takeBack = () => {
      const k = picked.length - 1;
      if (locked || k < 0) return;
      const ch = picked.pop();
      slots.children[k].textContent = '';
      slots.children[k].onclick = null;
      if (k > 0) slots.children[k - 1].onclick = takeBack;
      const t = el('button', 'tile', ch);
      t.onclick = () => place(ch, t);
      tiles.append(t);
      api.sfx?.blip?.(420, 0.05, 'sine', 0.1);
    };
    shuffle(word.split('')).forEach((ch) => {
      const t = el('button', 'tile', ch);
      t.onclick = () => place(ch, t);
      tiles.append(t);
    });
    api.say(`Word ${i + 1} of ${set.length}`);
  };
  step();
}

// 11 ------------------------------------------------------------ mosaic
const MOSAICS = [
  { q: 'Make a star', pal: ['#ffd166', '#2b3f63'], rows: ['..A..', '..A..', 'AAAAA', '.AAA.', '.A.A.'] },
  { q: 'Make a house', pal: ['#e2534f', '#4fa860', '#2b3f63'], rows: ['..A..', '.AAA.', 'AAAAA', '.BBB.', '.BCB.'] },
];

function mkMosaic(b, api) {
  let round = 0, sel = 0;
  const title = el('div', '');
  title.style.cssText = 'font-size:13px;letter-spacing:.12em;font-weight:800;color:#b79ce8;text-transform:uppercase';
  const wrap = el('div', 'labrow');
  const grid = el('div', 'labgrid');
  const ref = el('div', 'labgrid');
  const pal = el('div', 'labrow');
  b.append(title, wrap, pal);
  wrap.append(grid, ref);

  const load = () => {
    round += 1;
    if (round > MOSAICS.length) return api.done(3);
    const M = MOSAICS[round - 1];
    sel = 0;
    title.textContent = `${M.q} (${round}/${MOSAICS.length})`;
    const mk = (rows, cell, target) => {
      const g = el('div', 'labgrid');
      g.style.gridTemplateColumns = 'repeat(5, ' + cell + 'px)';
      rows.forEach((row) => [...row].forEach((ch) => {
        const d = el('div', '');
        d.style.cssText = `width:${cell}px;height:${cell}px;border-radius:6px;background:${ch === '.' ? 'rgba(253,246,236,.07)' : M.pal['ABC'.indexOf(ch)]}`;
        if (!target) { d.dataset.ch = ch; d.style.cursor = 'pointer'; d.onclick = () => {
          d.dataset.ch = sel < 0 ? '.' : 'ABC'[sel];
          d.style.background = sel < 0 ? 'rgba(253,246,236,.07)' : M.pal[sel];
          api.sfx?.blip?.(520 + Math.max(sel, 0) * 80, 0.05, 'sine', 0.1);
          done();
        }; }
        g.append(d);
      }));
      return g;
    };
    grid.innerHTML = ''; ref.innerHTML = ''; pal.innerHTML = '';
    const cell = innerHeight < 420 ? 34 : 42;
    grid.append(mk(M.rows.map((r) => r.replace(/[ABC]/g, '.')), cell, false));
    ref.append(mk(M.rows, cell, true));   // same size as the board, or she cannot read the target
    const used = 'ABC'.split('').filter((l) => M.rows.join('').includes(l));
    M.pal.forEach((c, i) => {
      if (!used.includes('ABC'[i])) return;
      const t = el('button', 'labbtn' + (i === sel ? ' sel' : ''));
      t.style.cssText = `width:44px;height:36px;min-width:44px;padding:0;background:${c}`;
      t.onclick = () => { sel = i; [...pal.children].forEach((n, j) => n.classList.toggle('sel', j === i)); };
      pal.append(t);
    });
    const er = el('button', 'labbtn', 'ERASE');
    er.style.cssText = 'height:36px;padding:0 12px;font-size:12px';
    er.onclick = () => { sel = -1; [...pal.children].forEach((n) => n.classList.remove('sel')); er.classList.add('sel'); };
    pal.append(er);
    api.say('Pick a colour, then tap squares. Match the little picture');
  };
  const done = () => {
    const M = MOSAICS[round - 1];
    const ok = [...grid.firstChild.children].every((n) => {
      const [x, y] = [Array.from(n.parentNode.children).indexOf(n) % 5, Math.floor(Array.from(n.parentNode.children).indexOf(n) / 5)];
      return n.dataset.ch === M.rows[y][x];
    });
    if (!ok) return;
    api.sfx?.chime?.();
    load();
  };
  load();
}


function injectCss() {
  if (document.getElementById('labstyle')) return;
  const s = document.createElement('style');
  s.id = 'labstyle';
  s.textContent = CSS;
  document.head.append(s);
}

function paintSign(st, n) {
  const { cv, tex } = st.sign;
  const c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(30,20,54,.82)';
  roundRect(c, 4, 4, cv.width - 8, cv.height - 8, 16);
  c.fill();
  c.strokeStyle = 'rgba(183,156,232,.55)';
  c.lineWidth = 3;
  roundRect(c, 4, 4, cv.width - 8, cv.height - 8, 16);
  c.stroke();
  c.fillStyle = '#fdf6ec';
  c.font = '800 21px ui-rounded, Nunito, system-ui, sans-serif';
  c.textAlign = 'center';
  wrap(c, st.name.toUpperCase(), cv.width / 2, 44, cv.width - 32, 24);
  c.fillStyle = '#ffd9a0';
  c.font = '700 30px ui-rounded, Nunito, system-ui, sans-serif';
  c.fillText(stars(n), cv.width / 2, 86);
  tex.needsUpdate = true;
}

function paintBoard(board, list, prog) {
  const { cv, tex } = board;
  const c = cv.getContext('2d');
  const solved = list.filter((s) => (prog[s.id] | 0) > 0).length;
  const total = list.reduce((a, s) => a + (prog[s.id] | 0), 0);
  c.clearRect(0, 0, cv.width, cv.height);
  c.fillStyle = 'rgba(30,20,54,.8)';
  roundRect(c, 6, 6, cv.width - 12, cv.height - 12, 22);
  c.fill();
  c.strokeStyle = 'rgba(183,156,232,.5)';
  c.lineWidth = 4;
  roundRect(c, 6, 6, cv.width - 12, cv.height - 12, 22);
  c.stroke();
  c.textAlign = 'center';
  c.fillStyle = '#b79ce8';
  c.font = '800 30px ui-rounded, Nunito, system-ui, sans-serif';
  c.fillText('PUZZLE LAB', cv.width / 2, 58);
  c.fillStyle = '#fdf6ec';
  c.font = '900 62px ui-rounded, Nunito, system-ui, sans-serif';
  c.fillText(`${solved} / ${list.length}`, cv.width / 2, 128);
  c.fillStyle = '#ffd9a0';
  c.font = '700 26px ui-rounded, Nunito, system-ui, sans-serif';
  c.fillText(`★ ${total} of ${list.length * 3}`, cv.width / 2, 172);
  tex.needsUpdate = true;
}

function roundRect(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function wrap(c, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (c.measureText(t).width > maxW && line) { c.fillText(line, x, y); line = w; y += lh; }
    else line = t;
  }
  c.fillText(line, x, y);
}

// ---------------------------------------------------------------- pure bits the tests use
function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// the inverse question the maths generator never asks: 4 + _ = 9
function missingProblem(round) {
  const ri = (n) => Math.floor(Math.random() * n);
  let q, ans;
  if (round === 1) { const a = 1 + ri(5), b = 1 + ri(4); ans = b; q = `${a} + _ = ${a + b}`; }
  else if (round === 2) { const a = 6 + ri(6), b = 4 + ri(8); ans = a; q = `_ + ${b} = ${a + b}`; }
  else if (round === 3) { const c = 10 + ri(10), b = 1 + ri(6); ans = b; q = `${c} − _ = ${c - b}`; }
  else if (round === 4) { const b = 1 + ri(9), d = 1 + ri(9); ans = b + d; q = `_ − ${d} = ${b}`; }
  else { const a = 10 + ri(40), b = 5 + ri(20); ans = b; q = `${a} + _ = ${a + b}`; }
  const choices = [...new Set([ans, ans + 1, ans - 1 > 0 ? ans - 1 : ans + 2, ans + 2])].slice(0, 3);
  return { q, ans, choices: shuffle(choices) };
}

// one runnable check: `__lab.test()` in the console, or `node --input-type=module` with a stub THREE
export function selftest() {
  const out = {};
  let pipes = 0;
  for (let s = 1; s <= 80; s++) {
    const g = genPipes(4, 6, s * 7919);
    if (g.m.length !== 16) throw new Error('pipe board is not 4x4');
    if (!g.m.some((m) => m)) throw new Error('empty pipe board');
    pipes += 1;
  }
  out.pipes = pipes;

  let mazes = 0;
  for (let s = 1; s <= 80; s++) {
    const m = genMaze(s * 104729);
    if (!m) continue;
    if (m.keys.length !== m.gates.length) throw new Error('keys and gates do not pair up');
    const k0 = m.keys[0].join(','), k1 = m.keys[1].join(',');
    if (!bfsSet(m.wall, m.start, m.gates).has(k0)) throw new Error('key 0 is behind a gate');
    if (!bfsSet(m.wall, m.start, [m.gates[1]]).has(k1)) throw new Error('key 1 is behind gate 1');
    if (!bfs(m.wall, m.start, m.exit).length) throw new Error('exit unreachable');
    mazes += 1;
  }
  out.mazes = mazes;

  for (const L of QUEUE_LEVELS) {
    const dist = Math.abs(L.bone[0] - L.start[0]) + Math.abs(L.bone[1] - L.start[1]);
    if (dist > L.max) throw new Error('path-queue level cannot fit in its tray');
  }
  out.queue = QUEUE_LEVELS.length;

  for (const w of WORDS) if (w[0].length < 3 || w[0].length > 5) throw new Error(`word ${w[0]} is the wrong size`);
  out.words = WORDS.length;

  for (const M of MOSAICS) {
    if (M.rows.length !== 5 || M.rows.some((r) => r.length !== 5)) throw new Error('mosaic is not 5x5');
    const body = M.rows.join('');
    'ABC'.split('').forEach((l) => {
      if (body.includes(l) && !M.pal['ABC'.indexOf(l)]) throw new Error(`mosaic uses colour ${l} with nothing to paint it`);
    });
  }
  out.mosaics = MOSAICS.length;

  for (let r = 1; r <= 5; r++) {
    for (let i = 0; i < 20; i++) {
      const p = missingProblem(r);
      if (!p.choices.includes(p.ans)) throw new Error('missing-number answer is not a choice');
      if (p.choices.length !== 3) throw new Error('missing-number needs three choices');
    }
  }
  out.missing = 5;

  // every stone can sit on the left pan, the right pan, or stay in the pile
  BAL_ROUNDS.forEach((R, ri) => {
    const n = R.pile.length;
    let ok = false;
    for (let code = 0; code < 3 ** n && !ok; code++) {
      let l = R.fixed, r = 0, c = code;
      for (let i = 0; i < n; i++) { const at = c % 3; c = (c - at) / 3; if (at === 1) l += R.pile[i]; if (at === 2) r += R.pile[i]; }
      if (l > 0 && l === r) ok = true;
    }
    if (!ok) throw new Error(`balance round ${ri + 1} cannot be levelled`);
  });
  out.balance = BAL_ROUNDS.length;
  return out;
}
