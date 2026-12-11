// Pinball rules engine for Astral Foundry:
// S-U-N rollover multiplier with flipper lane-change, A-R-C drop-target bank,
// Solar Ramp combo chains, Forge Vault 3-ball Solar Eclipse Multiball,
// Skill Shot, Ball Save shield, Kickback re-arming, and Tilt warnings.

// Depends on physics.js loaded prior to rules.js via globalThis.AstralFoundry.physics.

const STORAGE_KEY = 'astral_foundry_high_score_v1';
const MULTIPLIER_STEPS = [1, 2, 3, 4, 6, 8];

function loadSavedHighScore() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 85000;
  } catch {
    return 85000;
  }
}

function persistHighScore(value) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage quota or sandbox restrictions
  }
}

function createRulesState() {
  return {
    phase: 'title', // title | playing | paused | gameover
    score: 0,
    highScore: loadSavedHighScore(),
    ballNumber: 1,
    totalBalls: 3,
    bonusPoints: 0,
    multiplierIndex: 0,
    multiplier: 1,

    skillShotArmed: false,
    skillShotLane: 1,
    skillShotCycleTimer: 0,

    lockLit: false,
    vaultLocks: 0,
    multiballActive: false,
    multiballCount: 0,
    jackpotLit: false,
    superJackpotLit: false,

    rampCombo: 0,
    maxCombo: 0,
    rampsCompleted: 0,
    rampComboTimer: 0,

    ballSaveTimer: 0,
    nudgeWarnings: 0,
    nudgeDecayTimer: 0,
    tilted: false,

    screenShake: 0,
    flashBanner: 0,
    elapsed: 0,

    dmdTitle: 'ASTRAL FOUNDRY',
    dmdSub: 'READY FOR LAUNCH',
    dmdPriorityTimer: 0,

    particles: [],
    floatingTexts: [],
    shockwaves: [],
  };
}

function setDmdMessage(rules, title, sub = '', duration = 2.4) {
  rules.dmdTitle = title;
  rules.dmdSub = sub;
  rules.dmdPriorityTimer = duration;
}

function spawnParticles(rules, x, y, color, count = 14, speed = 220) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const mag = speed * (0.35 + Math.random() * 0.85);
    rules.particles.push({
      x,
      y,
      vx: Math.cos(angle) * mag,
      vy: Math.sin(angle) * mag,
      life: 0.35 + Math.random() * 0.38,
      maxLife: 0.72,
      size: 2 + Math.random() * 3.2,
      color,
    });
  }
}

function spawnShockwave(rules, x, y, color, maxRadius = 62) {
  rules.shockwaves.push({
    x,
    y,
    radius: 14,
    maxRadius,
    color,
    life: 0.34,
    maxLife: 0.34,
  });
}

function spawnFloatingText(rules, x, y, text, color = '#ffe599', size = 16) {
  rules.floatingTexts.push({
    x,
    y,
    vy: -54,
    text,
    color,
    size,
    life: 1.05,
    maxLife: 1.05,
  });
}

function addScore(rules, basePoints, x = null, y = null, label = null, color = '#ffe599') {
  const awarded = Math.round(basePoints * rules.multiplier);
  rules.score += awarded;
  if (rules.score > rules.highScore) {
    rules.highScore = rules.score;
    persistHighScore(rules.highScore);
  }
  if (x !== null && y !== null) {
    const text = label ? `${label} +${awarded.toLocaleString('en-US')}` : `+${awarded.toLocaleString('en-US')}`;
    spawnFloatingText(rules, x, y, text, color, label ? 15 : 13);
  }
  return awarded;
}

function startNewGame(world, rules, audio) {
  rules.phase = 'playing';
  rules.score = 0;
  rules.ballNumber = 1;
  rules.bonusPoints = 0;
  rules.multiplierIndex = 0;
  rules.multiplier = MULTIPLIER_STEPS[0];
  rules.lockLit = true;
  rules.vaultLocks = 0;
  rules.multiballActive = false;
  rules.multiballCount = 0;
  rules.jackpotLit = false;
  rules.superJackpotLit = false;
  rules.rampCombo = 0;
  rules.maxCombo = 0;
  rules.rampsCompleted = 0;
  rules.rampComboTimer = 0;
  rules.nudgeWarnings = 0;
  rules.tilted = false;
  rules.particles.length = 0;
  rules.floatingTexts.length = 0;
  rules.shockwaves.length = 0;

  resetTableFeatures(world.layout, true);
  serveNewBall(world, rules);
  setDmdMessage(rules, 'BALL 1 · READY', 'PULL PLUNGER FOR SKILL SHOT', 3.0);
  if (audio) audio.playStartChime();
}

function resetTableFeatures(layout, resetAll = false) {
  for (const r of layout.rollovers) {
    r.lit = false;
    r.cooldown = 0;
  }
  for (const d of layout.dropTargets) {
    d.dropped = false;
    d.flash = 0;
  }
  layout.kickback.armed = true;
  layout.vaultScoop.capturedBall = null;
  layout.vaultScoop.holdTimer = 0;
  layout.vaultScoop.cooldown = 0;
  if (resetAll) {
    layout.spinner.angularVelocity = 0;
    layout.solarRamp.glow = 0;
  }
}

function serveNewBall(world, rules) {
  world.balls.length = 0;
  world.balls.push(createBall(world.layout.plunger.laneX, world.layout.plunger.restY - world.layout.ballRadius));
  rules.skillShotArmed = true;
  rules.skillShotLane = 1;
  rules.ballSaveTimer = 0; // Starts when ball enters playfield
  rules.nudgeWarnings = 0;
  rules.tilted = false;
  rules.bonusPoints = 0;
  rules.rampCombo = 0;
  rules.rampComboTimer = 0;
  world.layout.plunger.pull = 0;
  world.layout.plunger.charging = false;
  syncPlayfieldInserts(world.layout, rules);
}

function rotateSunLanes(layout, direction) {
  const states = layout.rollovers.map((r) => r.lit);
  if (direction > 0) {
    layout.rollovers[0].lit = states[2];
    layout.rollovers[1].lit = states[0];
    layout.rollovers[2].lit = states[1];
  } else {
    layout.rollovers[0].lit = states[1];
    layout.rollovers[1].lit = states[2];
    layout.rollovers[2].lit = states[0];
  }
}

function triggerMultiball(world, rules, audio) {
  rules.multiballActive = true;
  rules.multiballCount += 1;
  rules.vaultLocks = 0;
  rules.jackpotLit = true;
  rules.superJackpotLit = false;
  rules.ballSaveTimer = 15.0;
  rules.screenShake = 10;
  rules.flashBanner = 1.0;

  setDmdMessage(rules, 'SOLAR ECLIPSE!', '3-BALL MULTIBALL · SHOOT RAMP', 4.5);
  spawnShockwave(rules, world.layout.vaultScoop.x, world.layout.vaultScoop.y, '#ff9d2e', 130);
  spawnParticles(rules, world.layout.vaultScoop.x, world.layout.vaultScoop.y, '#ffd27a', 32, 340);

  // Release extra balls smoothly from upper-left orbit and vault scoop
  const spawnSpecs = [
    { x: 108, y: 170, vx: 210, vy: 280 },
    { x: 432, y: 244, vx: -280, vy: 360 },
  ];
  for (const spec of spawnSpecs) {
    if (world.balls.length >= 3) break;
    world.balls.push(createBall(spec.x, spec.y, spec.vx, spec.vy));
  }
  if (audio) audio.playMultiballFanfare();
}

function registerNudge(rules, audio) {
  if (rules.tilted || rules.phase !== 'playing') return false;
  rules.nudgeWarnings += 1;
  rules.nudgeDecayTimer = 4.2;
  rules.screenShake = Math.max(rules.screenShake, 5.5);

  if (rules.nudgeWarnings >= 3) {
    rules.tilted = true;
    rules.bonusPoints = 0;
    setDmdMessage(rules, 'TILT!', 'FLIPPERS LOCKED FOR THIS BALL', 3.5);
    if (audio) audio.playTiltAlarm();
    return false;
  }

  const label = rules.nudgeWarnings === 1 ? 'DANGER!' : 'DOUBLE DANGER!';
  setDmdMessage(rules, label, 'EASY ON THE CABINET', 1.6);
  if (audio) audio.playNudgeThump();
  return true;
}

function syncPlayfieldInserts(layout, rules) {
  for (const ins of layout.inserts) {
    if (ins.id === 'arrow-ramp') {
      ins.lit = true;
      ins.pulse = rules.jackpotLit || rules.rampCombo > 0;
      ins.color = rules.jackpotLit ? '#ffe169' : '#ff9d2e';
    } else if (ins.id === 'arrow-vault') {
      ins.lit = rules.lockLit || rules.superJackpotLit;
      ins.pulse = rules.lockLit || rules.superJackpotLit;
      ins.color = rules.superJackpotLit ? '#ff4b6b' : '#3ee4ff';
    } else if (ins.id === 'arrow-targets') {
      ins.lit = layout.dropTargets.some((t) => !t.dropped);
      ins.pulse = !rules.lockLit;
    } else if (ins.id === 'arrow-spinner') {
      ins.lit = true;
      ins.pulse = Math.abs(layout.spinner.angularVelocity) > 4;
    } else if (ins.id === 'arrow-orbit') {
      ins.lit = rules.skillShotArmed || rules.multiballActive;
      ins.pulse = rules.skillShotArmed;
    }
  }
}

function updateRules(world, rules, dt, events, audio) {
  rules.elapsed += dt;
  rules.screenShake = Math.max(0, rules.screenShake - dt * 26);
  rules.flashBanner = Math.max(0, rules.flashBanner - dt * 1.4);

  if (rules.dmdPriorityTimer > 0) {
    rules.dmdPriorityTimer = Math.max(0, rules.dmdPriorityTimer - dt);
  }

  // Cycle golden Skill Shot lane while ball sits in plunger lane
  const anyInPlayfield = world.balls.some((b) => !b.inShooterLane);
  if (anyInPlayfield && rules.ballSaveTimer === 0 && rules.skillShotArmed) {
    // Ball just entered playfield — activate 12s Ball Save shield
    rules.ballSaveTimer = 12.0;
  }

  if (rules.skillShotArmed) {
    rules.skillShotCycleTimer += dt;
    if (rules.skillShotCycleTimer >= 0.85) {
      rules.skillShotCycleTimer = 0;
      rules.skillShotLane = (rules.skillShotLane + 1) % world.layout.rollovers.length;
    }
  }

  if (rules.ballSaveTimer > 0 && anyInPlayfield) {
    rules.ballSaveTimer = Math.max(0, rules.ballSaveTimer - dt);
  }

  if (rules.rampComboTimer > 0) {
    rules.rampComboTimer -= dt;
    if (rules.rampComboTimer <= 0) {
      rules.rampCombo = 0;
      rules.rampComboTimer = 0;
    }
  }

  if (rules.nudgeWarnings > 0 && !rules.tilted) {
    rules.nudgeDecayTimer -= dt;
    if (rules.nudgeDecayTimer <= 0) {
      rules.nudgeWarnings = Math.max(0, rules.nudgeWarnings - 1);
      rules.nudgeDecayTimer = 3.5;
    }
  }

  // Step visual particles, shockwaves, and floating popups
  for (let i = rules.particles.length - 1; i >= 0; i--) {
    const p = rules.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    p.life -= dt;
    if (p.life <= 0) rules.particles.splice(i, 1);
  }

  for (let i = rules.shockwaves.length - 1; i >= 0; i--) {
    const sw = rules.shockwaves[i];
    sw.life -= dt;
    const progress = 1 - Math.max(0, sw.life / sw.maxLife);
    sw.radius = 14 + (sw.maxRadius - 14) * progress;
    if (sw.life <= 0) rules.shockwaves.splice(i, 1);
  }

  for (let i = rules.floatingTexts.length - 1; i >= 0; i--) {
    const ft = rules.floatingTexts[i];
    ft.y += ft.vy * dt;
    ft.vy *= Math.pow(0.25, dt);
    ft.life -= dt;
    if (ft.life <= 0) rules.floatingTexts.splice(i, 1);
  }

  if (rules.phase !== 'playing') {
    syncPlayfieldInserts(world.layout, rules);
    return;
  }

  // Process physics events
  for (const ev of events) {
    switch (ev.type) {
      case 'bumper': {
        rules.skillShotArmed = false;
        rules.bonusPoints += 250;
        rules.screenShake = Math.max(rules.screenShake, 3.2);
        addScore(rules, ev.bumper.basePoints, ev.x, ev.y - 12, null, ev.bumper.accent);
        spawnParticles(rules, ev.x, ev.y, ev.bumper.accent, 11, 210);
        spawnShockwave(rules, ev.bumper.x, ev.bumper.y, ev.bumper.accent, 54);
        if (audio) audio.playBumperHit(ev.bumper.id);
        break;
      }

      case 'slingshot': {
        rules.skillShotArmed = false;
        rules.bonusPoints += 150;
        rules.screenShake = Math.max(rules.screenShake, 2.4);
        addScore(rules, 350, ev.x, ev.y - 10, null, '#3ee4ff');
        spawnParticles(rules, ev.x, ev.y, '#3ee4ff', 9, 190);
        if (audio) audio.playSlingshotKick();
        break;
      }

      case 'flipper_strike': {
        if (ev.speed > 260) {
          spawnParticles(rules, ev.x, ev.y, '#ffe9b3', 5, 110);
        }
        break;
      }

      case 'rollover_top': {
        const ro = ev.rollover;
        const wasSkill = rules.skillShotArmed && ev.index === rules.skillShotLane;
        rules.skillShotArmed = false;
        ro.lit = true;
        rules.bonusPoints += 500;

        if (wasSkill) {
          addScore(rules, 15000, ev.x, ev.y + 12, 'SKILL SHOT', '#fff099');
          setDmdMessage(rules, 'SKILL SHOT!', `+${(15000 * rules.multiplier).toLocaleString('en-US')} PTS`, 2.6);
          spawnParticles(rules, ev.x, ev.y, '#ffe169', 22, 260);
          spawnShockwave(rules, ev.x, ev.y, '#ffe169', 72);
          if (audio) audio.playSkillShot();
        } else {
          addScore(rules, 1200, ev.x, ev.y, `LANE ${ro.letter}`, '#f4cf7a');
          spawnParticles(rules, ev.x, ev.y, '#f4cf7a', 8, 150);
          if (audio) audio.playRolloverChime(ev.index);
        }

        if (world.layout.rollovers.every((lane) => lane.lit)) {
          for (const lane of world.layout.rollovers) lane.lit = false;
          if (rules.multiplierIndex < MULTIPLIER_STEPS.length - 1) {
            rules.multiplierIndex += 1;
            rules.multiplier = MULTIPLIER_STEPS[rules.multiplierIndex];
          }
          addScore(rules, 5000, 304, 152, `${rules.multiplier}× MULTIPLIER!`, '#ffd26b');
          setDmdMessage(rules, `BONUS ${rules.multiplier}×!`, 'S·U·N LANES COMPLETED', 2.4);
          spawnShockwave(rules, 304, 114, '#ffd26b', 95);
          if (audio) audio.playBankClear();
        }
        break;
      }

      case 'rollover_lower': {
        rules.bonusPoints += 200;
        addScore(rules, 400, ev.x, ev.y - 8, null, '#a8e6cf');
        if (audio) audio.playRolloverChime(2);
        break;
      }

      case 'drop_target': {
        rules.skillShotArmed = false;
        rules.bonusPoints += 600;
        addScore(rules, 2000, ev.x + 28, ev.y, `TARGET ${ev.target.letter}`, '#38e59d');
        spawnParticles(rules, ev.x, ev.y, '#38e59d', 12, 185);
        if (audio) audio.playDropTarget();

        if (world.layout.dropTargets.every((t) => t.dropped)) {
          rules.lockLit = true;
          world.layout.kickback.armed = true;
          addScore(rules, 10000, 128, 396, 'A·R·C BANK CLEAR!', '#6bffbf');
          setDmdMessage(rules, 'A·R·C CLEARED!', 'VAULT LOCK & KICKBACK LIT', 2.8);
          spawnShockwave(rules, 80, 395, '#38e59d', 88);
          if (audio) audio.playBankClear();
          // Raise bank back up after brief celebration
          setTimeout(() => {
            for (const t of world.layout.dropTargets) t.dropped = false;
          }, 900);
        }
        break;
      }

      case 'spinner_hit': {
        rules.skillShotArmed = false;
        spawnParticles(rules, ev.x, ev.y, '#ff5274', 8, 140);
        break;
      }

      case 'spinner_tick': {
        rules.bonusPoints += 80;
        addScore(rules, 250);
        if (audio) audio.playSpinnerTick(ev.speed);
        break;
      }

      case 'kickback_fire': {
        rules.screenShake = Math.max(rules.screenShake, 5.0);
        addScore(rules, 2500, ev.x + 36, ev.y - 24, 'KICKBACK SAVE!', '#ff9d2e');
        setDmdMessage(rules, 'KICKBACK SAVE!', 'CLEAR A·R·C TO RE-ARM', 2.0);
        spawnParticles(rules, ev.x, ev.y, '#ff9d2e', 18, 260);
        spawnShockwave(rules, ev.x, ev.y, '#ff9d2e', 64);
        if (audio) audio.playKickback();
        break;
      }

      case 'ramp_enter': {
        rules.skillShotArmed = false;
        spawnParticles(rules, ev.x, ev.y, '#ffb84d', 14, 180);
        if (audio) audio.playRampAscent();
        break;
      }

      case 'ramp_complete': {
        rules.rampsCompleted += 1;
        rules.rampCombo = Math.min(8, rules.rampCombo + 1);
        rules.maxCombo = Math.max(rules.maxCombo, rules.rampCombo);
        rules.rampComboTimer = 8.5;
        rules.bonusPoints += 1500;
        rules.screenShake = Math.max(rules.screenShake, 4.5);

        if (rules.multiballActive && rules.jackpotLit) {
          rules.superJackpotLit = true;
          addScore(rules, 50000, ev.x, ev.y + 18, 'SOLAR JACKPOT!', '#fff08a');
          setDmdMessage(rules, 'SOLAR JACKPOT!', 'SHOOT VAULT FOR SUPER!', 3.2);
          spawnParticles(rules, ev.x, ev.y, '#ffe66d', 28, 300);
          spawnShockwave(rules, ev.x, ev.y, '#ffe66d', 110);
          if (audio) audio.playJackpot();
        } else {
          const rampBase = 8000 * rules.rampCombo;
          addScore(rules, rampBase, ev.x, ev.y + 18, `RAMP COMBO ${rules.rampCombo}×`, '#ffba49');
          setDmdMessage(
            rules,
            `SOLAR RAMP ${rules.rampCombo}×`,
            `+${(rampBase * rules.multiplier).toLocaleString('en-US')} PTS · CHAIN AGAIN!`,
            2.4
          );
          spawnParticles(rules, ev.x, ev.y, '#ffba49', 18, 240);
          spawnShockwave(rules, ev.x, ev.y, '#ffba49', 78);
          if (audio) audio.playRampComplete(rules.rampCombo);
        }
        break;
      }

      case 'vault_capture': {
        rules.skillShotArmed = false;
        rules.bonusPoints += 1200;
        spawnParticles(rules, ev.x, ev.y, '#3ee4ff', 18, 220);
        spawnShockwave(rules, ev.x, ev.y, '#3ee4ff', 72);
        if (audio) audio.playVaultCapture();

        if (rules.multiballActive && rules.superJackpotLit) {
          rules.superJackpotLit = false;
          addScore(rules, 120000, ev.x, ev.y - 16, 'SUPER JACKPOT!', '#ff6b8b');
          setDmdMessage(rules, 'SUPER JACKPOT!!', '+120,000 × MULTIPLIER', 3.4);
          spawnShockwave(rules, ev.x, ev.y, '#ff5274', 125);
          if (audio) audio.playJackpot();
        } else if (!rules.multiballActive && rules.lockLit) {
          rules.vaultLocks += 1;
          if (rules.vaultLocks >= 3) {
            triggerMultiball(world, rules, audio);
          } else {
            addScore(rules, 10000, ev.x, ev.y - 14, `BALL LOCK ${rules.vaultLocks}/3`, '#5ef2ff');
            setDmdMessage(
              rules,
              `VAULT LOCK ${rules.vaultLocks} / 3`,
              `${3 - rules.vaultLocks} MORE FOR MULTIBALL`,
              2.6
            );
          }
        } else {
          addScore(rules, 4500, ev.x, ev.y - 14, 'VAULT BONUS', '#3ee4ff');
          setDmdMessage(rules, 'FORGE VAULT', 'CLEAR A·R·C TO LIGHT LOCK', 1.9);
        }
        break;
      }

      case 'vault_eject': {
        spawnParticles(rules, ev.x, ev.y, '#72f3ff', 10, 180);
        if (audio) audio.playVaultEject();
        break;
      }

      case 'ball_drain': {
        // If Multiball still has >= 1 ball in play, continue smoothly
        if (world.balls.length > 0) {
          if (world.balls.length === 1 && rules.multiballActive) {
            rules.multiballActive = false;
            rules.jackpotLit = false;
            rules.superJackpotLit = false;
            rules.lockLit = true;
            setDmdMessage(rules, 'ECLIPSE ENDED', 'LOCK 3 AGAIN FOR MULTIBALL', 2.2);
          }
          break;
        }

        // Ball Save Shield rescues early drains!
        if (rules.ballSaveTimer > 0 && !rules.tilted) {
          world.balls.push(createBall(436, 232, -260, 290));
          rules.ballSaveTimer = Math.min(rules.ballSaveTimer, 2.0);
          setDmdMessage(rules, 'BALL SAVED!', 'SHIELD RELAUNCHED BALL', 2.4);
          spawnShockwave(rules, 297, 744, '#ffae38', 95);
          if (audio) audio.playSkillShot();
          break;
        }

        // End of ball: award end-of-ball bonus tally
        const bonusTotal = rules.tilted ? 0 : rules.bonusPoints * rules.multiplier;
        if (bonusTotal > 0) {
          rules.score += bonusTotal;
          if (rules.score > rules.highScore) {
            rules.highScore = rules.score;
            persistHighScore(rules.highScore);
          }
        }
        if (audio) audio.playBallDrain();

        if (rules.ballNumber < rules.totalBalls) {
          rules.ballNumber += 1;
          rules.multiplierIndex = 0;
          rules.multiplier = MULTIPLIER_STEPS[0];
          rules.multiballActive = false;
          rules.jackpotLit = false;
          rules.superJackpotLit = false;
          resetTableFeatures(world.layout, false);
          serveNewBall(world, rules);
          setDmdMessage(
            rules,
            `BALL ${rules.ballNumber} · READY`,
            bonusTotal > 0 ? `BONUS +${bonusTotal.toLocaleString('en-US')}` : 'PULL PLUNGER TO LAUNCH',
            3.0
          );
        } else {
          rules.phase = 'gameover';
          setDmdMessage(rules, 'GAME OVER', `FINAL ${rules.score.toLocaleString('en-US')}`, 99);
        }
        break;
      }

      default:
        break;
    }
  }

  syncPlayfieldInserts(world.layout, rules);
}

function getPlayerRank(score) {
  if (score >= 450000) return 'GRAND SOLAR ARCHITECT';
  if (score >= 250000) return 'MASTER ARTIFICER';
  if (score >= 120000) return 'CELESTIAL FORGEMASTER';
  if (score >= 50000) return 'FOUNDRY JOURNEYMAN';
  return 'APPRENTICE LAUNCHER';
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.rules = {
  createRulesState,
  setDmdMessage,
  spawnParticles,
  spawnShockwave,
  spawnFloatingText,
  addScore,
  startNewGame,
  resetTableFeatures,
  serveNewBall,
  rotateSunLanes,
  triggerMultiball,
  registerNudge,
  syncPlayfieldInserts,
  updateRules,
  getPlayerRank,
};
