// particles.js — splash droplets, rising bubbles, surface ripples, fireflies and
// catch sparkles. One pool, spawned by fishing.js, drawn by render.js.

export function makeParticles() {
  return { drops: [], ripples: [], bubbles: [], sparks: [], fireflies: [] };
}

export function spawnSplash(pool, rng, x, y, count = 26, power = 1) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (rng() - 0.5) * 1.7;
    const speed = (60 + rng() * 190) * power;
    pool.drops.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      life: 0.45 + rng() * 0.5, age: 0, size: 1.6 + rng() * 2.6,
    });
  }
  pool.ripples.push({ x, y, radius: 6, age: 0, life: 1.5 });
  pool.ripples.push({ x, y, radius: 2, age: -0.18, life: 1.5 });
}

export function spawnRipple(pool, x, y) {
  pool.ripples.push({ x, y, radius: 4, age: 0, life: 1.2 });
}

export function spawnBubbles(pool, rng, x, y, count = 8) {
  for (let i = 0; i < count; i++) {
    pool.bubbles.push({
      x: x + (rng() - 0.5) * 46, y: y + rng() * 26,
      vy: -(16 + rng() * 30), wobble: rng() * Math.PI * 2,
      size: 1.4 + rng() * 3, age: 0, life: 1.6 + rng() * 1.6,
    });
  }
}

export function spawnSparkles(pool, rng, x, y, count = 30) {
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const speed = 30 + rng() * 130;
    pool.sparks.push({
      x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40,
      age: 0, life: 0.6 + rng() * 0.7, size: 2 + rng() * 3.4,
      hue: ['#ffd700', '#fff3c4', '#8fd0ff', '#ff9de2'][Math.floor(rng() * 4)],
    });
  }
}

export function seedFireflies(pool, rng, count = 34) {
  pool.fireflies = Array.from({ length: count }, () => ({
    x: 40 + rng() * 920, y: 90 + rng() * 190,
    phase: rng() * Math.PI * 2, drift: 6 + rng() * 14,
  }));
}

export function updateParticles(pool, dt, time) {
  for (const drop of pool.drops) {
    drop.age += dt;
    drop.vy += 640 * dt;
    drop.x += drop.vx * dt;
    drop.y += drop.vy * dt;
  }
  pool.drops = pool.drops.filter((drop) => drop.age < drop.life);
  for (const ripple of pool.ripples) {
    ripple.age += dt;
    if (ripple.age > 0) ripple.radius += 52 * dt;
  }
  pool.ripples = pool.ripples.filter((ripple) => ripple.age < ripple.life);
  for (const bubble of pool.bubbles) {
    bubble.age += dt;
    bubble.y += bubble.vy * dt;
    bubble.x += Math.sin(time * 5 + bubble.wobble) * 9 * dt;
  }
  pool.bubbles = pool.bubbles.filter((bubble) => bubble.age < bubble.life);
  for (const spark of pool.sparks) {
    spark.age += dt;
    spark.vy += 150 * dt;
    spark.x += spark.vx * dt;
    spark.y += spark.vy * dt;
  }
  pool.sparks = pool.sparks.filter((spark) => spark.age < spark.life);
}

export function drawParticles(ctx, pool, nightAmount, time) {
  ctx.save();
  for (const ripple of pool.ripples) {
    if (ripple.age < 0) continue;
    const fade = 1 - ripple.age / ripple.life;
    ctx.strokeStyle = `rgba(255,240,214,${0.55 * fade})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(ripple.x, ripple.y, ripple.radius, ripple.radius * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const drop of pool.drops) {
    ctx.beginPath();
    ctx.arc(drop.x, drop.y, drop.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(190,225,255,0.75)';
  ctx.lineWidth = 1.4;
  for (const bubble of pool.bubbles) {
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.size, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const spark of pool.sparks) {
    const fade = 1 - spark.age / spark.life;
    ctx.globalAlpha = fade;
    ctx.fillStyle = spark.hue;
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.rotate(spark.age * 6);
    ctx.fillRect(-spark.size, -1.2, spark.size * 2, 2.4);
    ctx.fillRect(-1.2, -spark.size, 2.4, spark.size * 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (nightAmount > 0.15) {
    for (const fly of pool.fireflies) {
      const glow = (Math.sin(time * 1.7 + fly.phase) * 0.5 + 0.5) * nightAmount;
      if (glow < 0.08) continue;
      const x = fly.x + Math.sin(time * 0.4 + fly.phase) * fly.drift;
      const y = fly.y + Math.cos(time * 0.55 + fly.phase * 1.7) * 12;
      const halo = ctx.createRadialGradient(x, y, 0, x, y, 13);
      halo.addColorStop(0, `rgba(255,240,150,${0.85 * glow})`);
      halo.addColorStop(1, 'rgba(255,240,150,0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(x, y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(255,252,200,${glow})`;
      ctx.beginPath();
      ctx.arc(x, y, 2.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
