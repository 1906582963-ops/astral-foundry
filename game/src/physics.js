// Sub-stepped 2D rigid-body pinball physics engine for Astral Foundry.
// Supports swept flipper impulse, circle-segment/post/bumper collisions,
// one-way shooter gate, elevated Solar Ramp spline physics, and tilt-safe nudging.

// Depends on tableLayout.js loaded prior to physics.js via globalThis.AstralFoundry.tableLayout.

const GRAVITY = 880;
const MAX_BALL_SPEED = 1480;
const SUBSTEPS = 12;
const AIR_DRAG = 0.9994;

function createBall(x, y, vx = 0, vy = 0) {
  return {
    id: Math.random().toString(36).slice(2, 9),
    x,
    y,
    vx,
    vy,
    radius: BALL_RADIUS,
    layer: 0, // 0 = playfield, 1 = elevated Solar Ramp
    rampDist: 0,
    rampSpeed: 0,
    rampScoredApex: false,
    inShooterLane: x > 562,
    captured: false,
    trail: [],
    spin: 0,
  };
}

function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-8) return { x: x1, y: y1, t: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + dx * t, y: y1 + dy * t, t };
}

function clampSpeed(ball) {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed > MAX_BALL_SPEED) {
    const scale = MAX_BALL_SPEED / speed;
    ball.vx *= scale;
    ball.vy *= scale;
  }
}

function resolveSegmentCollision(ball, seg, restitutionOverride = null) {
  const closest = closestPointOnSegment(ball.x, ball.y, seg.x1, seg.y1, seg.x2, seg.y2);
  const dx = ball.x - closest.x;
  const dy = ball.y - closest.y;
  const distSq = dx * dx + dy * dy;
  const minDist = ball.radius;

  if (distSq >= minDist * minDist || distSq < 1e-10) return null;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const penetration = minDist - dist;

  ball.x += nx * penetration;
  ball.y += ny * penetration;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const e = restitutionOverride ?? seg.restitution ?? 0.52;
    const impulse = -(1 + e) * vn;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;

    // Gentle tangential friction for realistic steel-on-rubber roll
    const tx = -ny;
    const ty = nx;
    const vt = ball.vx * tx + ball.vy * ty;
    ball.vx -= vt * 0.014 * tx;
    ball.vy -= vt * 0.014 * ty;
    return { nx, ny, impactSpeed: -vn, point: closest };
  }
  return null;
}

function resolveCircleCollision(ball, cx, cy, cr, restitution = 0.6, minKickSpeed = 0) {
  const dx = ball.x - cx;
  const dy = ball.y - cy;
  const minDist = ball.radius + cr;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist) return null;

  const dist = Math.max(0.001, Math.sqrt(distSq));
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (minDist - dist);
  ball.y += ny * (minDist - dist);

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0 || minKickSpeed > 0) {
    if (minKickSpeed > 0) {
      const outSpeed = Math.max(minKickSpeed, -vn * restitution);
      const tx = -ny;
      const ty = nx;
      const vt = (ball.vx * tx + ball.vy * ty) * 0.65;
      ball.vx = nx * outSpeed + tx * vt;
      ball.vy = ny * outSpeed + ty * vt;
    } else {
      ball.vx -= (1 + restitution) * vn * nx;
      ball.vy -= (1 + restitution) * vn * ny;
    }
    return { nx, ny, impactSpeed: Math.max(-vn, minKickSpeed) };
  }
  return null;
}

function resolveFlipperCollision(ball, flipper) {
  const tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.length;
  const closest = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tipX, tipY);
  const localRadius = flipper.baseRadius + (flipper.tipRadius - flipper.baseRadius) * closest.t;
  const minDist = ball.radius + localRadius;

  const dx = ball.x - closest.x;
  const dy = ball.y - closest.y;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-10) return null;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (minDist - dist + 0.35);
  ball.y += ny * (minDist - dist + 0.35);

  // Linear velocity of the flipper surface at the exact contact radius
  const rx = closest.x - flipper.pivotX;
  const ry = closest.y - flipper.pivotY;
  const surfVx = -flipper.angularVelocity * ry;
  const surfVy = flipper.angularVelocity * rx;

  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const isSwingingUp =
      (flipper.side === 'left' && flipper.angularVelocity < -1.5) ||
      (flipper.side === 'right' && flipper.angularVelocity > 1.5);
    const restitution = isSwingingUp ? 0.52 : 0.34;
    const impulse = -(1 + restitution) * relVn;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;

    // Extra crisp arcade snap when actively striking upward
    if (isSwingingUp) {
      const leverBoost = 0.45 + closest.t * 0.85;
      const extraLift = 210 * leverBoost;
      ball.vx += nx * extraLift * 0.55;
      ball.vy += ny * extraLift;
      // Preserve clean directional aiming along the blade
      ball.vx += surfVx * 0.18;
      ball.vy += surfVy * 0.14;
    } else {
      // Allow live catches and stable ball cradling on a held flipper
      ball.vx *= 0.88;
      ball.vy *= 0.86;
    }

    clampSpeed(ball);
    return { impactSpeed: -relVn, isSwingingUp, point: closest };
  }
  return null;
}

function updateRampBall(ball, layout, subDt, events) {
  const ramp = layout.solarRamp;
  const sample = sampleSplineAtDistance(ramp.spline, ball.rampDist);

  // Calibrated ramp slope gravity: weak shots roll back naturally, clean flipper shots crest smoothly
  const isClimbing = sample.ty < 0;
  const slopeGravity = sample.ty * GRAVITY * (isClimbing ? 0.36 : 0.68);
  const railMomentumAssist = sample.progress > 0.14 && sample.progress < 0.66 && ball.rampSpeed > 220 ? 145 : 0;
  ball.rampSpeed += (slopeGravity + railMomentumAssist) * subDt;
  ball.rampSpeed *= 0.9994;
  ball.rampDist += ball.rampSpeed * subDt;

  // Rolled back down because shot lacked speed
  if (ball.rampDist < 0) {
    ball.layer = 0;
    ball.rampDist = 0;
    ball.rampScoredApex = false;
    const mouth = sampleSplineAtDistance(ramp.spline, 0);
    ball.x = mouth.x - mouth.tx * 10;
    ball.y = mouth.y - mouth.ty * 10;
    ball.vx = -mouth.tx * Math.max(180, Math.abs(ball.rampSpeed) * 0.75);
    ball.vy = -mouth.ty * Math.max(180, Math.abs(ball.rampSpeed) * 0.75);
    events.push({ type: 'ramp_rollback', x: ball.x, y: ball.y });
    return;
  }

  // Reached ramp apex — award Solar Ramp Combo / Jackpot
  if (!ball.rampScoredApex && ball.rampDist >= ramp.spline.totalLength * ramp.apexT) {
    ball.rampScoredApex = true;
    ramp.glow = 1.0;
    events.push({ type: 'ramp_complete', x: sample.x, y: sample.y, ball });
  }

  // Exited brass wireform smoothly into the right inlane
  if (ball.rampDist >= ramp.spline.totalLength) {
    const exit = sampleSplineAtDistance(ramp.spline, ramp.spline.totalLength);
    ball.layer = 0;
    ball.rampDist = 0;
    ball.rampScoredApex = false;
    ball.x = exit.x;
    ball.y = exit.y;
    ball.vx = exit.tx * Math.max(200, Math.min(440, ball.rampSpeed * 0.62));
    ball.vy = Math.max(220, exit.ty * Math.max(220, Math.min(460, ball.rampSpeed * 0.65)));
    events.push({ type: 'ramp_exit', x: ball.x, y: ball.y });
    return;
  }

  const next = sampleSplineAtDistance(ramp.spline, ball.rampDist);
  ball.x = next.x;
  ball.y = next.y;
  ball.vx = next.tx * ball.rampSpeed;
  ball.vy = next.ty * ball.rampSpeed;
}

function stepPhysics(world, dt, inputState, isTilted) {
  const { layout, balls } = world;
  const events = [];
  const subDt = dt / SUBSTEPS;

  // Decay visual flashes and switch cooldowns
  for (const b of layout.bumpers) {
    b.flash = Math.max(0, b.flash - dt * 4.5);
    b.pulse = Math.max(0, b.pulse - dt * 5.2);
  }
  for (const s of layout.slingshots) s.flash = Math.max(0, s.flash - dt * 5.0);
  for (const d of layout.dropTargets) d.flash = Math.max(0, d.flash - dt * 4.2);
  for (const r of layout.rollovers) r.cooldown = Math.max(0, r.cooldown - dt);
  for (const lr of layout.lowerRollovers) {
    lr.cooldown = Math.max(0, lr.cooldown - dt);
    lr.flash = Math.max(0, lr.flash - dt * 3.5);
  }
  layout.kickback.flash = Math.max(0, layout.kickback.flash - dt * 3.6);
  layout.kickback.cooldown = Math.max(0, layout.kickback.cooldown - dt);
  layout.vaultScoop.flash = Math.max(0, layout.vaultScoop.flash - dt * 3.2);
  layout.vaultScoop.cooldown = Math.max(0, layout.vaultScoop.cooldown - dt);
  layout.solarRamp.glow = Math.max(0, layout.solarRamp.glow - dt * 1.4);

  // Update whirling spinner inertia and tick events
  const sp = layout.spinner;
  sp.cooldown = Math.max(0, sp.cooldown - dt);
  sp.flash = Math.max(0, sp.flash - dt * 4.0);
  if (Math.abs(sp.angularVelocity) > 0.4) {
    const deltaAngle = sp.angularVelocity * dt;
    sp.angle += deltaAngle;
    sp.spinAccumulator += Math.abs(deltaAngle);
    while (sp.spinAccumulator >= Math.PI) {
      sp.spinAccumulator -= Math.PI;
      events.push({ type: 'spinner_tick', x: sp.x, y: sp.y, speed: Math.abs(sp.angularVelocity) });
    }
    sp.angularVelocity *= Math.pow(0.28, dt);
  } else {
    sp.angularVelocity = 0;
  }

  // Handle Vault Scoop ball capture hold & pneumatic eject
  const scoop = layout.vaultScoop;
  if (scoop.capturedBall) {
    scoop.holdTimer -= dt;
    scoop.capturedBall.x = scoop.x;
    scoop.capturedBall.y = scoop.y;
    scoop.capturedBall.vx = 0;
    scoop.capturedBall.vy = 0;
    if (scoop.holdTimer <= 0) {
      const released = scoop.capturedBall;
      scoop.capturedBall = null;
      released.captured = false;
      scoop.cooldown = 1.1;
      scoop.flash = 1.0;
      const ejectAngle = Math.PI * 0.66 + (Math.random() - 0.5) * 0.14;
      released.x = scoop.x + Math.cos(ejectAngle) * 18;
      released.y = scoop.y + Math.sin(ejectAngle) * 18;
      released.vx = Math.cos(ejectAngle) * 560;
      released.vy = Math.sin(ejectAngle) * 560;
      events.push({ type: 'vault_eject', x: scoop.x, y: scoop.y, ball: released });
    }
  }

  // Sub-stepped rigid-body integration
  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Update articulated flippers
    for (const flipper of layout.flippers) {
      flipper.prevAngle = flipper.angle;
      const active =
        !isTilted &&
        ((flipper.side === 'left' && inputState.leftFlipper) ||
          (flipper.side === 'right' && inputState.rightFlipper));
      flipper.pressed = active;
      const target = active ? flipper.activeAngle : flipper.restAngle;
      const diff = target - flipper.angle;
      const maxDelta = (active ? flipper.upSpeed : flipper.downSpeed) * subDt;
      if (Math.abs(diff) <= maxDelta) {
        flipper.angle = target;
      } else {
        flipper.angle += Math.sign(diff) * maxDelta;
      }
      flipper.angularVelocity = (flipper.angle - flipper.prevAngle) / subDt;
    }

    // 2. Step each active ball
    for (const ball of balls) {
      if (ball.captured) continue;

      if (ball.layer === 1) {
        updateRampBall(ball, layout, subDt, events);
        continue;
      }

      // Gravity and light aerodynamic drag
      ball.vy += GRAVITY * subDt;
      ball.vx *= AIR_DRAG;
      ball.vy *= AIR_DRAG;
      clampSpeed(ball);

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Track whether ball is seated in the right plunger lane
      ball.inShooterLane = ball.x > 562 && ball.y > 220;

      // Plunger floor support when ball rests on plunger head
      if (ball.inShooterLane) {
        const plungerHeadY = layout.plunger.restY + layout.plunger.pull - ball.radius;
        if (ball.y > plungerHeadY) {
          ball.y = plungerHeadY;
          if (ball.vy > 0) ball.vy = -ball.vy * 0.15;
          ball.vx *= 0.85;
        }
      }

      // Static walls
      for (const wall of layout.walls) {
        const hit = resolveSegmentCollision(ball, wall);
        if (hit && hit.impactSpeed > 220 && step === 0) {
          events.push({ type: 'wall_hit', x: ball.x, y: ball.y, speed: hit.impactSpeed });
        }
      }

      // One-way shooter exit gate
      for (const gate of layout.oneWayGates) {
        const movingAllowed = ball.vx * gate.allowNx + ball.vy * gate.allowNy > 0;
        if (!movingAllowed && ball.x < gate.x1) {
          resolveSegmentCollision(ball, { ...gate, restitution: 0.45 });
        }
      }

      // Solid brass corner posts
      for (const post of layout.posts) {
        resolveCircleCollision(ball, post.x, post.y, post.radius, 0.65);
      }

      // Active rubber slingshots
      for (const sling of layout.slingshots) {
        const hit = resolveSegmentCollision(ball, { ...sling, restitution: 0.72 });
        if (hit) {
          const hitActiveFace = hit.nx * sling.kickNx + hit.ny * sling.kickNy > 0.35;
          if (hitActiveFace && !isTilted) {
            ball.vx = sling.kickNx * sling.kickSpeed + (Math.random() - 0.5) * 65;
            ball.vy = sling.kickNy * sling.kickSpeed;
            sling.flash = 1.0;
            events.push({ type: 'slingshot', id: sling.id, x: hit.point.x, y: hit.point.y });
          }
        }
      }

      // Forged-brass pop bumpers
      for (const bumper of layout.bumpers) {
        const kick = isTilted ? 0 : bumper.kickSpeed;
        const hit = resolveCircleCollision(ball, bumper.x, bumper.y, bumper.radius, 0.85, kick);
        if (hit && !isTilted) {
          bumper.flash = 1.0;
          bumper.pulse = 1.0;
          events.push({
            type: 'bumper',
            bumper,
            x: bumper.x + hit.nx * bumper.radius,
            y: bumper.y + hit.ny * bumper.radius,
          });
        }
      }

      // Mid-left A-R-C drop targets (solid while raised)
      for (const target of layout.dropTargets) {
        if (target.dropped) continue;
        const hit = resolveSegmentCollision(ball, { ...target, restitution: 0.64 });
        if (hit) {
          target.dropped = true;
          target.flash = 1.0;
          events.push({
            type: 'drop_target',
            target,
            x: (target.x1 + target.x2) * 0.5,
            y: (target.y1 + target.y2) * 0.5,
          });
        }
      }

      // Articulated flippers
      for (const flipper of layout.flippers) {
        const hit = resolveFlipperCollision(ball, flipper);
        if (hit && hit.isSwingingUp) {
          events.push({ type: 'flipper_strike', x: hit.point.x, y: hit.point.y, speed: hit.impactSpeed });
        }
      }

      // Top S-U-N rollover sensors
      for (let i = 0; i < layout.rollovers.length; i++) {
        const ro = layout.rollovers[i];
        if (ro.cooldown > 0) continue;
        const d = Math.hypot(ball.x - ro.x, ball.y - ro.y);
        if (d < ro.radius + ball.radius * 0.45) {
          ro.cooldown = 0.55;
          events.push({ type: 'rollover_top', index: i, rollover: ro, x: ro.x, y: ro.y });
        }
      }

      // Lower inlane / outlane rollover sensors
      for (const lr of layout.lowerRollovers) {
        if (lr.cooldown > 0) continue;
        const d = Math.hypot(ball.x - lr.x, ball.y - lr.y);
        if (d < lr.radius + ball.radius * 0.4) {
          lr.cooldown = 0.7;
          lr.flash = 1.0;
          events.push({ type: 'rollover_lower', rollover: lr, x: lr.x, y: lr.y });
        }
      }

      // Left outlane automatic electromagnetic Kickback
      const kb = layout.kickback;
      if (kb.armed && kb.cooldown <= 0 && !isTilted) {
        const d = Math.hypot(ball.x - kb.x, ball.y - kb.y);
        if (d < kb.radius + ball.radius * 0.4 && ball.vy > 40) {
          ball.vy = -1080;
          ball.vx = 18;
          kb.armed = false;
          kb.flash = 1.0;
          kb.cooldown = 1.2;
          events.push({ type: 'kickback_fire', x: kb.x, y: kb.y });
        }
      }

      // Right-lane whirling Turbine Spinner
      if (sp.cooldown <= 0) {
        if (
          Math.abs(ball.x - sp.x) < sp.width * 0.52 &&
          Math.abs(ball.y - sp.y) < 12 &&
          Math.abs(ball.vy) > 130
        ) {
          sp.angularVelocity = Math.min(48, Math.max(12, Math.abs(ball.vy) * 0.044)) * Math.sign(-ball.vy);
          sp.cooldown = 0.24;
          sp.flash = 1.0;
          events.push({ type: 'spinner_hit', x: sp.x, y: sp.y, speed: Math.abs(ball.vy) });
        }
      }

      // Upper-right Forge Vault scoop capture
      if (!scoop.capturedBall && scoop.cooldown <= 0 && !isTilted) {
        const d = Math.hypot(ball.x - scoop.x, ball.y - scoop.y);
        if (d < scoop.radius + 2 && Math.hypot(ball.vx, ball.vy) < 880) {
          ball.captured = true;
          ball.vx = 0;
          ball.vy = 0;
          ball.x = scoop.x;
          ball.y = scoop.y;
          scoop.capturedBall = ball;
          scoop.holdTimer = 0.72;
          scoop.flash = 1.0;
          events.push({ type: 'vault_capture', x: scoop.x, y: scoop.y, ball });
          continue;
        }
      }

      // Elevated Solar Ramp entry gate
      const ramp = layout.solarRamp;
      const distToRamp = Math.hypot(ball.x - ramp.entryX, ball.y - ramp.entryY);
      if (distToRamp < ramp.entryRadius && ball.vy < -ramp.minEntrySpeed) {
        const entrySample = sampleSplineAtDistance(ramp.spline, 0);
        const alongRamp = ball.vx * entrySample.tx + ball.vy * entrySample.ty;
        if (alongRamp > ramp.minEntrySpeed * 0.78) {
          ball.layer = 1;
          ball.rampDist = 8;
          ball.rampSpeed = Math.max(460, alongRamp * 1.08);
          ball.rampScoredApex = false;
          ramp.glow = 0.85;
          events.push({ type: 'ramp_enter', x: ramp.entryX, y: ramp.entryY, ball });
          continue;
        }
      }

      // Soft outer safety bounds
      ball.x = Math.max(32 + ball.radius, Math.min(608 - ball.radius, ball.x));
      if (ball.y < 24 + ball.radius) {
        ball.y = 24 + ball.radius;
        if (ball.vy < 0) ball.vy = -ball.vy * 0.5;
      }
    }

    // 3. Ball-to-ball elastic collisions during Multiball
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i];
        const b = balls[j];
        if (a.captured || b.captured || a.layer !== b.layer) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const jImp = -0.92 * vn;
            a.vx -= jImp * nx;
            a.vy -= jImp * ny;
            b.vx += jImp * nx;
            b.vy += jImp * ny;
            events.push({ type: 'ball_clack', x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
          }
        }
      }
    }
  }

  // Record velocity-scaled motion trails and detect drains
  const drainedBalls = [];
  for (let i = balls.length - 1; i >= 0; i--) {
    const ball = balls[i];
    if (!ball.captured) {
      ball.trail.unshift({ x: ball.x, y: ball.y, layer: ball.layer });
      if (ball.trail.length > 10) ball.trail.pop();
    }
    if (ball.y > DRAIN_Y && !ball.inShooterLane && ball.layer === 0) {
      drainedBalls.push(ball);
      balls.splice(i, 1);
    }
  }

  for (const drained of drainedBalls) {
    events.push({ type: 'ball_drain', ball: drained, x: drained.x, y: TABLE_HEIGHT - 12 });
  }

  return events;
}

function launchBallFromPlunger(world, powerRatio) {
  const { balls } = world;
  const clamped = Math.max(0.28, Math.min(1.0, powerRatio));
  let launched = false;
  for (const ball of balls) {
    if (ball.inShooterLane && ball.y > 540) {
      // Calibrated velocity window: 1060..1490 sweeps cleanly over top arch into S-U-N lanes
      const launchSpeed = 1060 + clamped * 430 + (Math.random() - 0.5) * 14;
      ball.vy = -launchSpeed;
      ball.vx = -6;
      launched = true;
    }
  }
  return launched;
}

function applyTableNudge(world, dirX, dirY) {
  for (const ball of world.balls) {
    if (ball.captured || ball.inShooterLane || ball.layer !== 0) continue;
    ball.vx += dirX * 155;
    ball.vy += dirY * 140;
    clampSpeed(ball);
  }
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.physics = {
  createBall,
  stepPhysics,
  launchBallFromPlunger,
  applyTableNudge,
};
