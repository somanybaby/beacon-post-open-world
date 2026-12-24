// sound-synth.js — all sound is synthesised live with WebAudio.
// Design intent: no audio files, nothing to load. A short chime when a
// beacon lights, a blip for a cache, a soft hum that follows the cart.
// Sounds start only after the first key press, as browsers require.

let audioCtx = null;
let humOsc = null;
let humGain = null;

export function ensureAudio() {
  if (audioCtx) { if (audioCtx.state === 'suspended') audioCtx.resume(); return; }
  try {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {
    audioCtx = null;
  }
}

function tone(freq, at, dur, type, vol) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + at;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol || 0.12, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain); gain.connect(audioCtx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

export function playBlip() { tone(880, 0, 0.12, 'square', 0.06); tone(1320, 0.07, 0.14, 'square', 0.05); }
export function playChime() { tone(523, 0, 0.5, 'sine', 0.14); tone(659, 0.1, 0.5, 'sine', 0.14); tone(784, 0.2, 0.7, 'sine', 0.14); tone(1046, 0.3, 0.9, 'sine', 0.12); }
export function playStep() { tone(140, 0, 0.05, 'triangle', 0.02); }

export function setCartHum(on, speedRatio) {
  if (!audioCtx) return;
  if (on && !humOsc) {
    humOsc = audioCtx.createOscillator();
    humGain = audioCtx.createGain();
    humOsc.type = 'sawtooth';
    humGain.gain.value = 0.0;
    humOsc.connect(humGain); humGain.connect(audioCtx.destination);
    humOsc.start();
  }
  if (humOsc && humGain) {
    humOsc.frequency.value = 55 + 65 * (speedRatio || 0);
    humGain.gain.value = on ? 0.018 + 0.02 * (speedRatio || 0) : 0;
    if (!on) { const o = humOsc, g = humGain; humOsc = null; humGain = null; setTimeout(() => { try { o.stop(); } catch (e) {} }, 120); }
  }
}
