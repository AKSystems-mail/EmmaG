// The breeze bed is gone; this proves the synth still starts and nothing reaches for it.
// node audio.check.mjs
const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const ctx = () => {
  const node = () => ({
    connect() { return node(); }, start() {}, stop() {},
    gain: param(), frequency: param(), Q: param(), detune: param(), delayTime: param(),
    type: '', buffer: null,
  });
  return {
    currentTime: 0, sampleRate: 48000, destination: {},
    createGain: node, createBiquadFilter: node, createDelay: node, createOscillator: node,
    createBuffer: (c, l) => ({ getChannelData: () => new Float32Array(l) }),
    createBufferSource: node,
  };
};
globalThis.window = globalThis;
globalThis.AudioContext = class { constructor() { return ctx(); } };
const { Sound } = await import('./src/audio.js');
const s = new Sound();
s.start();
s.setTheme('shore');
s.setTheme('meadow');
s.blip(440);
s.step('grass');
s.setEcho(true);
if (s.air) throw new Error('the breeze node is still being built');
if ('breeze' in s) throw new Error('breeze() still exists');
clearInterval(s.timer);
console.log('OK audio starts, themes switch, no air bed');
