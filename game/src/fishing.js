// fishing.js — the cast → bite → hook → reel → catch loop, species rolls weighted
// by depth zone, time of day and bait, and the shop's coin economy.

import { BOAT, CAST_MAX_X, CAST_MIN_X, GOAL, RARITY, SPECIES, UPGRADES, WATER_Y, gearEffects, zoneForCastX } from './config.js';
import { sfx } from './audio.js';
import { spawnBubbles, spawnRipple, spawnSparkles, spawnSplash } from './particles.js';
import { clamp, pickWeighted, range } from './random.js';
import { currentPhase } from './world.js';

export function say(state, text, seconds = 3.4) {
  state.message = text;
  state.messageUntil = state.time + seconds;
}

export function startCharge(state) {
  if (state.mode === 'reeling' || state.mode === 'casting' || state.mode === 'caught') return;
  state.mode = 'charging';
  state.readyToCast = false;
  state.power = 0;
  state.powerDir = 1;
  state.hooked = null;
}

export function releaseCast(state) {
  if (state.mode !== 'charging') return;
  const targetX = CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * state.power;
  const flight = 0.55 + state.power * 0.55;
  state.bobber = {
    x: BOAT.rodTipX, y: BOAT.rodTipY, zone: zoneForCastX(targetX).id,
    vx: (targetX - BOAT.rodTipX) / flight,
    vy: (WATER_Y - BOAT.rodTipY) / flight - 330 * flight * 0.5,
    dip: 0, flightLeft: flight,
  };
  state.mode = 'casting';
  sfx.castWhoosh();
  const zone = zoneForCastX(targetX);
  say(state, zone.id === 'deep' ? 'Deep cast! Whatever bites out there is worth coins.'
    : zone.id === 'mid' ? 'Mid-water cast — bream and trout country.'
      : 'Short cast into the shallows — quick bites, small fish.', 2.6);
}

function landBobber(state) {
  state.bobber.y = WATER_Y;
  state.mode = 'waiting';
  const fx = gearEffects(state.gear);
  state.biteTimer = range(state.rng, 1.6, 4.6) * fx.biteWaitScale;
  spawnSplash(state.particles, state.rng, state.bobber.x, WATER_Y, 22, 0.8);
  spawnBubbles(state.particles, state.rng, state.bobber.x, WATER_Y + 14, 6);
  sfx.splash();
}

export function rollSpecies(state) {
  const phase = currentPhase(state).id;
  const fx = gearEffects(state.gear);
  const pool = SPECIES.filter((s) => s.zone === state.bobber.zone);
  return pickWeighted(state.rng, pool, (s) => {
    let weight = RARITY[s.rarity].weight;
    if (s.rarity !== 'common') weight *= fx.rarityBoost;
    weight *= s.active.includes(phase) ? 2.1 : 0.32; // spots and times matter
    return weight;
  });
}

function beginBite(state) {
  const species = rollSpecies(state);
  const weightKg = range(state.rng, species.weight[0], species.weight[1]);
  const sizeFrac = (weightKg - species.weight[0]) / (species.weight[1] - species.weight[0] || 1);
  state.hooked = {
    species, weightKg,
    coins: Math.round(species.coins * (0.75 + sizeFrac * 0.9)),
    x: state.bobber.x, y: WATER_Y + 46, leap: 0, leapDir: 1,
  };
  state.mode = 'bite';
  state.biteWindow = 1.15;
  state.bobber.dip = 1;
  spawnRipple(state.particles, state.bobber.x, WATER_Y);
  spawnSplash(state.particles, state.rng, state.bobber.x, WATER_Y, 12, 0.55);
  sfx.bite();
  say(state, 'BITE! Click / tap / Space NOW to hook it!', 1.4);
}

export function tryHook(state) {
  if (state.mode !== 'bite') return false;
  state.mode = 'reeling';
  state.tension = 42;
  state.reelProgress = 4;
  state.snapTimer = 0;
  state.slackTimer = 0;
  state.fightPulse = 0;
  sfx.hook();
  spawnSplash(state.particles, state.rng, state.hooked.x, WATER_Y, 30, 1.1);
  say(state, `Hooked a ${state.hooked.species.name}! Hold to reel — keep the needle in the green!`, 3);
  return true;
}

function loseFish(state, snapped) {
  const name = state.hooked?.species.name ?? 'fish';
  spawnSplash(state.particles, state.rng, state.hooked?.x ?? state.bobber.x, WATER_Y, 26, 1);
  if (snapped) { sfx.snap(); say(state, `SNAP! The ${name} broke your line. A stronger line (key 3) holds big fish.`); }
  else { sfx.escape(); say(state, `The ${name} slipped the hook — too much slack. Keep some tension on!`); }
  state.hooked = null;
  state.mode = 'waiting';
  state.readyToCast = true;
  state.bobber = { x: 560, y: WATER_Y, zone: 'shallow', vx: 0, vy: 0, dip: 0 };
  state.biteTimer = range(state.rng, 2.4, 5) * gearEffects(state.gear).biteWaitScale;
}

export function landCatch(state) {
  const caught = state.hooked;
  const entry = state.log[caught.species.id];
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.best = Math.max(entry.best, caught.weightKg);
  state.catches += 1;
  state.coins += caught.coins;
  state.bestWeight = Math.max(state.bestWeight, caught.weightKg);
  state.lastCatch = { ...caught, isNew };
  state.hooked = null;
  state.mode = 'caught';
  state.caughtUntil = state.time + 4.2;
  spawnSparkles(state.particles, state.rng, 520, 210, 36);
  spawnSplash(state.particles, state.rng, 400, WATER_Y, 34, 1.2);
  sfx.catchJingle(caught.species.rarity === 'epic' || caught.species.rarity === 'legendary');
  sfx.coin();
  if (!state.won && (state.catches >= GOAL.catches || state.coins >= GOAL.coins)) {
    state.won = true;
    say(state, `★ DAY WON! ${state.catches} fish, ${state.coins} coins — keep fishing for the legend!`, 6);
  } else {
    say(state, `Caught a ${caught.species.name} — ${caught.weightKg.toFixed(2)} kg, +${caught.coins} coins!`, 4);
  }
}

// The fish fights back in character: steady pull, strong surges, or darting bursts.
// Returns how hard it is pulling this frame (added to tension while you reel).
function fightPull(state, dt) {
  const fish = state.hooked.species;
  state.fightPulse -= dt;
  if (fish.fight === 'strong') {
    if (state.fightPulse <= -2.2) state.fightPulse = 1.1; // surge, then rest
    return state.fightPulse > 0 ? 34 * fish.strength : 4;
  }
  if (fish.fight === 'dart') {
    if (state.fightPulse <= 0) state.fightPulse = range(state.rng, 0.35, 1.15);
    return (Math.sin(state.time * 9) > 0.25 ? 30 : 2) * fish.strength;
  }
  return (12 + Math.sin(state.time * 2.4) * 7) * fish.strength; // steady
}

export function updateReel(state, dt, holding) {
  const fx = gearEffects(state.gear);
  const pull = fightPull(state, dt);
  if (holding) {
    state.tension += (46 + pull) * dt;
    const inGreen = Math.abs(state.tension - 55) <= fx.greenHalfWidth;
    state.reelProgress += (inGreen ? 18.5 : 8.5) * fx.reelSpeed * dt;
    if (Math.random() < dt * 9) sfx.reelTick();
  } else {
    state.tension -= 58 * dt;
    state.reelProgress -= (2.2 + state.hooked.species.strength * 1.6) * dt;
  }
  state.tension = clamp(state.tension, 0, 112);
  state.reelProgress = clamp(state.reelProgress, 0, 100);

  // The hooked fish is dragged toward the boat and throws itself out of the water.
  const fish = state.hooked;
  const startX = state.bobber.x;
  fish.x = startX + (372 - startX) * (state.reelProgress / 100);
  fish.leap += dt * (2.2 + state.hooked.species.strength);
  fish.y = WATER_Y + 30 - Math.abs(Math.sin(fish.leap)) * 74;
  if (Math.abs(Math.sin(fish.leap)) < 0.12 && Math.random() < dt * 6) {
    spawnSplash(state.particles, state.rng, fish.x, WATER_Y, 16, 0.9);
    spawnBubbles(state.particles, state.rng, fish.x, WATER_Y + 20, 5);
  }

  if (state.tension >= fx.snapAt) {
    state.snapTimer += dt;
    if (state.snapTimer >= fx.snapGrace) return loseFish(state, true);
  } else state.snapTimer = Math.max(0, state.snapTimer - dt * 2);

  if (state.tension <= 7) {
    state.slackTimer += dt;
    if (state.slackTimer >= 1.15) return loseFish(state, false);
  } else state.slackTimer = Math.max(0, state.slackTimer - dt * 2);

  if (state.reelProgress >= 100) landCatch(state);
}

export function updateFishing(state, dt, holding) {
  if (state.mode === 'charging') {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
  } else if (state.mode === 'casting') {
    const b = state.bobber;
    b.vy += 660 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y >= WATER_Y && b.vy > 0) landBobber(state);
  } else if (state.mode === 'waiting') {
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 2);
    state.biteTimer -= dt;
    if (Math.random() < dt * 0.5) spawnRipple(state.particles, state.bobber.x, WATER_Y);
    if (state.biteTimer <= 0) beginBite(state);
  } else if (state.mode === 'bite') {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      say(state, 'Too slow — it spat the hook. Watch for the bobber dip and the !');
      sfx.escape();
      state.hooked = null;
      state.mode = 'waiting';
      state.bobber.dip = 0;
      state.biteTimer = range(state.rng, 2, 4.4) * gearEffects(state.gear).biteWaitScale;
    }
  } else if (state.mode === 'reeling') {
    updateReel(state, dt, holding);
  } else if (state.mode === 'caught') {
    if (state.time >= state.caughtUntil) {
      state.mode = 'waiting';
      state.readyToCast = true;
      state.bobber = { x: 668, y: WATER_Y, zone: 'mid', vx: 0, vy: 0, dip: 0 };
      state.biteTimer = range(state.rng, 1.8, 4) * gearEffects(state.gear).biteWaitScale;
      say(state, 'Hold & release to cast again — deeper water, rarer fish.', 3);
    }
  }
}

export function buyUpgrade(state, trackId) {
  const track = UPGRADES.find((u) => u.id === trackId);
  const tier = state.gear[trackId];
  if (tier >= 3) { say(state, `${track.name} is already top tier: ${track.tiers[3]}.`); return false; }
  const cost = track.costs[tier];
  if (state.coins < cost) {
    sfx.denied();
    say(state, `Need ${cost} coins for ${track.tiers[tier + 1]} — you have ${state.coins}. Catch more fish!`);
    state.shopFlash = { id: trackId, until: state.time + 0.6, ok: false };
    return false;
  }
  state.coins -= cost;
  state.gear[trackId] += 1;
  state.shopFlash = { id: trackId, until: state.time + 0.8, ok: true };
  sfx.buy();
  say(state, `Bought ${track.tiers[tier + 1]}! (${track.blurb})`, 3.4);
  return true;
}
