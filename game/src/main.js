// Entry point and fixed-timestep game loop for Astral Foundry Pinball.

import { PinballAudio } from './audio.js';
import { CabinetHud } from './hud.js';
import { InputController } from './input.js';
import {
  applyTableNudge,
  createBall,
  launchBallFromPlunger,
  stepPhysics,
} from './physics.js';
import { TableRenderer } from './renderer.js';
import {
  createRulesState,
  registerNudge,
  rotateSunLanes,
  startNewGame,
  syncPlayfieldInserts,
  updateRules,
} from './rules.js';
import { applyShowcaseShot } from './shots.js';
import { createTableLayout } from './tableLayout.js';

const FIXED_DT = 1 / 60;

function bootAstralFoundry() {
  const canvas = document.getElementById('pinball-canvas');
  const layout = createTableLayout();
  const world = {
    layout,
    balls: [createBall(layout.plunger.laneX, layout.plunger.restY - layout.ballRadius)],
  };
  const rules = createRulesState();
  const audio = new PinballAudio();
  const renderer = new TableRenderer(canvas, layout);
  const hud = new CabinetHud();

  const launchCurrentPlunger = () => {
    if (rules.phase !== 'playing') return;
    const ratio = layout.plunger.pull / layout.plunger.maxPull;
    const power = ratio > 0.08 ? ratio : 0.78;
    const launched = launchBallFromPlunger(world, power);
    layout.plunger.pull = 0;
    layout.plunger.charging = false;
    if (launched) {
      audio.playPlungerLaunch(power);
    }
  };

  const startAndRefresh = () => {
    audio.ensureContext();
    startNewGame(world, rules, audio);
    renderer.render(world, rules);
    hud.update(world, rules, audio.muted);
  };

  const input = new InputController(canvas, {
    isInMenu: () => rules.phase === 'title' || rules.phase === 'gameover',
    onStartOrRestart: startAndRefresh,
    onForceRestart: startAndRefresh,
    onTogglePause: () => {
      if (rules.phase === 'playing') {
        rules.phase = 'paused';
      } else if (rules.phase === 'paused') {
        rules.phase = 'playing';
      }
      hud.update(world, rules, audio.muted);
    },
    onToggleMute: () => {
      audio.toggleMute();
      hud.update(world, rules, audio.muted);
    },
    onFlipperChange: (side, pressed) => {
      if (rules.phase !== 'playing' || rules.tilted) return;
      if (pressed) {
        audio.playFlipperUp();
        rotateSunLanes(layout, side === 'right' ? 1 : -1);
      } else {
        audio.playFlipperDown();
      }
    },
    onPlungerRelease: () => {
      launchCurrentPlunger();
    },
    onNudge: (dx, dy) => {
      if (registerNudge(rules, audio)) {
        applyTableNudge(world, dx, dy);
      }
    },
  });

  // Wire UI buttons on cabinet & overlays
  document.getElementById('btn-play')?.addEventListener('click', startAndRefresh);
  document.getElementById('btn-play-again')?.addEventListener('click', startAndRefresh);
  document.getElementById('btn-resume')?.addEventListener('click', () => {
    if (rules.phase === 'paused') {
      rules.phase = 'playing';
      hud.update(world, rules, audio.muted);
    }
  });
  document.getElementById('btn-restart-pause')?.addEventListener('click', startAndRefresh);
  document.getElementById('btn-new')?.addEventListener('click', startAndRefresh);
  document.getElementById('btn-pause')?.addEventListener('click', () => {
    if (rules.phase === 'playing') rules.phase = 'paused';
    else if (rules.phase === 'paused') rules.phase = 'playing';
    hud.update(world, rules, audio.muted);
  });
  document.getElementById('btn-mute')?.addEventListener('click', () => {
    audio.toggleMute();
    hud.update(world, rules, audio.muted);
  });

  const btnLaunch = document.getElementById('btn-launch');
  btnLaunch?.addEventListener('pointerdown', () => {
    audio.ensureContext();
    if (rules.phase === 'title' || rules.phase === 'gameover') {
      startNewGame(world, rules, audio);
    } else {
      input.state.plungerHeld = true;
    }
  });
  btnLaunch?.addEventListener('pointerup', () => {
    if (input.state.plungerHeld) {
      input.state.plungerHeld = false;
      launchCurrentPlunger();
    }
  });
  btnLaunch?.addEventListener('pointerleave', () => {
    if (input.state.plungerHeld) {
      input.state.plungerHeld = false;
      launchCurrentPlunger();
    }
  });

  // Check deterministic ?shot= parameter for verified real-render captures
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const seed = Number(params.get('seed') ?? '1');
  if (shot && applyShowcaseShot(shot, seed, world, rules)) {
    renderer.render(world, rules);
    hud.update(world, rules, audio.muted);
    return;
  }

  syncPlayfieldInserts(layout, rules);

  let lastTime = performance.now();
  let accumulator = 0;

  function frame(now) {
    const rawDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (rules.phase === 'playing') {
      accumulator += rawDt;
      while (accumulator >= FIXED_DT) {
        // Update plunger pull spring
        const ballReady = world.balls.some((b) => b.inShooterLane);
        if (ballReady) {
          if (input.state.plungerDragPower !== null) {
            layout.plunger.pull = input.state.plungerDragPower * layout.plunger.maxPull;
            layout.plunger.charging = true;
          } else if (input.state.plungerHeld) {
            layout.plunger.pull = Math.min(
              layout.plunger.maxPull,
              layout.plunger.pull + FIXED_DT * 72
            );
            layout.plunger.charging = true;
          } else {
            layout.plunger.pull = Math.max(0, layout.plunger.pull - FIXED_DT * 240);
            layout.plunger.charging = false;
          }
        } else {
          layout.plunger.pull = Math.max(0, layout.plunger.pull - FIXED_DT * 220);
          layout.plunger.charging = false;
        }

        const events = stepPhysics(world, FIXED_DT, input.state, rules.tilted);
        updateRules(world, rules, FIXED_DT, events, audio);
        accumulator -= FIXED_DT;
      }
    } else if (rules.phase === 'title' || rules.phase === 'gameover') {
      // Keep attract lightshow and DMD shimmer alive
      updateRules(world, rules, rawDt, [], null);
    }

    renderer.render(world, rules);
    hud.update(world, rules, audio.muted);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

bootAstralFoundry();
