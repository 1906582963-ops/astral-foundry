// Cabinet HUD & Amber Plasma Dot-Matrix Display (DMD) controller for Astral Foundry.

// Depends on rules.js loaded prior to hud.js via globalThis.AstralFoundry.rules.

class CabinetHud {
  constructor() {
    this.elScore = document.getElementById('hud-score');
    this.elBest = document.getElementById('hud-best');
    this.elBall = document.getElementById('hud-ball');
    this.elBonus = document.getElementById('hud-bonus');
    this.elMult = document.getElementById('hud-multiplier');
    this.elModeName = document.getElementById('hud-mode-name');
    this.elModeSub = document.getElementById('hud-mode-sub');
    this.elCombo = document.getElementById('hud-combo');
    this.elRamps = document.getElementById('hud-ramps');
    this.elSpinner = document.getElementById('hud-spinner');
    this.elPlungerPct = document.getElementById('hud-plunger-pct');
    this.elPlungerFill = document.getElementById('hud-plunger-fill');

    this.laneLamps = [...document.querySelectorAll('#hud-sun-lanes .lane-lamp')];
    this.lockOrbs = [...document.querySelectorAll('#hud-locks .vault-orb')];

    this.lampBallSave = document.getElementById('lamp-ball-save');
    this.lampKickback = document.getElementById('lamp-kickback');
    this.lampJackpot = document.getElementById('lamp-jackpot');
    this.lampTilt = document.getElementById('lamp-tilt');

    this.objRamp = document.getElementById('obj-ramp');
    this.objVault = document.getElementById('obj-vault');
    this.objTargets = document.getElementById('obj-targets');
    this.objSpinner = document.getElementById('obj-spinner');

    this.overlayTitle = document.getElementById('overlay-title');
    this.overlayPause = document.getElementById('overlay-pause');
    this.overlayGameOver = document.getElementById('overlay-gameover');

    this.elGameOverRank = document.getElementById('gameover-rank');
    this.elGameOverScore = document.getElementById('gameover-score');
    this.elGameOverBest = document.getElementById('gameover-best');
    this.elGameOverRamps = document.getElementById('gameover-ramps');
    this.elGameOverCombo = document.getElementById('gameover-combo');
    this.elGameOverMultiballs = document.getElementById('gameover-multiballs');

    this.btnMute = document.getElementById('btn-mute');
    this.btnPause = document.getElementById('btn-pause');

    this.dmdCanvas = document.getElementById('dmd-canvas');
    this.dmdCtx = this.dmdCanvas.getContext('2d');
  }

  update(world, rules, muted) {
    const { layout } = world;

    this.elScore.textContent = rules.score.toLocaleString('en-US');
    this.elBest.textContent = rules.highScore.toLocaleString('en-US');
    this.elBall.textContent = `${rules.ballNumber} / ${rules.totalBalls}`;
    this.elBonus.textContent = (rules.bonusPoints * rules.multiplier).toLocaleString('en-US');
    this.elMult.textContent = `${rules.multiplier}×`;

    if (rules.multiballActive) {
      this.elModeName.textContent = 'SOLAR ECLIPSE';
      this.elModeName.classList.add('multiball-active');
      this.elModeSub.textContent = rules.superJackpotLit
        ? 'SUPER JACKPOT LIT AT VAULT!'
        : '3-Ball Multiball · Shoot Solar Ramp!';
    } else if (rules.lockLit) {
      this.elModeName.textContent = 'VAULT UNLOCKED';
      this.elModeName.classList.remove('multiball-active');
      this.elModeSub.textContent = `Shoot Upper-Right Vault (${rules.vaultLocks}/3 Locked)`;
    } else {
      this.elModeName.textContent = 'FORGE IGNITION';
      this.elModeName.classList.remove('multiball-active');
      this.elModeSub.textContent = 'Clear A·R·C Targets & Chain Ramps';
    }

    this.elCombo.textContent = `${rules.rampCombo}×`;
    this.elRamps.textContent = String(rules.rampsCompleted);
    const rpm = Math.round(Math.abs(layout.spinner.angularVelocity) * 28);
    this.elSpinner.textContent = String(rpm);

    // S-U-N lamps
    layout.rollovers.forEach((ro, idx) => {
      const active = ro.lit || (rules.skillShotArmed && rules.skillShotLane === idx);
      this.laneLamps[idx]?.classList.toggle('lit', active);
    });

    // Vault Lock orbs
    this.lockOrbs.forEach((orb, idx) => {
      orb.classList.toggle('lit', rules.multiballActive || idx < rules.vaultLocks);
    });

    // Status Badges
    this.lampBallSave.classList.toggle('active', rules.ballSaveTimer > 0);
    this.lampKickback.classList.toggle('emerald-on', layout.kickback.armed);
    this.lampJackpot.classList.toggle('active', rules.jackpotLit || rules.superJackpotLit);

    this.lampTilt.classList.toggle('danger-on', rules.nudgeWarnings > 0 || rules.tilted);
    this.lampTilt.lastChild.textContent = rules.tilted
      ? 'TILT LOCKED'
      : rules.nudgeWarnings > 0
        ? `WARN ${rules.nudgeWarnings}/3`
        : 'TILT CLEAR';

    // Target highlights
    this.objRamp.classList.toggle('lit', rules.jackpotLit || rules.rampCombo > 0);
    this.objVault.classList.toggle('lit', rules.lockLit || rules.superJackpotLit);
    this.objTargets.classList.toggle('lit', layout.dropTargets.some((t) => !t.dropped));
    this.objSpinner.classList.toggle('lit', rpm > 120);

    // Plunger power bar
    const pullPct = Math.round((layout.plunger.pull / layout.plunger.maxPull) * 100);
    const ballInShooter = world.balls.some((b) => b.inShooterLane);
    this.elPlungerFill.style.width = `${pullPct}%`;
    this.elPlungerPct.textContent = pullPct > 0 ? `${pullPct}%` : ballInShooter ? 'READY' : 'IN PLAY';

    // Overlays
    this.overlayTitle.classList.toggle('hidden', rules.phase !== 'title');
    this.overlayPause.classList.toggle('hidden', rules.phase !== 'paused');
    this.overlayGameOver.classList.toggle('hidden', rules.phase !== 'gameover');

    if (rules.phase === 'gameover') {
      this.elGameOverRank.textContent = getPlayerRank(rules.score);
      this.elGameOverScore.textContent = rules.score.toLocaleString('en-US');
      this.elGameOverBest.textContent = rules.highScore.toLocaleString('en-US');
      this.elGameOverRamps.textContent = String(rules.rampsCompleted);
      this.elGameOverCombo.textContent = `${rules.maxCombo}×`;
      this.elGameOverMultiballs.textContent = String(rules.multiballCount);
    }

    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    this.btnPause.textContent = rules.phase === 'paused' ? 'RESUME' : 'PAUSE';

    this.renderDmd(world, rules);
  }

  renderDmd(world, rules) {
    const ctx = this.dmdCtx;
    const W = this.dmdCanvas.width;
    const H = this.dmdCanvas.height;
    const t = rules.elapsed;

    // Dark warm plasma matrix background
    ctx.fillStyle = '#0d0704';
    ctx.fillRect(0, 0, W, H);

    // Subtle unlit phosphor dot grid
    ctx.fillStyle = 'rgba(255, 130, 32, 0.08)';
    for (let y = 4; y < H; y += 4) {
      for (let x = 4; x < W; x += 4) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Determine active headline & subline
    let headline = rules.dmdTitle;
    let subline = rules.dmdSub;

    if (rules.dmdPriorityTimer <= 0) {
      if (rules.phase === 'title') {
        headline = 'ASTRAL FOUNDRY';
        subline = 'PRESS SPACE OR CLICK PLAY';
      } else if (rules.multiballActive) {
        headline = 'SOLAR ECLIPSE ×3';
        subline = rules.superJackpotLit ? 'SHOOT VAULT · SUPER JACKPOT' : 'SHOOT SOLAR RAMP · JACKPOT';
      } else if (world.balls.some((b) => b.inShooterLane)) {
        headline = `BALL ${rules.ballNumber} · SKILL SHOT`;
        subline = 'HOLD SPACE OR DRAG PLUNGER';
      } else if (rules.rampCombo > 0) {
        headline = `RAMP COMBO ${rules.rampCombo}×`;
        subline = `WINDOW ${rules.rampComboTimer.toFixed(1)}S · SHOOT RAMP!`;
      } else {
        headline = `SCORE ${rules.score.toLocaleString('en-US')}`;
        subline = `BALL ${rules.ballNumber}/${rules.totalBalls} · MULT ${rules.multiplier}× · LOCKS ${rules.vaultLocks}/3`;
      }
    }

    // Animated Art-Deco amber plasma frame bars
    const sweep = ((t * 90) % (W + 80)) - 40;
    ctx.strokeStyle = 'rgba(255, 152, 36, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(5, 5, W - 10, H - 10);

    const barGrad = ctx.createLinearGradient(sweep - 36, 0, sweep + 36, 0);
    barGrad.addColorStop(0, 'rgba(255, 157, 46, 0)');
    barGrad.addColorStop(0.5, 'rgba(255, 224, 128, 0.95)');
    barGrad.addColorStop(1, 'rgba(255, 157, 46, 0)');
    ctx.fillStyle = barGrad;
    ctx.fillRect(6, 6, W - 12, 2);
    ctx.fillRect(6, H - 8, W - 12, 2);

    // Glowing plasma text
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(255, 138, 28, 0.85)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ffcf6b';
    ctx.font = '800 22px "Consolas", "Courier New", monospace';
    ctx.fillText(headline, W * 0.5, 36);

    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ff9830';
    ctx.font = '700 12.5px "Consolas", "Courier New", monospace';
    ctx.fillText(subline, W * 0.5, 65);
    ctx.restore();

    // Scanline phosphor mask overlay so text feels genuinely dot-matrix
    ctx.fillStyle = 'rgba(10, 5, 2, 0.28)';
    for (let y = 2; y < H; y += 4) {
      ctx.fillRect(0, y, W, 1.3);
    }
  }
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.hud = { CabinetHud };
