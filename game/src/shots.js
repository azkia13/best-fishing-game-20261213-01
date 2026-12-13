// shots.js — deterministic staging for screenshots: ?shot=cast|reel|catch|night
// arranges a real game state (coins banked, log partly filled, fish on the line)
// so each screenshot shows the game itself at its most complete.

import { SPECIES, WATER_Y } from './config.js';
import { spawnRipple, spawnSparkles, spawnSplash } from './particles.js';

function bankProgress(state) {
  state.coins = 342;
  state.catches = 7;
  state.bestWeight = 4.6;
  state.sessionSeconds = 204;
  state.gear = { bait: 1, rod: 1, line: 1 };
  const caught = { minnow: [3, 0.32], perch: [2, 0.94], bream: [2, 1.8], trout: [1, 2.1], carp: [1, 4.6] };
  for (const [id, [count, best]] of Object.entries(caught)) {
    state.log[id] = { count, best };
  }
}

function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}

export function stageShot(state, shot) {
  bankProgress(state);
  state.autopilot = false;
  state.idleSeconds = -9999; // never let the autopilot move a staged frame
  if (shot === 'cast') {
    state.phaseIndex = 0;
    state.phaseTime = 10;
    state.mode = 'bite';
    state.bobber = { x: 812, y: WATER_Y, zone: 'deep', vx: 0, vy: 0, dip: 1 };
    state.biteWindow = 999;
    const species = speciesById('pike');
    state.hooked = { species, weightKg: 3.4, coins: 84, x: 812, y: WATER_Y + 42, leap: 1, leapDir: 1 };
    spawnSplash(state.particles, state.rng, 812, WATER_Y, 30, 1);
    spawnRipple(state.particles, 812, WATER_Y);
    state.message = 'BITE! Click / tap / Space NOW to hook it!';
    state.messageUntil = 9999;
  } else if (shot === 'reel') {
    state.phaseIndex = 0;
    state.phaseTime = 26;
    state.mode = 'reeling';
    state.bobber = { x: 838, y: WATER_Y, zone: 'deep', vx: 0, vy: 0, dip: 0 };
    const species = speciesById('koi');
    state.hooked = { species, weightKg: 5.2, coins: 196, x: 596, y: WATER_Y - 38, leap: 2.2, leapDir: 1 };
    state.tension = 58;
    state.reelProgress = 57;
    spawnSplash(state.particles, state.rng, 596, WATER_Y, 38, 1.25);
    spawnRipple(state.particles, 596, WATER_Y);
    state.message = 'Hooked a Moon Koi! Hold to reel — keep the needle in the green!';
    state.messageUntil = 9999;
  } else if (shot === 'catch') {
    state.phaseIndex = 2;
    state.phaseTime = 12;
    state.mode = 'caught';
    state.caughtUntil = 3.95;
    state.coins = 538;
    state.catches = 8;
    state.log.koi = { count: 1, best: 5.2 };
    state.bestWeight = 5.2;
    const species = speciesById('koi');
    state.lastCatch = { species, weightKg: 5.2, coins: 196, isNew: true };
    state.bobber = { x: 700, y: WATER_Y, zone: 'mid', vx: 0, vy: 0, dip: 0 };
    spawnSparkles(state.particles, state.rng, 540, 190, 40);
    spawnSplash(state.particles, state.rng, 420, WATER_Y, 30, 1.1);
    state.message = 'Caught a Moon Koi — 5.20 kg, +196 coins!';
    state.messageUntil = 9999;
  } else if (shot === 'night') {
    state.phaseIndex = 1;
    state.phaseTime = 30;
    state.mode = 'waiting';
    state.biteTimer = 9999;
    state.bobber = { x: 872, y: WATER_Y, zone: 'deep', vx: 0, vy: 0, dip: 0 };
    spawnRipple(state.particles, 872, WATER_Y);
    state.message = 'Night falls — lantern eels and moon koi wake in the deep.';
    state.messageUntil = 9999;
  }
  return state;
}
