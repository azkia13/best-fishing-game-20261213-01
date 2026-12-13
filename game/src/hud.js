// hud.js — everything readable: top status bar, the always-visible collection log
// and gear shop on the right, cast power meter, reel tension meter with its green
// zone, the counted-catch card, and message banners.

import { GOAL, PANEL_X, RARITY, SPECIES, UPGRADES, VIEW, gearEffects } from './config.js';
import { drawFishShape } from './render.js';
import { clamp } from './random.js';
import { currentPhase, formatClock } from './world.js';

const INK = '#fff7e8';
const GOLD = '#ffd166';

export function panel(ctx, x, y, w, h, radius = 12) {
  ctx.fillStyle = 'rgba(9,14,34,0.82)';
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, value, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.lineWidth = Math.max(3, size / 6);
  ctx.strokeStyle = 'rgba(5,8,20,0.85)';
  ctx.strokeText(value, x, y);
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function drawTopBar(ctx, state) {
  panel(ctx, 12, 10, PANEL_X - 24, 52, 14);
  text(ctx, 'Tide & Timber', 28, 45, 27, GOLD);
  text(ctx, `◉ ${state.coins} coins`, 268, 45, 24);
  text(ctx, `🐟 ${state.catches}/${GOAL.catches} fish`, 452, 45, 24);
  text(ctx, `Goal ${GOAL.catches} fish or ${GOAL.coins}◉`, 622, 45, 19, '#bfe3ff');
  const phase = currentPhase(state);
  text(ctx, `${phase.id === 'night' ? '☾' : '☀'} ${phase.label}  ${formatClock(state.sessionSeconds)}`, PANEL_X - 28, 45, 21, '#ffe9b8', 'right');
  if (state.won) text(ctx, '★ DAY WON ★', 512, 86, 24, GOLD, 'center', 900);
  if (state.autopilot) text(ctx, 'AUTOPILOT — press anything to take over', 512, 86, 17, '#9fe8c0', 'center');
}

const SHOP_ROWS = [];
export function shopHitRegions() {
  return SHOP_ROWS;
}

export function drawLogAndShop(ctx, state) {
  const x = PANEL_X + 8;
  const w = VIEW.width - PANEL_X - 16;
  panel(ctx, x, 10, w, VIEW.height - 20, 14);
  text(ctx, 'COLLECTION LOG', x + w / 2, 36, 19, GOLD, 'center', 900);
  const found = SPECIES.filter((s) => state.log[s.id].count > 0).length;
  text(ctx, `${found}/${SPECIES.length} species · best ${state.bestWeight.toFixed(1)} kg`, x + w / 2, 55, 13.5, '#bfe3ff', 'center', 700);

  let y = 62;
  for (const species of SPECIES) {
    const entry = state.log[species.id];
    const known = entry.count > 0;
    ctx.fillStyle = known ? 'rgba(255,247,232,0.10)' : 'rgba(255,247,232,0.045)';
    ctx.beginPath();
    ctx.roundRect(x + 8, y, w - 16, 22, 7);
    ctx.fill();
    if (known) {
      drawFishShape(ctx, species, x + 34, y + 11.5, 1, 0.32, 1, state.time);
      text(ctx, species.name, x + 58, y + 16, 14, RARITY[species.rarity].color);
      text(ctx, `×${entry.count} · ${entry.best.toFixed(1)}kg`, x + w - 14, y + 16, 12.5, INK, 'right', 700);
    } else {
      text(ctx, '?', x + 34, y + 17, 16, '#8fa3c8', 'center', 900);
      text(ctx, `??? · ${species.zone}`, x + 58, y + 16, 13.5, '#8fa3c8');
      text(ctx, RARITY[species.rarity].label, x + w - 14, y + 16, 10.5, RARITY[species.rarity].color, 'right', 800);
    }
    y += 25;
  }

  y += 2;
  text(ctx, 'GEAR SHOP', x + w / 2, y + 15, 18, GOLD, 'center', 900);
  y += 21;
  SHOP_ROWS.length = 0;
  for (const track of UPGRADES) {
    const tier = state.gear[track.id];
    const maxed = tier >= 3;
    const cost = maxed ? null : track.costs[tier];
    const afford = !maxed && state.coins >= cost;
    const flash = state.shopFlash && state.shopFlash.id === track.id && state.time < state.shopFlash.until;
    ctx.fillStyle = flash ? (state.shopFlash.ok ? 'rgba(80,220,140,0.4)' : 'rgba(255,90,80,0.4)')
      : afford ? 'rgba(255,209,102,0.20)' : 'rgba(255,247,232,0.07)';
    ctx.strokeStyle = afford ? GOLD : 'rgba(255,247,232,0.28)';
    ctx.lineWidth = afford ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.roundRect(x + 8, y, w - 16, 32, 9);
    ctx.fill();
    ctx.stroke();
    SHOP_ROWS.push({ id: track.id, x: x + 8, y, w: w - 16, h: 32 });
    text(ctx, `${track.key} ${track.name} ${'●'.repeat(tier)}${'○'.repeat(3 - tier)}`, x + 16, y + 16, 15, INK);
    text(ctx, maxed ? 'MAX' : `${cost}◉`, x + w - 14, y + 16, 16, afford ? GOLD : '#9fb2d8', 'right', 900);
    text(ctx, maxed ? track.tiers[3] : `${track.tiers[tier + 1]} — ${track.blurb}`, x + 16, y + 28, 11, '#c8dcff', 'left', 600);
    y += 35.5;
  }
}

export function drawPowerMeter(ctx, state) {
  if (state.mode !== 'charging') return;
  const x = 330;
  const y = 96;
  const w = 420;
  panel(ctx, x - 14, y - 34, w + 28, 76, 12);
  text(ctx, 'CAST POWER — release to throw!', x + w / 2, y - 10, 19, GOLD, 'center', 900);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7fd08a');
  grad.addColorStop(0.55, '#ffd166');
  grad.addColorStop(1, '#ff7a59');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 22, 8); ctx.fill();
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(10, w * state.power), 22, 8); ctx.fill();
  text(ctx, 'SHALLOW', x + 4, y + 40, 12, '#bfe3ff');
  text(ctx, 'MID', x + w / 2, y + 40, 12, '#bfe3ff', 'center');
  text(ctx, 'DEEP ★', x + w - 4, y + 40, 12, GOLD, 'right');
}

export function drawTensionMeter(ctx, state) {
  if (state.mode !== 'reeling' || !state.hooked) return;
  const fx = gearEffects(state.gear);
  const x = 300;
  const y = 116;
  const w = 470;
  panel(ctx, x - 16, y - 48, w + 32, 112, 12);
  const fish = state.hooked.species;
  text(ctx, `REELING: ${fish.name} (${fish.fight}) — hold to reel, ease off in the red!`, x + w / 2, y - 27, 18, GOLD, 'center', 900);
  // Tension bar with green sweet spot and red snap zone.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 24, 8); ctx.fill();
  const greenX = x + ((55 - fx.greenHalfWidth) / 112) * w;
  const greenW = ((fx.greenHalfWidth * 2) / 112) * w;
  ctx.fillStyle = 'rgba(74,222,128,0.85)';
  ctx.fillRect(greenX, y, greenW, 24);
  const snapX = x + (fx.snapAt / 112) * w;
  ctx.fillStyle = 'rgba(255,70,60,0.9)';
  ctx.fillRect(snapX, y, x + w - snapX, 24);
  ctx.fillStyle = 'rgba(120,180,255,0.75)';
  ctx.fillRect(x, y, (7 / 112) * w, 24);
  const needleX = x + (clamp(state.tension, 0, 112) / 112) * w;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#10131f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(needleX, y - 7);
  ctx.lineTo(needleX - 9, y - 20);
  ctx.lineTo(needleX + 9, y - 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(needleX - 2.5, y, 5, 24);
  text(ctx, 'SLACK', x + 2, y + 40, 11.5, '#9fd0ff');
  text(ctx, 'GREEN = FAST REEL', x + w / 2, y + 40, 12.5, '#8ff0ae', 'center', 900);
  text(ctx, 'SNAP!', x + w - 2, y + 40, 12.5, '#ff9a8a', 'right', 900);
  // Catch progress
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y + 46, w, 13, 6); ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.beginPath(); ctx.roundRect(x, y + 46, Math.max(8, (w * state.reelProgress) / 100), 13, 6); ctx.fill();
  text(ctx, `landed ${Math.floor(state.reelProgress)}%`, x + w / 2, y + 57, 12, '#1c1408', 'center', 900);
}

export function drawCatchCard(ctx, state) {
  if (state.mode !== 'caught' || !state.lastCatch) return;
  const caught = state.lastCatch;
  const species = caught.species;
  const rarity = RARITY[species.rarity];
  const x = 330;
  const y = 104;
  const w = 420;
  const h = 168;
  const pop = 1 + clamp(state.caughtUntil - state.time - 3.9, 0, 0.3) * 0.35;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(pop, pop);
  ctx.translate(-w / 2, -h / 2);
  panel(ctx, 0, 0, w, h, 18);
  ctx.strokeStyle = rarity.color;
  ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.roundRect(3, 3, w - 6, h - 6, 15); ctx.stroke();
  text(ctx, caught.isNew ? '★ NEW SPECIES! ★' : 'CATCH COUNTED!', w / 2, 36, 21, GOLD, 'center', 900);
  drawFishShape(ctx, species, w / 2, 82, 1, 1.5, 1, state.time, true);
  text(ctx, species.name, w / 2, 128, 29, rarity.color, 'center', 900);
  text(ctx, `${rarity.label} · ${caught.weightKg.toFixed(2)} kg · +${caught.coins} coins`, w / 2, 154, 19, INK, 'center');
  ctx.restore();
}

export function drawMessageAndHelp(ctx, state) {
  if (state.time < state.messageUntil && state.message) {
    ctx.font = '800 20px system-ui, sans-serif';
    const w = Math.min(920, ctx.measureText(state.message).width + 44);
    panel(ctx, 512 - w / 2, VIEW.height - 78, w, 40, 12);
    text(ctx, state.message, 512, VIEW.height - 51, 20, INK, 'center');
  }
  panel(ctx, 12, VIEW.height - 34, PANEL_X - 24, 26, 9);
  text(ctx, 'Hold/release: cast · click on ! : hook · hold: reel · 1/2/3: buy gear · P pause · R restart · M mute',
    512, VIEW.height - 16, 15.5, '#dbeafe', 'center', 700);
  if (state.paused) {
    ctx.fillStyle = 'rgba(5,8,20,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED — press P to fish on', VIEW.width / 2, VIEW.height / 2, 42, GOLD, 'center', 900);
  }
}

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLogAndShop(ctx, state);
  drawPowerMeter(ctx, state);
  drawTensionMeter(ctx, state);
  drawCatchCard(ctx, state);
  drawMessageAndHelp(ctx, state);
}
