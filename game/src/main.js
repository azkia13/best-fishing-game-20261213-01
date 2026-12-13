// main.js — boots Tide & Timber, runs the frame loop, interprets presses against
// the fishing state machine, and plays by itself (autopilot) after 5 idle seconds
// so the lake is always alive. ?shot=cast|reel|catch|night&seed=N stages screenshots.

import { VIEW } from './config.js';
import { toggleMute } from './audio.js';
import { buyUpgrade, releaseCast, say, startCharge, tryHook, updateFishing } from './fishing.js';
import { drawHud } from './hud.js';
import { makeInput } from './input.js';
import { updateParticles } from './particles.js';
import { makeRng } from './random.js';
import { drawScene } from './render.js';
import { stageShot } from './shots.js';
import { advanceClock, makeState, updateSchool } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');

let state = makeState(makeRng(seed * 7919 + 13));
if (shot) stageShot(state, shot);
let autoHold = false;
let autoTimer = 0;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.left = `${(window.innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(window.innerHeight - VIEW.height * scale) / 2}px`;
  canvas.style.position = 'fixed';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function pressAction() {
  if (state.paused) return;
  if (state.mode === 'bite') tryHook(state);
  else if (state.mode === 'waiting' || state.mode === 'message') startCharge(state);
  // While reeling, holding is read directly each frame; while caught, presses wait.
}

function releaseAction() {
  if (state.mode === 'charging') releaseCast(state);
}

const input = makeInput(canvas, {
  onAnyInput() {
    state.idleSeconds = 0;
    state.autopilot = false;
    autoHold = false;
  },
  onPress: pressAction,
  onRelease: releaseAction,
  onBuy(trackId) { if (!state.paused) buyUpgrade(state, trackId); },
  onPause() {
    state.paused = !state.paused;
    status.textContent = state.paused ? 'Paused' : 'Fishing';
  },
  onRestart() {
    const keepShot = shot;
    state = makeState(makeRng((Math.random() * 1e9) | 0));
    if (keepShot) stageShot(state, keepShot);
    say(state, 'A fresh day on the lake. Hold & release to cast!');
  },
  onMute() { say(state, toggleMute() ? 'Sound off (M to unmute).' : 'Sound on.'); },
});

// Autopilot: after 5 seconds without input the angler fishes alone — charging to a
// deep cast, hooking on the bite, and feathering the reel to stay in the green.
function updateAutopilot(dt) {
  state.idleSeconds += dt;
  if (shot) return;
  state.autopilot = state.idleSeconds > 5;
  if (!state.autopilot) { autoHold = false; return; }
  autoTimer -= dt;
  if (state.mode === 'waiting' && state.readyToCast && autoTimer <= 0) {
    startCharge(state);
    autoTimer = 0.95; // charge to roughly a deep cast
  } else if (state.mode === 'charging' && autoTimer <= 0) {
    releaseCast(state);
    autoTimer = 0.4;
  } else if (state.mode === 'bite') {
    tryHook(state);
  } else if (state.mode === 'reeling') {
    autoHold = state.tension < 62;
  } else {
    autoHold = false;
  }
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.paused) {
    state.time += dt;
    advanceClock(state, dt);
    updateAutopilot(dt);
    const holding = input.holding || autoHold;
    if (!shot) updateFishing(state, dt, holding);
    const bobberInfo = state.mode === 'waiting' || state.mode === 'bite'
      ? { x: state.bobber.x, zone: state.bobber.zone } : null;
    updateSchool(state.school, dt, state.time, bobberInfo);
    updateParticles(state.particles, dt, state.time);
    status.textContent = `${state.catches} fish caught, ${state.coins} coins. ${state.message}`;
  }
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawScene(ctx, state);
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
