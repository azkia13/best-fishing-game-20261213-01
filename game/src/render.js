// render.js — paints the lake: gradient sky and sun/moon, pine shore with fog,
// layered water with depth zones, the wooden boat and angler, catenary line,
// bobber, swimming fish shadows and the hooked fish fighting at the surface.

import { BOAT, PANEL_X, VIEW, WATER_Y, ZONES } from './config.js';
import { drawParticles } from './particles.js';
import { clamp, mixHex } from './random.js';
import { nightAmount, phaseBlend } from './world.js';

function palette(state) {
  const { from, to, t } = phaseBlend(state);
  const out = {};
  for (const key of Object.keys(from)) {
    out[key] = key === 'id' || key === 'label' ? from[key] : mixHex(from[key], to[key], t);
  }
  return out;
}

export function drawSky(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PANEL_X, WATER_Y + 2);

  const night = nightAmount(state);
  if (night > 0.2) {
    for (const star of state.scenery.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(state.time * 1.3 + star.twinkle));
      ctx.globalAlpha = night * twinkle;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun low over the water at dusk/dawn; a pale moon takes its place at night.
  const sunX = 760;
  const sunY = WATER_Y - 64 - (1 - night) * 30;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, 'rgba(255,205,130,0.45)');
  glow.addColorStop(1, 'rgba(255,205,130,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, night > 0.6 ? 24 : 31, 0, Math.PI * 2);
  ctx.fill();
  if (night > 0.6) { // moon shadow bite
    ctx.fillStyle = pal.skyMid;
    ctx.beginPath();
    ctx.arc(sunX + 13, sunY - 7, 21, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPine(ctx, x, baseY, height, width, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, baseY - height * 0.16, 4, height * 0.16);
  for (let tier = 0; tier < 3; tier++) {
    const tierY = baseY - height * (0.12 + tier * 0.27);
    const tierW = width * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tierW / 2, tierY);
    ctx.lineTo(x + tierW / 2, tierY);
    ctx.lineTo(x, tierY - height * 0.42);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawShore(ctx, state, pal) {
  // Far hill ridge, then two pine layers, then drifting fog bands.
  ctx.fillStyle = pal.hill;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 40) {
    ctx.lineTo(x, WATER_Y - 58 - Math.sin(x * 0.008 + 1.4) * 30 - Math.sin(x * 0.021) * 12);
  }
  ctx.lineTo(PANEL_X, WATER_Y);
  ctx.closePath();
  ctx.fill();

  for (const pine of state.scenery.pines) {
    if (pine.layer < 0.5) drawPine(ctx, pine.x, WATER_Y - 34, pine.height * 0.72, pine.width, pal.hill);
  }
  for (const pine of state.scenery.pines) {
    if (pine.layer >= 0.5) drawPine(ctx, pine.x, WATER_Y - 4, pine.height, pine.width * 1.15, pal.pine);
  }
  ctx.fillStyle = pal.pine;
  ctx.fillRect(0, WATER_Y - 10, PANEL_X, 12);

  for (let band = 0; band < 3; band++) {
    const y = WATER_Y - 42 + band * 17;
    const drift = Math.sin(state.time * 0.07 + band * 2.1) * 46;
    const fog = ctx.createLinearGradient(0, y - 13, 0, y + 13);
    fog.addColorStop(0, 'rgba(255,235,220,0)');
    fog.addColorStop(0.5, `rgba(255,235,220,${0.16 - band * 0.035})`);
    fog.addColorStop(1, 'rgba(255,235,220,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(drift - 60, y - 13, PANEL_X + 120, 26);
  }
}

export function drawWater(ctx, state, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, VIEW.height);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.35, mixHex('#274b7a', '#101d42', nightAmount(state)));
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, PANEL_X, VIEW.height - WATER_Y);

  // Sun/moon glitter path on the surface.
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 5 + i * 5.4;
    const spread = 26 + i * 4.6;
    const wobble = Math.sin(state.time * 2.2 + i * 1.7) * 16;
    const width = 18 + ((i * 37) % 44);
    ctx.globalAlpha = Math.max(0, 0.34 - i * 0.007);
    ctx.fillStyle = pal.sun;
    ctx.fillRect(760 - spread / 2 + wobble + ((i * 53) % 60) - 30, y, width, 2.4);
  }
  ctx.restore();

  // Moving surface ripples in three parallax layers.
  for (let layer = 0; layer < 3; layer++) {
    ctx.strokeStyle = `rgba(255,240,220,${0.20 - layer * 0.05})`;
    ctx.lineWidth = 1.6;
    const speed = state.time * (9 + layer * 7);
    for (let i = 0; i < 15; i++) {
      const x = ((i * 149 + layer * 67 + speed) % (PANEL_X + 90)) - 45;
      const y = WATER_Y + 9 + layer * 15 + (i % 3) * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 17, y - 3.4, x + 36, y);
      ctx.stroke();
    }
  }

  // Depth-zone guides so cast distance reads as a real choice.
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  for (const zone of ZONES) {
    ctx.strokeStyle = 'rgba(160,210,255,0.16)';
    ctx.setLineDash([7, 9]);
    ctx.beginPath();
    ctx.moveTo(318, zone.y + 24);
    ctx.lineTo(PANEL_X - 8, zone.y + 24);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(210,235,255,0.62)';
    ctx.fillText(zone.label, 326, zone.y + 18);
  }

  // Lake bed stones and swaying reeds.
  ctx.fillStyle = 'rgba(10,16,36,0.55)';
  for (const stone of state.scenery.stones) {
    ctx.beginPath();
    ctx.ellipse(stone.x, stone.y, stone.size, stone.size * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(24,44,40,0.85)';
  ctx.lineWidth = 3;
  for (const reed of state.scenery.reeds) {
    const sway = Math.sin(state.time * 1.1 + reed.sway) * 5;
    ctx.beginPath();
    ctx.moveTo(reed.x, WATER_Y + 16);
    ctx.quadraticCurveTo(reed.x + sway * 0.4, WATER_Y - reed.height * 0.5, reed.x + sway, WATER_Y - reed.height);
    ctx.stroke();
  }
}

export function drawFishShape(ctx, species, x, y, dir, scale, alpha, time, hooked = false) {
  const len = 54 * species.size * scale;
  const wag = Math.sin(time * (hooked ? 13 : 6) + x * 0.05) * 0.32;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  ctx.rotate(hooked ? Math.sin(time * 7) * 0.28 : Math.sin(time * 2 + x * 0.02) * 0.06);
  // Tail
  ctx.fillStyle = species.stripe;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.lineTo(-len * 0.72, -len * 0.3 + wag * len * 0.3);
  ctx.lineTo(-len * 0.66, wag * len * 0.34);
  ctx.lineTo(-len * 0.72, len * 0.3 + wag * len * 0.3);
  ctx.closePath();
  ctx.fill();
  // Body
  const bodyGrad = ctx.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
  bodyGrad.addColorStop(0, species.body);
  bodyGrad.addColorStop(1, species.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -len * 0.34, len * 0.34, -len * 0.16);
  ctx.quadraticCurveTo(len * 0.56, 0, len * 0.34, len * 0.16);
  ctx.quadraticCurveTo(-len * 0.1, len * 0.34, -len * 0.48, 0);
  ctx.fill();
  // Species stripe + dorsal fin
  ctx.fillStyle = species.stripe;
  ctx.globalAlpha = alpha * 0.85;
  ctx.beginPath();
  ctx.ellipse(-len * 0.02, 0, len * 0.3, len * 0.085, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -len * 0.24);
  ctx.quadraticCurveTo(len * 0.02, -len * 0.46, len * 0.16, -len * 0.2);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = alpha;
  // Eye + gill
  ctx.fillStyle = '#10131f';
  ctx.beginPath();
  ctx.arc(len * 0.36, -len * 0.06, Math.max(2, len * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.375, -len * 0.085, Math.max(0.9, len * 0.018), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(16,19,31,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, len * 0.17, -1.1, 1.1);
  ctx.stroke();
  ctx.restore();
}

export function drawSchool(ctx, state) {
  for (const fish of state.school) {
    drawFishShape(ctx, fish.species, fish.x, fish.y, fish.dir, 0.92, 0.5, state.time + fish.phase);
  }
}

export function rodTip(state) {
  const bend = state.mode === 'reeling' ? clamp(state.tension / 100, 0, 1) * 34
    : state.mode === 'charging' ? -state.power * 20 : Math.sin(state.time * 1.6) * 3;
  return { x: BOAT.rodTipX + bend * 0.55, y: BOAT.rodTipY + bend };
}

export function drawBoatAndAngler(ctx, state) {
  const bob = Math.sin(state.time * 1.5) * 2.6;
  const y = BOAT.y + bob;
  ctx.save();
  // Hull with planks
  ctx.fillStyle = '#6e4525';
  ctx.beginPath();
  ctx.moveTo(BOAT.x - 112, y - 16);
  ctx.lineTo(BOAT.x + 118, y - 16);
  ctx.quadraticCurveTo(BOAT.x + 92, y + 26, BOAT.x + 40, y + 34);
  ctx.lineTo(BOAT.x - 62, y + 34);
  ctx.quadraticCurveTo(BOAT.x - 98, y + 22, BOAT.x - 112, y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(40,22,10,0.65)';
  ctx.lineWidth = 2.4;
  for (const plankY of [-4, 8, 20]) {
    ctx.beginPath();
    ctx.moveTo(BOAT.x - 104 + Math.abs(plankY), y + plankY);
    ctx.quadraticCurveTo(BOAT.x, y + plankY + 7, BOAT.x + 106 - Math.abs(plankY), y + plankY);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a5a30';
  ctx.fillRect(BOAT.x - 116, y - 24, 238, 11);
  ctx.fillStyle = '#a06a38';
  ctx.fillRect(BOAT.x - 116, y - 24, 238, 4);
  // Lantern on the bow — glows harder at night
  const lanternX = BOAT.x + 96;
  const lanternY = y - 46;
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(lanternX, y - 20);
  ctx.lineTo(lanternX, lanternY + 8);
  ctx.stroke();
  const glowStrength = 0.35 + nightAmount(state) * 0.65;
  const halo = ctx.createRadialGradient(lanternX, lanternY, 2, lanternX, lanternY, 74);
  halo.addColorStop(0, `rgba(255,205,110,${0.75 * glowStrength})`);
  halo.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lanternX, lanternY, 74, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(lanternX - 6, lanternY - 8, 12, 16);
  ctx.strokeStyle = '#2c1e10';
  ctx.lineWidth = 2;
  ctx.strokeRect(lanternX - 6, lanternY - 8, 12, 16);

  // Angler silhouette: legs, coat, head, wide hat, arms to the rod grip.
  const ax = BOAT.x - 6;
  const ay = y - 24;
  ctx.strokeStyle = '#241a33';
  ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay - 38); ctx.lineTo(ax - 22, ay - 2); ctx.stroke(); // back leg
  ctx.beginPath(); ctx.moveTo(ax, ay - 38); ctx.lineTo(ax + 26, ay - 4); ctx.stroke(); // front leg
  ctx.lineWidth = 21;
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 40); ctx.lineTo(ax + 8, ay - 88); ctx.stroke(); // torso coat
  ctx.fillStyle = '#33254a';
  ctx.beginPath(); ctx.arc(ax + 13, ay - 102, 13.5, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillStyle = '#191126';
  ctx.beginPath(); ctx.ellipse(ax + 13, ay - 112, 25, 6.5, -0.08, 0, Math.PI * 2); ctx.fill(); // hat brim
  ctx.fillRect(ax + 1, ay - 128, 24, 15); // hat crown
  const grip = { x: ax + 44, y: ay - 74 };
  ctx.strokeStyle = '#241a33';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 82); ctx.lineTo(grip.x, grip.y); ctx.stroke(); // arms

  // Rod, bent by charge/tension, from grip through a curve to the tip.
  const tip = rodTip(state);
  const tipY = tip.y + bob;
  ctx.strokeStyle = '#4a2f18';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 9);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tipY) - 26, tip.x, tipY);
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(grip.x, grip.y);
  ctx.quadraticCurveTo((grip.x + tip.x) / 2, Math.min(grip.y, tipY) - 24, tip.x, tipY);
  ctx.stroke();
  ctx.restore();
  return { tipX: tip.x, tipY };
}

export function lineEnd(state) {
  if (state.mode === 'reeling' && state.hooked) return { x: state.hooked.x + 26, y: state.hooked.y - 4 };
  if (state.mode === 'bite' && state.hooked) return { x: state.bobber.x, y: WATER_Y + 12 };
  return { x: state.bobber.x, y: state.bobber.y };
}

export function drawLineAndBobber(ctx, state, tip) {
  const end = lineEnd(state);
  const taut = state.mode === 'reeling' ? clamp(state.tension / 100, 0, 1) : 0;
  const sag = (1 - taut) * clamp((end.x - tip.tipX) * 0.16, 8, 74);
  ctx.strokeStyle = state.mode === 'reeling' && state.tension > 84 ? 'rgba(255,120,110,0.95)' : 'rgba(255,250,235,0.92)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + end.x) / 2, Math.max(tip.tipY, end.y) + sag, end.x, end.y);
  ctx.stroke();

  if (state.mode !== 'reeling') {
    const dipY = state.mode === 'bite' ? 13 : Math.sin(state.time * 3.1) * 2.4;
    const bx = state.bobber.x;
    const by = (state.mode === 'casting' ? state.bobber.y : WATER_Y) + dipY;
    ctx.fillStyle = '#e4572e';
    ctx.beginPath();
    ctx.arc(bx, by, 9, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#fff7e8';
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = '#7a2d16';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffd700';
    ctx.fillRect(bx - 1.6, by - 17, 3.2, 9);
  }

  if (state.mode === 'bite') {
    const pulse = 1 + Math.sin(state.time * 16) * 0.14;
    ctx.save();
    ctx.translate(state.bobber.x, WATER_Y - 58);
    ctx.scale(pulse, pulse);
    ctx.font = '900 64px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 9;
    ctx.strokeStyle = '#5c1408';
    ctx.strokeText('!', 0, 0);
    ctx.fillStyle = '#ffd700';
    ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

export function drawHookedFish(ctx, state) {
  if (!state.hooked || (state.mode !== 'reeling' && state.mode !== 'bite')) return;
  const fish = state.hooked;
  if (state.mode === 'bite') {
    drawFishShape(ctx, fish.species, fish.x - 10, WATER_Y + 42, 1, 1, 0.85, state.time, true);
  } else {
    drawFishShape(ctx, fish.species, fish.x, fish.y, -1, 1.18, 1, state.time, true);
  }
}

export function drawScene(ctx, state) {
  const pal = palette(state);
  drawSky(ctx, state, pal);
  drawShore(ctx, state, pal);
  drawWater(ctx, state, pal);
  drawSchool(ctx, state);
  drawParticles(ctx, state.particles, nightAmount(state), state.time);
  const tip = drawBoatAndAngler(ctx, state);
  drawHookedFish(ctx, state);
  drawLineAndBobber(ctx, state, tip);
}
