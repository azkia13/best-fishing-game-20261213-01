// config.js — every tunable number and table for Tide & Timber in one place:
// canvas layout, the ten fish species, shop upgrades, and the day-cycle palettes.

export const VIEW = { width: 1280, height: 480 };
export const WATER_Y = 252;            // the waterline across the scene
export const PANEL_X = 1006;           // right-hand log + shop panel starts here
export const BOAT = { x: 196, y: WATER_Y, rodTipX: 318, rodTipY: 150 };
export const CAST_MIN_X = 430;         // shortest cast lands here (shallow)
export const CAST_MAX_X = 952;         // longest cast lands here (deep water)
export const GOAL = { catches: 10, coins: 500 };

// Three depth zones. A cast's landing x picks the zone the bobber fishes,
// and deeper zones hold rarer, stronger, better-paying fish.
export const ZONES = [
  { id: 'shallow', label: 'SHALLOW', y: 292, maxCastX: 610 },
  { id: 'mid', label: 'MID WATER', y: 356, maxCastX: 800 },
  { id: 'deep', label: 'DEEP', y: 426, maxCastX: Infinity },
];

export function zoneForCastX(x) {
  return ZONES.find((zone) => x <= zone.maxCastX) ?? ZONES[2];
}

// fight: how the fish behaves on the line —
//   steady  even pull, gentle pulses        (easy to read)
//   strong  long hard surges that spike tension
//   dart    quick direction changes, tension jumps in bursts
export const SPECIES = [
  { id: 'minnow',  name: 'Reed Minnow',     rarity: 'common',    zone: 'shallow', body: '#b8d97a', belly: '#eef3c8', stripe: '#7fae4c', size: 0.55, weight: [0.1, 0.4],  coins: 8,   fight: 'steady', strength: 0.5, active: ['dusk', 'dawn'] },
  { id: 'perch',   name: 'Sun Perch',       rarity: 'common',    zone: 'shallow', body: '#f2a541', belly: '#ffe3ae', stripe: '#b85c1e', size: 0.8,  weight: [0.3, 1.1],  coins: 14,  fight: 'steady', strength: 0.7, active: ['dusk', 'dawn'] },
  { id: 'bream',   name: 'Copper Bream',    rarity: 'uncommon',  zone: 'mid',     body: '#c96f3b', belly: '#f4c99b', stripe: '#8a3f1d', size: 1.0,  weight: [0.8, 2.4],  coins: 26,  fight: 'steady', strength: 1.0, active: ['dusk', 'night', 'dawn'] },
  { id: 'trout',   name: 'Dusk Trout',      rarity: 'uncommon',  zone: 'mid',     body: '#7d9fc4', belly: '#dcebf7', stripe: '#e58bb1', size: 1.05, weight: [0.7, 2.8],  coins: 34,  fight: 'dart',   strength: 1.1, active: ['dusk', 'dawn'] },
  { id: 'carp',    name: 'Mirror Carp',     rarity: 'rare',      zone: 'mid',     body: '#d9b45b', belly: '#f7e7bb', stripe: '#a37c2a', size: 1.3,  weight: [1.8, 5.2],  coins: 58,  fight: 'strong', strength: 1.4, active: ['night', 'dawn'] },
  { id: 'pike',    name: 'Ember Pike',      rarity: 'rare',      zone: 'deep',    body: '#5f9e6e', belly: '#d8efc9', stripe: '#e4572e', size: 1.35, weight: [2.0, 6.0],  coins: 72,  fight: 'dart',   strength: 1.6, active: ['dusk', 'night'] },
  { id: 'eel',     name: 'Lantern Eel',     rarity: 'rare',      zone: 'deep',    body: '#4a5fa5', belly: '#a9c6ff', stripe: '#ffd166', size: 1.25, weight: [1.2, 3.6],  coins: 84,  fight: 'dart',   strength: 1.5, active: ['night'] },
  { id: 'catfish', name: 'Velvet Catfish',  rarity: 'epic',      zone: 'deep',    body: '#6b4a8a', belly: '#c9a9e0', stripe: '#3c2757', size: 1.55, weight: [3.5, 9.5],  coins: 130, fight: 'strong', strength: 1.9, active: ['night'] },
  { id: 'koi',     name: 'Moon Koi',        rarity: 'epic',      zone: 'deep',    body: '#f4f1e6', belly: '#ffffff', stripe: '#d64550', size: 1.4,  weight: [2.5, 7.0],  coins: 160, fight: 'strong', strength: 1.8, active: ['night', 'dawn'] },
  { id: 'king',    name: 'Old King Sturgeon', rarity: 'legendary', zone: 'deep',  body: '#8a94a6', belly: '#e6ebf2', stripe: '#ffd700', size: 1.9,  weight: [8.0, 18.0], coins: 320, fight: 'strong', strength: 2.4, active: ['night'] },
];

export const RARITY = {
  common:    { label: 'COMMON',    color: '#cfe8b8', weight: 100 },
  uncommon:  { label: 'UNCOMMON',  color: '#8fd0ff', weight: 46 },
  rare:      { label: 'RARE',      color: '#c39bff', weight: 18 },
  epic:      { label: 'EPIC',      color: '#ff9de2', weight: 6 },
  legendary: { label: 'LEGENDARY', color: '#ffd700', weight: 1.6 },
};

// Shop: three gear tracks, three tiers each, bought with coins (click or keys 1/2/3).
// Effects are real: bait shortens the wait and shifts rarity up, the rod widens the
// green tension zone and reels faster, the line raises the snap threshold.
export const UPGRADES = [
  { id: 'bait', key: '1', name: 'Bait', icon: '◉', costs: [50, 120, 260],
    tiers: ['Bread crumbs', 'Glow worms', 'Moon-moth lure', 'King’s feast'],
    blurb: 'faster bites, rarer fish' },
  { id: 'rod', key: '2', name: 'Rod', icon: '╱', costs: [60, 150, 320],
    tiers: ['Willow switch', 'Split-cane rod', 'Carbon wand', 'Timberheart rod'],
    blurb: 'wider green, faster reel' },
  { id: 'line', key: '3', name: 'Line', icon: '∿', costs: [40, 110, 240],
    tiers: ['Twine', 'Braided silk', 'Steel leader', 'Dragon-thread'],
    blurb: 'big fish snap far less' },
];

export function gearEffects(gear) {
  return {
    biteWaitScale: [1, 0.72, 0.5, 0.34][gear.bait],
    rarityBoost: [1, 1.5, 2.2, 3.2][gear.bait],
    greenHalfWidth: [17, 21, 26, 32][gear.rod],
    reelSpeed: [1, 1.18, 1.38, 1.6][gear.rod],
    snapAt: [92, 96, 99, 103][gear.line],
    snapGrace: [0.55, 0.8, 1.1, 1.5][gear.line],
  };
}

// Sky palettes for the dusk → night → dawn cycle; render.js lerps between them.
export const PHASES = [
  { id: 'dusk',  label: 'DUSK',  skyTop: '#3b2a6b', skyMid: '#b34a7a', skyLow: '#ff9a3d', sun: '#ffd98a', waterTop: '#7a4a72', waterDeep: '#1d2a52', hill: '#2c2150', pine: '#1d173d' },
  { id: 'night', label: 'NIGHT', skyTop: '#070d2b', skyMid: '#16224f', skyLow: '#2c3a6e', sun: '#f4f1de', waterTop: '#1c2c58', waterDeep: '#081226', hill: '#101736', pine: '#0a0f2a' },
  { id: 'dawn',  label: 'DAWN',  skyTop: '#4a5fa5', skyMid: '#e58bb1', skyLow: '#ffd9a0', sun: '#fff3c4', waterTop: '#5f7fae', waterDeep: '#1d3358', hill: '#33406e', pine: '#232c52' },
];
export const PHASE_SECONDS = 80; // each phase lasts this long, then the next fades in
