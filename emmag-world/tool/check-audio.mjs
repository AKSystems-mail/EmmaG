// ponytail: one self-check for the audio themes + lookahead clamp. No framework.
import { Sound } from '../src/audio.js';

const ramps = [];
const param = (v = 0) => ({ value: v, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() { ramps.push(1); } });
const node = () => ({ gain: param(), frequency: param(), Q: param(), delayTime: param(), type: '', connect(n) { return n; }, start() {}, stop() {} });
globalThis.window = {
  AudioContext: class {
    constructor() { this.currentTime = 0; this.sampleRate = 8000; this.destination = node(); }
    createGain() { return node(); }
    createBiquadFilter() { return node(); }
    createOscillator() { return node(); }
    createDelay() { return node(); }
    createBuffer(ch, len) { return { getChannelData: () => new Float32Array(len) }; }
    createBufferSource() { return node(); }
  },
};

const s = new Sound();
s.start();
const played = [];
s.playBeat = (b, at) => played.push({ b, at });

// 1. steady scheduling
s.schedule();
assert(played.length >= 1, 'scheduled nothing');
const beat0 = s.th.beat;

// 2. muted for a minute, then unmute: must not fire the missed beats at once
s.muted = true;
s.ctx.currentTime = 60;
s.schedule();
assert(played.length <= 2, `mute catch-up burst: ${played.length} beats`);
s.muted = false;
played.length = 0;
s.schedule();
assert(played.length <= 2, `unmute burst: ${played.length} beats`);
assert(played[0].at >= 60, 'scheduled in the past');

// 3. themes are different music, and switching lands on the tonic
const meadow = s.th;
s.setTheme('isle');
const isle = s.th;
assert(isle !== meadow, 'theme did not switch');
assert(isle.root !== meadow.root && isle.beat !== meadow.beat, 'island sounds the same');
assert(isle.chords[0][0] === 0 && isle.pent[0] === 0, 'island does not start on its tonic');
assert(s.beat === 0, 'beat not reset on theme change');
assert(ramps.length === 0, `something still ramps a noise bed on theme change (${ramps.length})`);   // the breeze is gone for good
assert(beat0 === meadow.beat, 'schedule used the wrong tempo');
s.setTheme('nope');
assert(s.theme === 'isle', 'unknown theme accepted');
s.setTheme('meadow');
assert(s.th === meadow, 'did not switch back');

clearInterval(s.timer);          // the beat scheduler is a timer: without this node never exits
console.log('audio checks passed');

function assert(ok, msg) { if (!ok) { console.error('FAIL:', msg); process.exit(1); } }
