// Deterministic ?shot= showcase scene staging for real browser screenshot capture.
// Uses the actual game physics structures, layout, lighting, and renderer.

import { createBall } from './physics.js';
import {
  setDmdMessage,
  spawnFloatingText,
  spawnParticles,
  spawnShockwave,
  syncPlayfieldInserts,
} from './rules.js';
import { sampleSplineAtDistance } from './tableLayout.js';

function createSeededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function addDeterministicSparks(rules, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const dist = 12 + rng() * 34;
    rules.particles.push({
      x: x + Math.cos(a) * dist,
      y: y + Math.sin(a) * dist,
      vx: Math.cos(a) * 140,
      vy: Math.sin(a) * 140,
      life: 0.48 + rng() * 0.2,
      maxLife: 0.72,
      size: 2.2 + rng() * 2.8,
      color,
    });
  }
}

export function applyShowcaseShot(shotName, seed, world, rules) {
  const rng = createSeededRandom(seed || 1);
  const { layout, balls } = world;
  balls.length = 0;
  rules.particles.length = 0;
  rules.floatingTexts.length = 0;
  rules.shockwaves.length = 0;
  rules.elapsed = 4.2;

  if (shotName === 'title') {
    rules.phase = 'title';
    rules.score = 0;
    rules.highScore = 412900;
    rules.ballNumber = 1;
    rules.multiplier = 1;
    rules.vaultLocks = 0;
    rules.lockLit = false;
    rules.ballSaveTimer = 12;
    layout.rollovers[0].lit = true;
    layout.rollovers[2].lit = true;
    layout.kickback.armed = true;
    layout.solarRamp.glow = 0.42;
    balls.push(createBall(layout.plunger.laneX, layout.plunger.restY - layout.ballRadius));
    setDmdMessage(rules, 'ASTRAL FOUNDRY', 'PRESS SPACE OR CLICK PLAY', 10);
    syncPlayfieldInserts(layout, rules);
    return true;
  }

  if (shotName === 'action') {
    rules.phase = 'playing';
    rules.score = 168450;
    rules.highScore = 245000;
    rules.ballNumber = 2;
    rules.bonusPoints = 7200;
    rules.multiplierIndex = 3;
    rules.multiplier = 4;
    rules.lockLit = true;
    rules.vaultLocks = 2;
    rules.rampCombo = 2;
    rules.maxCombo = 3;
    rules.rampsCompleted = 4;
    rules.rampComboTimer = 6.4;
    rules.ballSaveTimer = 8.5;

    layout.rollovers[0].lit = true;
    layout.rollovers[2].lit = true;
    layout.dropTargets[0].dropped = true;
    layout.dropTargets[1].dropped = true;
    layout.dropTargets[2].dropped = false;
    layout.kickback.armed = true;
    layout.solarRamp.glow = 0.52;
    layout.spinner.angularVelocity = 16;

    // Active chrome ball rebounding dynamically off the glowing CORE bumper
    const b1 = createBall(272, 344, -260, 310);
    b1.trail = [
      { x: 272, y: 344, layer: 0 },
      { x: 282, y: 332, layer: 0 },
      { x: 292, y: 320, layer: 0 },
      { x: 298, y: 306, layer: 0 },
      { x: 302, y: 290, layer: 0 },
      { x: 304, y: 272, layer: 0 },
    ];
    balls.push(b1);

    // Highlight bumper strike + shockwave + floating callout
    layout.bumpers[2].flash = 0.92;
    layout.bumpers[2].pulse = 0.72;
    layout.bumpers[0].flash = 0.35;
    layout.flippers[0].angle = -0.18;
    layout.flippers[0].pressed = true;
    layout.flippers[1].angle = layout.flippers[1].restAngle;

    spawnShockwave(rules, layout.bumpers[2].x, layout.bumpers[2].y, '#ff5274', 60);
    rules.shockwaves[0].radius = 44;
    rules.shockwaves[0].life = 0.19;
    addDeterministicSparks(rules, 282, 336, '#ff9d2e', 18, rng);
    addDeterministicSparks(rules, 294, 326, '#ffe599', 10, rng);
    spawnFloatingText(rules, 266, 386, 'CORE +3,000', '#ffe484', 16);
    spawnFloatingText(rules, 162, 296, 'RAMP COMBO 2×', '#ffba49', 14);
    setDmdMessage(rules, 'RAMP COMBO 2×', 'VAULT LOCK 2/3 · SHOOT RAMP!', 10);
    syncPlayfieldInserts(layout, rules);
    return true;
  }

  if (shotName === 'multiball') {
    rules.phase = 'playing';
    rules.score = 412900;
    rules.highScore = 412900;
    rules.ballNumber = 2;
    rules.bonusPoints = 14800;
    rules.multiplierIndex = 4;
    rules.multiplier = 6;
    rules.multiballActive = true;
    rules.multiballCount = 1;
    rules.jackpotLit = true;
    rules.superJackpotLit = true;
    rules.vaultLocks = 3;
    rules.rampCombo = 4;
    rules.maxCombo = 4;
    rules.rampsCompleted = 8;
    rules.rampComboTimer = 7.2;
    rules.ballSaveTimer = 11.4;

    layout.rollovers[0].lit = true;
    layout.rollovers[1].lit = true;
    layout.kickback.armed = true;
    layout.solarRamp.glow = 0.96;
    layout.vaultScoop.flash = 0.7;
    layout.spinner.angularVelocity = 34;

    // Ball 1: Riding high on the elevated smoked-glass Solar Ramp apex
    const apexDist = layout.solarRamp.spline.totalLength * 0.42;
    const apexPt = sampleSplineAtDistance(layout.solarRamp.spline, apexDist);
    const rampBall = createBall(apexPt.x, apexPt.y, apexPt.tx * 520, apexPt.ty * 520);
    rampBall.layer = 1;
    rampBall.rampDist = apexDist;
    rampBall.rampSpeed = 520;
    rampBall.trail = [];
    for (let i = 0; i < 8; i++) {
      const tp = sampleSplineAtDistance(layout.solarRamp.spline, Math.max(0, apexDist - i * 16));
      rampBall.trail.push({ x: tp.x, y: tp.y, layer: 1 });
    }
    balls.push(rampBall);

    // Ball 2: Kicking off the flashing Left Slingshot
    const slingBall = createBall(184, 548, 410, -280);
    slingBall.trail = [
      { x: 184, y: 548, layer: 0 },
      { x: 170, y: 558, layer: 0 },
      { x: 156, y: 570, layer: 0 },
      { x: 146, y: 582, layer: 0 },
    ];
    balls.push(slingBall);
    layout.slingshots[0].flash = 0.95;

    // Ball 3: Rising cleanly off a snapped Right Flipper shot
    const flipBall = createBall(358, 624, -140, -610);
    flipBall.trail = [
      { x: 358, y: 624, layer: 0 },
      { x: 366, y: 644, layer: 0 },
      { x: 374, y: 666, layer: 0 },
      { x: 382, y: 684, layer: 0 },
    ];
    balls.push(flipBall);
    layout.flippers[1].angle = layout.flippers[1].activeAngle;
    layout.flippers[1].pressed = true;
    layout.flippers[2].angle = layout.flippers[2].activeAngle;
    layout.flippers[2].pressed = true;

    layout.bumpers[0].flash = 0.65;
    layout.bumpers[1].flash = 0.8;

    spawnShockwave(rules, apexPt.x, apexPt.y, '#ffe66d', 98);
    rules.shockwaves[0].radius = 62;
    rules.shockwaves[0].life = 0.2;
    addDeterministicSparks(rules, apexPt.x, apexPt.y, '#ffe66d', 24, rng);
    addDeterministicSparks(rules, 160, 566, '#3ee4ff', 16, rng);

    spawnFloatingText(rules, 300, 190, 'SOLAR JACKPOT! +300,000', '#fff08a', 16);
    spawnFloatingText(rules, 206, 524, 'SLING +2,100', '#5ef2ff', 13);
    setDmdMessage(rules, 'SOLAR JACKPOT!', '3-BALL ECLIPSE · SHOOT VAULT!', 10);
    syncPlayfieldInserts(layout, rules);
    return true;
  }

  if (shotName === 'gameover') {
    rules.phase = 'gameover';
    rules.score = 528600;
    rules.highScore = 528600;
    rules.ballNumber = 3;
    rules.bonusPoints = 0;
    rules.multiplierIndex = 4;
    rules.multiplier = 6;
    rules.rampsCompleted = 11;
    rules.maxCombo = 5;
    rules.multiballCount = 2;
    layout.rollovers[0].lit = true;
    layout.rollovers[1].lit = true;
    layout.rollovers[2].lit = true;
    layout.solarRamp.glow = 0.35;
    setDmdMessage(rules, 'GAME OVER', 'FINAL 528,600 · NEW BEST!', 10);
    syncPlayfieldInserts(layout, rules);
    return true;
  }

  return false;
}
