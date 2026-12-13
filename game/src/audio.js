// audio.js — tiny WebAudio blips, no files. The context is created on the first
// player interaction (browser rule); until then every call is a silent no-op.

let context = null;
let muted = false;

export function unlockAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (AudioCtor) context = new AudioCtor();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freqFrom, freqTo, seconds, type = 'sine', volume = 0.16, delay = 0) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain).connect(context.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

export const sfx = {
  castWhoosh() { tone(320, 90, 0.32, 'triangle', 0.08); },
  splash() { tone(520, 140, 0.22, 'sine', 0.14); tone(880, 300, 0.16, 'sine', 0.07, 0.03); },
  bite() { tone(1180, 1180, 0.09, 'square', 0.07); tone(1560, 1560, 0.12, 'square', 0.07, 0.1); },
  hook() { tone(240, 720, 0.16, 'triangle', 0.15); },
  reelTick() { tone(1500, 1500, 0.03, 'square', 0.025); },
  snap() { tone(900, 120, 0.3, 'sawtooth', 0.13); },
  escape() { tone(600, 220, 0.35, 'triangle', 0.12); },
  catchJingle(rare) {
    const notes = rare ? [659, 784, 988, 1319, 1568] : [523, 659, 784, 1047];
    notes.forEach((note, i) => tone(note, note, 0.22, 'triangle', 0.14, i * 0.09));
  },
  coin() { tone(1320, 1760, 0.14, 'square', 0.06); },
  buy() { tone(784, 784, 0.1, 'triangle', 0.13); tone(1175, 1175, 0.18, 'triangle', 0.13, 0.09); },
  denied() { tone(220, 180, 0.16, 'square', 0.08); },
};
