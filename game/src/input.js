// Unified keyboard & mouse/pointer input manager for Astral Foundry Pinball.
// Supports independent left/right flippers, analog plunger pull (keyboard or mouse drag),
// table nudging, flipper lane-change callbacks, mute, pause, and restart.

class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks;

    this.state = {
      leftFlipper: false,
      rightFlipper: false,
      plungerHeld: false,
      plungerDragPower: null,
    };

    this.pointerDraggingPlunger = false;
    this.pointerStartY = 0;

    this.bindEvents();
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
    window.addEventListener('blur', () => this.resetAll());

    this.canvas.addEventListener('pointerdown', (e) => this.onPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onPointerMove(e));
    window.addEventListener('pointerup', (e) => this.onPointerUp(e));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setLeftFlipper(pressed) {
    if (this.state.leftFlipper === pressed) return;
    this.state.leftFlipper = pressed;
    this.cb.onFlipperChange('left', pressed);
  }

  setRightFlipper(pressed) {
    if (this.state.rightFlipper === pressed) return;
    this.state.rightFlipper = pressed;
    this.cb.onFlipperChange('right', pressed);
  }

  onKeyDown(e) {
    if (e.repeat) {
      if (['Space', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      return;
    }

    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyZ':
      case 'ShiftLeft':
        e.preventDefault();
        this.setLeftFlipper(true);
        break;

      case 'ArrowRight':
      case 'KeyD':
      case 'Slash':
      case 'ShiftRight':
        e.preventDefault();
        this.setRightFlipper(true);
        break;

      case 'Space':
      case 'ArrowDown':
        e.preventDefault();
        if (this.cb.isInMenu()) {
          this.cb.onStartOrRestart();
        } else {
          this.state.plungerHeld = true;
        }
        break;

      case 'Enter':
        e.preventDefault();
        if (this.cb.isInMenu()) {
          this.cb.onStartOrRestart();
        }
        break;

      case 'KeyW':
      case 'ArrowUp':
        e.preventDefault();
        this.cb.onNudge(0, -1);
        break;

      case 'KeyQ':
        this.cb.onNudge(-1, -0.45);
        break;

      case 'KeyE':
        this.cb.onNudge(1, -0.45);
        break;

      case 'KeyP':
      case 'Escape':
        this.cb.onTogglePause();
        break;

      case 'KeyM':
        this.cb.onToggleMute();
        break;

      case 'KeyR':
        this.cb.onForceRestart();
        break;

      default:
        break;
    }
  }

  onKeyUp(e) {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyA':
      case 'KeyZ':
      case 'ShiftLeft':
        this.setLeftFlipper(false);
        break;

      case 'ArrowRight':
      case 'KeyD':
      case 'Slash':
      case 'ShiftRight':
        this.setRightFlipper(false);
        break;

      case 'Space':
      case 'ArrowDown':
        if (this.state.plungerHeld) {
          this.state.plungerHeld = false;
          this.cb.onPlungerRelease();
        }
        break;

      default:
        break;
    }
  }

  onPointerDown(e) {
    const rect = this.canvas.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    // Right shooter lane area supports direct drag-to-pull plunger
    if (relX >= 0.85 && relY >= 0.55) {
      this.pointerDraggingPlunger = true;
      this.pointerStartY = e.clientY;
      this.state.plungerDragPower = 0.12;
      return;
    }

    // Left / right mouse buttons or left/right playfield halves control flippers
    if (e.button === 2 || relX > 0.5) {
      this.setRightFlipper(true);
    } else {
      this.setLeftFlipper(true);
    }
  }

  onPointerMove(e) {
    if (!this.pointerDraggingPlunger) return;
    const dy = Math.max(0, e.clientY - this.pointerStartY);
    this.state.plungerDragPower = Math.max(0.12, Math.min(1.0, dy / 110));
  }

  onPointerUp() {
    if (this.pointerDraggingPlunger) {
      this.pointerDraggingPlunger = false;
      this.state.plungerDragPower = null;
      this.cb.onPlungerRelease();
    }
    this.setLeftFlipper(false);
    this.setRightFlipper(false);
  }

  resetAll() {
    this.pointerDraggingPlunger = false;
    this.state.leftFlipper = false;
    this.state.rightFlipper = false;
    this.state.plungerHeld = false;
    this.state.plungerDragPower = null;
  }
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.input = { InputController };
