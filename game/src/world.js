// world.js — the lake itself: game state, the swimming fish school in three depth
// zones, the dusk→night→dawn clock, and the precomputed pine-shore scenery.

import { PHASES, PHASE_SECONDS, SPECIES, WATER_Y, ZONES } from './config.js';
import { makeParticles, seedFireflies } from './particles.js';
import { range } from './random.js';

export function makeScenery(rng) {
  const pines = [];
  for (let x = -20; x < 1030; x += 16 + rng() * 26) {
    pines.push({ x, height: 54 + rng() * 96, width: 20 + rng() * 22, layer: rng() });
  }
  const stars = Array.from({ length: 130 }, () => ({
    x: rng() * 1006, y: rng() * 200, size: 0.7 + rng() * 1.6, twinkle: rng() * Math.PI * 2,
  }));
  const reeds = Array.from({ length: 26 }, () => ({
    x: 24 + rng() * 940, height: 26 + rng() * 44, sway: rng() * Math.PI * 2,
  }));
  const stones = Array.from({ length: 18 }, () => ({
    x: 30 + rng() * 940, y: 452 + rng() * 22, size: 8 + rng() * 26,
  }));
  return { pines, stars, reeds, stones };
}

export function makeSchool(rng) {
  const fish = [];
  for (const zone of ZONES) {
    const speciesHere = SPECIES.filter((s) => s.zone === zone.id);
    const count = zone.id === 'shallow' ? 5 : zone.id === 'mid' ? 5 : 4;
    for (let i = 0; i < count; i++) {
      fish.push({
        species: speciesHere[Math.floor(rng() * speciesHere.length)],
        zone,
        x: 380 + rng() * 560,
        y: zone.y + (rng() - 0.5) * 30,
        dir: rng() < 0.5 ? -1 : 1,
        speed: 14 + rng() * 26,
        phase: rng() * Math.PI * 2,
        turnAt: 2 + rng() * 6,
      });
    }
  }
  return fish;
}

export function updateSchool(fish, dt, time, bobber) {
  for (const f of fish) {
    f.turnAt -= dt;
    if (f.turnAt <= 0) {
      f.turnAt = 2.5 + Math.random() * 6;
      if (Math.random() < 0.55) f.dir *= -1;
    }
    // Fish drift toward a waiting bobber in their zone — the bite is coming.
    let speed = f.speed;
    if (bobber && bobber.zone === f.zone.id && Math.abs(bobber.x - f.x) < 190) {
      f.dir = bobber.x > f.x ? 1 : -1;
      speed = f.speed * 1.7;
    }
    f.x += f.dir * speed * dt;
    f.y = f.zone.y + Math.sin(time * 0.9 + f.phase) * 13;
    if (f.x < 330) { f.x = 330; f.dir = 1; }
    if (f.x > 968) { f.x = 968; f.dir = -1; }
  }
}

export function makeState(rng) {
  const particles = makeParticles();
  seedFireflies(particles, rng);
  return {
    rng,
    time: 0,
    sessionSeconds: 0,
    phaseIndex: 0,          // 0 dusk, 1 night, 2 dawn
    phaseTime: 6,           // seconds into the current phase
    mode: 'waiting',        // charging | casting | waiting | bite | reeling | caught | message
    message: 'Hold & release to cast farther — deep water hides the big ones!',
    messageUntil: 0,
    coins: 30,
    catches: 0,
    bestWeight: 0,
    gear: { bait: 0, rod: 0, line: 0 },
    log: Object.fromEntries(SPECIES.map((s) => [s.id, { count: 0, best: 0 }])),
    power: 0,
    powerDir: 1,
    bobber: { x: 668, y: WATER_Y, zone: 'mid', vx: 0, vy: 0, dip: 0 },
    biteTimer: 3.2,
    biteWindow: 0,
    hooked: null,           // { species, weight, coins, x, y, leap }
    tension: 0,
    reelProgress: 0,
    snapTimer: 0,
    slackTimer: 0,
    fightPulse: 0,
    lastCatch: null,
    caughtUntil: 0,
    won: false,
    paused: false,
    idleSeconds: 0,
    autopilot: false,
    readyToCast: true, // autopilot casts only when no bobber is already fishing
    shopFlash: null,
    scenery: makeScenery(rng),
    school: makeSchool(rng),
    particles,
  };
}

export function currentPhase(state) {
  return PHASES[state.phaseIndex];
}

// Palette blend factor toward the next phase during the last 14 seconds.
export function phaseBlend(state) {
  const fadeStart = PHASE_SECONDS - 14;
  if (state.phaseTime < fadeStart) return { from: PHASES[state.phaseIndex], to: PHASES[state.phaseIndex], t: 0 };
  return {
    from: PHASES[state.phaseIndex],
    to: PHASES[(state.phaseIndex + 1) % PHASES.length],
    t: (state.phaseTime - fadeStart) / 14,
  };
}

export function nightAmount(state) {
  const { from, to, t } = phaseBlend(state);
  const darkness = (phase) => (phase.id === 'night' ? 1 : phase.id === 'dusk' ? 0.25 : 0.1);
  return darkness(from) + (darkness(to) - darkness(from)) * t;
}

export function advanceClock(state, dt) {
  state.sessionSeconds += dt;
  state.phaseTime += dt;
  if (state.phaseTime >= PHASE_SECONDS) {
    state.phaseTime -= PHASE_SECONDS;
    state.phaseIndex = (state.phaseIndex + 1) % PHASES.length;
    const phase = currentPhase(state);
    state.message = phase.id === 'night'
      ? 'Night falls — lantern eels and moon koi wake in the deep.'
      : phase.id === 'dawn'
        ? 'Dawn breaks — trout and perch feed near the surface.'
        : 'Dusk again — the lake turns to copper.';
    state.messageUntil = state.time + 4;
  }
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export { range };
