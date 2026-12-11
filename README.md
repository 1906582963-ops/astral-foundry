# Astral Foundry

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/1906582963-ops/astral-foundry/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/1906582963-ops/astral-foundry/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600)

An original Art-Deco celestial brass & obsidian pinball game built for desktop browsers with zero network requests and zero external dependencies.

## Features

- **Full-Cabinet Presentation**: Widescreen Art-Deco cabinet housing a painted Celestial Astrolabe playfield, live Amber Plasma Dot-Matrix Display (DMD), mission/lock telemetry panel, and responsive controls.
- **Authentic Sub-Stepped Physics**: 12-substep rigid-body simulation with swept flipper angular impulse, live catches, ball cradling, one-way shooter gate, and dual-layer elevation physics.
- **Rich Table Features & Rules**:
  - **Skill Shot & S-U-N Top Rollovers**: Pull the analog spring plunger to hit the flashing Skill Shot lane; cycle lit lanes with Left/Right flippers to climb from `1×` to `8×` multiplier.
  - **Elevated Smoked-Glass Solar Ramp & Brass Wireform**: Shoot the upper-left ramp entrance to climb above the playfield, chain escalating `RAMP COMBO` multipliers, and drop cleanly into the right inlane.
  - **A-R-C Drop Target Bank**: Clear all three mid-left physical drop targets to light **Forge Vault Lock** and re-arm the left outlane **Kickback**.
  - **3-Ball Solar Eclipse Multiball**: Lock three balls in the upper-right Forge Vault scoop to unleash 3 simultaneous chrome balls with lit **Solar Jackpot** and **Super Jackpot** shots.
  - **Upper-Right Mini-Flipper & Turbine Spinner**: Cross-table upper flipper shots plus a high-speed spinning brass turbine in the right orbit.
- **Procedural Web Audio**: Synthesized solenoid flipper clacks, resonant bumper chimes, slingshot kicks, metallic spinner ticks, ramp arpeggios, and multiball fanfares.

## Controls

- `A` / `←` / `Z` / Left Click: Left Flipper (and rotate S-U-N lanes left)
- `D` / `→` / `/` / Right Click: Right Main + Upper Mini-Flipper (and rotate S-U-N lanes right)
- `Space` / `↓` / Drag Plunger: Pull & release spring plunger
- `W` / `↑` / `Q` / `E`: Nudge table (3 warnings trigger Tilt)
- `P` / `Esc`: Pause · `M`: Mute SFX · `R`: New Game

## Run Locally

```sh
node serve.ts
```

Open `http://127.0.0.1:8080` in desktop Chrome.

To build the submission output directory and dossier locally:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```
