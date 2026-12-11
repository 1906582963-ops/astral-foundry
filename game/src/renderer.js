// High-craft layered 2D Canvas renderer for Astral Foundry Pinball.
// Uses a pre-baked offscreen Art-Deco playfield artboard, dynamic real-time
// insert & bumper lighting, elevated smoked-glass Solar Ramp with cast shadows,
// articulated metallic flippers, and specular chrome steel balls.

// Depends on tableLayout.js loaded prior to renderer.js via globalThis.AstralFoundry.tableLayout.

class TableRenderer {
  constructor(canvas, layout) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.layout = layout;
    this.artboard = document.createElement('canvas');
    this.artboard.width = TABLE_WIDTH;
    this.artboard.height = TABLE_HEIGHT;
    this.bakePlayfieldArtboard();
  }

  bakePlayfieldArtboard() {
    const ctx = this.artboard.getContext('2d');
    const W = TABLE_WIDTH;
    const H = TABLE_HEIGHT;

    // 1. Deep lacquered midnight-Prussian playfield deck
    const deckGrad = ctx.createRadialGradient(297, 360, 40, 297, 390, 460);
    deckGrad.addColorStop(0, '#182b4a');
    deckGrad.addColorStop(0.5, '#101d35');
    deckGrad.addColorStop(0.85, '#0b1324');
    deckGrad.addColorStop(1, '#070b15');
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle vertical wood-lacquer sheen bands
    ctx.save();
    ctx.globalAlpha = 0.055;
    for (let x = 32; x < 562; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#8eb4ff' : '#05080f';
      ctx.fillRect(x, 24, 6, 756);
    }
    ctx.restore();

    // Subtle inlaid constellation stars & gilded orbital arcs across the enamel deck
    ctx.save();
    const starCoords = [
      [88, 174], [198, 166], [420, 142], [478, 286], [184, 382],
      [414, 388], [210, 520], [386, 518], [160, 620], [434, 616],
      [297, 186], [108, 496], [486, 474],
    ];
    for (const [sx, sy] of starCoords) {
      ctx.fillStyle = 'rgba(244, 207, 122, 0.34)';
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 207, 122, 0.16)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy);
      ctx.lineTo(sx + 5, sy);
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx, sy + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.14)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(297, 740, 224, Math.PI * 1.16, Math.PI * 1.84);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(297, 740, 248, Math.PI * 1.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.restore();

    // 2. Monumental Gilded Art-Deco Celestial Astrolabe & Sunburst Mandala
    ctx.save();
    ctx.translate(297, 456);

    // Radiating sunburst rays
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 44, Math.sin(a) * 44);
      ctx.lineTo(Math.cos(a - 0.055) * 245, Math.sin(a - 0.055) * 245);
      ctx.lineTo(Math.cos(a + 0.055) * 245, Math.sin(a + 0.055) * 245);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 207, 122, 0.055)' : 'rgba(62, 228, 255, 0.032)';
      ctx.fill();
    }

    // Concentric gilded astrolabe rings
    const ringRadii = [58, 96, 138, 178, 214];
    ringRadii.forEach((r, idx) => {
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(232, 187, 94, 0.24)' : 'rgba(94, 219, 255, 0.16)';
      ctx.lineWidth = idx === 2 ? 2.4 : 1.25;
      ctx.stroke();
    });

    // Art-Deco cardinal diamond star
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const outer = i % 2 === 0 ? 156 : 112;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a - 0.14) * 34, Math.sin(a - 0.14) * 34);
      ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.lineTo(Math.cos(a + 0.14) * 34, Math.sin(a + 0.14) * 34);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? 'rgba(240, 190, 86, 0.13)' : 'rgba(62, 228, 255, 0.08)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(244, 207, 122, 0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Center Foundry Medallion
    const medGrad = ctx.createRadialGradient(-8, -8, 6, 0, 0, 44);
    medGrad.addColorStop(0, '#302315');
    medGrad.addColorStop(0.65, '#191b2a');
    medGrad.addColorStop(1, '#0e1422');
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.fillStyle = medGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.52)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = 'rgba(244, 207, 122, 0.72)';
    ctx.font = '700 10px "Palatino Linotype", Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ASTRAL', 0, -8);
    ctx.fillText('FOUNDRY', 0, 7);
    ctx.restore();

    // 3. Upper Forge Cluster decorative copper plate
    ctx.save();
    ctx.beginPath();
    ctx.arc(300, 258, 108, 0, Math.PI * 2);
    const forgeGlow = ctx.createRadialGradient(300, 258, 12, 300, 258, 108);
    forgeGlow.addColorStop(0, 'rgba(255, 134, 48, 0.14)');
    forgeGlow.addColorStop(0.7, 'rgba(255, 134, 48, 0.04)');
    forgeGlow.addColorStop(1, 'rgba(255, 134, 48, 0)');
    ctx.fillStyle = forgeGlow;
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.restore();

    // 4. Right Plunger Shooter Channel metallic track
    const laneGrad = ctx.createLinearGradient(562, 0, 608, 0);
    laneGrad.addColorStop(0, '#101521');
    laneGrad.addColorStop(0.5, '#1d2536');
    laneGrad.addColorStop(1, '#0e131e');
    ctx.fillStyle = laneGrad;
    ctx.fillRect(562, 224, 46, 536);

    // Shooter lane calibration ticks
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.25)';
    ctx.lineWidth = 1;
    for (let y = 696; y <= 754; y += 8) {
      ctx.beginPath();
      ctx.moveTo(566, y);
      ctx.lineTo(575, y);
      ctx.moveTo(595, y);
      ctx.lineTo(604, y);
      ctx.stroke();
    }

    // 5. Lower Art-Deco Bronze Apron Panels framing the drain
    const drawApronWing = (pts) => {
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const grad = ctx.createLinearGradient(0, 650, 0, 800);
      grad.addColorStop(0, '#271e17');
      grad.addColorStop(0.45, '#181415');
      grad.addColorStop(1, '#0e0c10');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = '#c89742';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    };

    drawApronWing([
      { x: 0, y: 648 },
      { x: 32, y: 650 },
      { x: 184, y: 744 },
      { x: 184, y: 800 },
      { x: 0, y: 800 },
    ]);

    drawApronWing([
      { x: 562, y: 650 },
      { x: 640, y: 650 },
      { x: 640, y: 800 },
      { x: 410, y: 800 },
      { x: 410, y: 744 },
    ]);

    // Decorative gold Art-Deco pinstripes on aprons
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(16, 680);
    ctx.lineTo(164, 766);
    ctx.moveTo(548, 680);
    ctx.lineTo(426, 766);
    ctx.stroke();

    // Apron engraved labels
    ctx.save();
    ctx.fillStyle = 'rgba(244, 207, 122, 0.65)';
    ctx.font = '700 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SKILL SHOT', 90, 774);
    ctx.fillText('MULTI-BALL', 504, 774);
    ctx.restore();

    // 6. Outer Cabinet Brushed Brass & Obsidian Side Trim
    ctx.fillStyle = '#12151e';
    ctx.fillRect(0, 0, 31, 650);
    ctx.fillRect(609, 0, 31, 800);

    // Outer top arch dark surround
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, 240);
    ctx.moveTo(this.layout.topArchPoints[0].x, this.layout.topArchPoints[0].y);
    for (const p of this.layout.topArchPoints) ctx.lineTo(p.x, p.y);
    ctx.lineTo(608, 240);
    ctx.lineTo(32, 240);
    ctx.closePath();
    ctx.fillStyle = '#0e1119';
    ctx.fill('evenodd');
    ctx.restore();

    // Brass rivets along outer cabinet side rails
    for (let y = 265; y <= 620; y += 72) {
      this.drawBrassRivet(ctx, 16, y);
      this.drawBrassRivet(ctx, 624, y);
    }

    // 7. Static Metallic Guide Walls & Rails
    this.drawStaticWalls(ctx);

    // 8. Drain trough label
    ctx.save();
    ctx.fillStyle = 'rgba(149, 163, 188, 0.42)';
    ctx.font = '700 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DRAIN', 297, 792);
    ctx.restore();
  }

  drawBrassRivet(ctx, x, y) {
    const g = ctx.createRadialGradient(x - 1.5, y - 1.5, 1, x, y, 5);
    g.addColorStop(0, '#fff0ba');
    g.addColorStop(0.55, '#b88332');
    g.addColorStop(1, '#3d280b');
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  drawStaticWalls(ctx) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer arch luminous brass rim
    ctx.beginPath();
    this.layout.topArchPoints.forEach((p, idx) =>
      idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)
    );
    ctx.strokeStyle = '#d49d44';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = '#ffebb3';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Every individual wall segment with metallic bevel
    for (const seg of this.layout.walls) {
      if (seg.tag === 'arch' || seg.tag === 'drain-wall') continue;
      const isGuide = seg.tag === 'guide-rail' || seg.tag === 'inlane-left' || seg.tag === 'inlane-right';
      const isFeed = seg.tag === 'feed-left' || seg.tag === 'feed-right' || seg.tag === 'ramp-rail';

      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = isGuide ? 8 : 7;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = isFeed ? '#d9a44b' : isGuide ? '#9db0cb' : '#c89742';
      ctx.lineWidth = isGuide ? 4.5 : 5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.strokeStyle = 'rgba(255, 244, 210, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  render(world, rules) {
    const ctx = this.ctx;
    const { layout, balls } = world;
    const t = rules.elapsed;

    ctx.save();

    // Subtle physical cabinet shake on bumper hits / multiball / nudge
    if (rules.screenShake > 0.1) {
      const sx = (Math.random() - 0.5) * rules.screenShake * 1.4;
      const sy = (Math.random() - 0.5) * rules.screenShake * 1.4;
      ctx.translate(sx, sy);
    }

    // 1. Pre-baked Art-Deco Playfield Base
    ctx.drawImage(this.artboard, 0, 0);

    // 2. Multiball Solar Eclipse atmospheric amber/crimson tint
    if (rules.multiballActive) {
      const pulse = 0.08 + Math.sin(t * 7) * 0.04;
      const wash = ctx.createRadialGradient(297, 360, 40, 297, 360, 420);
      wash.addColorStop(0, `rgba(255, 138, 36, ${pulse + 0.08})`);
      wash.addColorStop(1, `rgba(255, 48, 88, ${pulse})`);
      ctx.fillStyle = wash;
      ctx.fillRect(32, 24, 530, 756);
    }

    // 3. Inlaid Illuminated Shot Arrows & Status Medallions
    this.drawPlayfieldInserts(ctx, layout, rules, t);
    this.drawBallSaveMedallion(ctx, rules, t);

    // 4. Rollover Lanes (Top S-U-N & Lower Inlanes/Outlanes)
    this.drawTopRollovers(ctx, layout, rules, t);
    this.drawLowerRollovers(ctx, layout);

    // 5. Kickback Coil & One-Way Shooter Gate
    this.drawKickback(ctx, layout.kickback, t);
    this.drawOneWayGate(ctx, layout.oneWayGates[0]);

    // 6. Forge Vault Scoop & Drop Target Bank
    this.drawVaultScoop(ctx, layout.vaultScoop, rules, t);
    this.drawDropTargets(ctx, layout.dropTargets, t);

    // 7. Slingshots, Brass Posts & Pop Bumpers
    this.drawSlingshots(ctx, layout.slingshots);
    this.drawPosts(ctx, layout.posts);
    this.drawBumpers(ctx, layout.bumpers, rules, t);

    // 8. Whirling Turbine Spinner
    this.drawSpinner(ctx, layout.spinner);

    // 9. Plunger Spring Assembly
    this.drawPlunger(ctx, layout.plunger);

    // 10. Articulated Mechanical Flippers
    for (const flipper of layout.flippers) {
      this.drawFlipper(ctx, flipper);
    }

    // 11. Playfield-layer (Layer 0) Chrome Balls
    for (const ball of balls) {
      if (ball.layer === 0) this.drawBall(ctx, ball, false);
    }

    // 12. Elevated Smoked-Glass Solar Ramp & Brass Wireform (drawn ABOVE playfield balls!)
    this.drawSolarRamp(ctx, layout.solarRamp, rules, t);

    // 13. Elevated-layer (Layer 1) Chrome Balls riding on top of Solar Ramp
    for (const ball of balls) {
      if (ball.layer === 1) this.drawBall(ctx, ball, true);
    }

    // 14. Shockwaves, Spark Particles & Floating Score Popups
    this.drawEffects(ctx, rules);

    // 15. Subtle glass cover diagonal reflection highlight
    ctx.save();
    const glassGrad = ctx.createLinearGradient(0, 0, TABLE_WIDTH, TABLE_HEIGHT * 0.65);
    glassGrad.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
    glassGrad.addColorStop(0.28, 'rgba(255, 255, 255, 0.0)');
    glassGrad.addColorStop(0.6, 'rgba(255, 232, 180, 0.025)');
    glassGrad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = glassGrad;
    ctx.fillRect(32, 24, 576, 756);
    ctx.restore();

    ctx.restore();
  }

  drawPlayfieldInserts(ctx, layout, rules, t) {
    const attractWave = rules.phase === 'title';
    layout.inserts.forEach((ins, idx) => {
      const lit = attractWave ? Math.sin(t * 4.2 - idx * 1.1) > -0.2 : ins.lit;
      const pulse = ins.pulse || attractWave ? 0.68 + 0.32 * Math.sin(t * 7.5 + idx) : 1.0;

      ctx.save();
      ctx.translate(ins.x, ins.y);
      ctx.rotate(ins.angle);

      // Additive floor glow when lit
      if (lit) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const glow = ctx.createRadialGradient(0, 0, 3, 0, 0, 32);
        glow.addColorStop(0, ins.color);
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.34 * pulse;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Chevron / Arrow glass insert body
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(-10, -11);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-10, 11);
      ctx.closePath();

      ctx.fillStyle = lit ? ins.color : 'rgba(26, 36, 54, 0.85)';
      ctx.globalAlpha = lit ? 0.5 + 0.45 * pulse : 0.7;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = lit ? '#fff4cf' : 'rgba(200, 151, 66, 0.45)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();

      // Readable etched label beneath arrow
      ctx.save();
      ctx.fillStyle = lit ? '#ffefc4' : 'rgba(155, 172, 198, 0.55)';
      ctx.font = '700 8.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(ins.label, ins.x, ins.y + 24);
      ctx.restore();
    });
  }

  drawBallSaveMedallion(ctx, rules, t) {
    const cx = 297;
    const cy = 744;
    const active = rules.ballSaveTimer > 0 || rules.phase === 'title';
    const fastBlink = rules.ballSaveTimer > 0 && rules.ballSaveTimer < 3.5;
    const blink = fastBlink ? Math.sin(t * 18) > 0 : true;
    const glowing = active && blink;

    ctx.save();
    if (glowing) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
      g.addColorStop(0, 'rgba(255, 174, 52, 0.7)');
      g.addColorStop(1, 'rgba(255, 174, 52, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = glowing ? '#ffae38' : '#161e2e';
    ctx.fill();
    ctx.strokeStyle = glowing ? '#fff4cc' : 'rgba(200, 151, 66, 0.42)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = glowing ? '#1c1104' : '#6c7c96';
    ctx.font = '800 7.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('BALL', cx, cy - 4);
    ctx.fillText('SAVE', cx, cy + 5);
    ctx.restore();
  }

  drawTopRollovers(ctx, layout, rules, t) {
    layout.rollovers.forEach((ro, idx) => {
      const isSkill = rules.skillShotArmed && rules.skillShotLane === idx;
      const attractLit = rules.phase === 'title' && Math.floor(t * 3.5) % 3 === idx;
      const lit = ro.lit || isSkill || attractLit;
      const color = isSkill ? '#ffe46b' : '#ff9d2e';

      ctx.save();
      if (lit) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const g = ctx.createRadialGradient(ro.x, ro.y, 2, ro.x, ro.y, 26);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = isSkill ? 0.72 : 0.48;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(ro.x, ro.y, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(ro.x, ro.y, ro.radius, 0, Math.PI * 2);
      ctx.fillStyle = lit ? color : '#141e30';
      ctx.fill();
      ctx.strokeStyle = lit ? '#fff8d6' : 'rgba(200, 151, 66, 0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = lit ? '#1a1004' : '#8596b3';
      ctx.font = '800 13px "Palatino Linotype", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ro.letter, ro.x, ro.y + 0.5);
      ctx.restore();
    });
  }

  drawLowerRollovers(ctx, layout) {
    for (const lr of layout.lowerRollovers) {
      const lit = lr.flash > 0.08;
      ctx.save();
      ctx.beginPath();
      ctx.arc(lr.x, lr.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#38e59d' : '#121b2c';
      ctx.fill();
      ctx.strokeStyle = lit ? '#e2fff2' : 'rgba(200, 151, 66, 0.36)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = lit ? '#0c1d14' : '#7b8ca8';
      ctx.font = '700 8px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lr.label, lr.x, lr.y + 0.5);
      ctx.restore();
    }
  }

  drawKickback(ctx, kb, t) {
    const pulse = kb.armed ? 0.65 + 0.35 * Math.sin(t * 6.5) : 0;
    ctx.save();
    if (kb.armed || kb.flash > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(kb.x, kb.y, 2, kb.x, kb.y, 24);
      g.addColorStop(0, '#ff9d2e');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.max(pulse * 0.55, kb.flash * 0.9);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(kb.x, kb.y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Electromagnetic plunger head inside left outlane
    ctx.fillStyle = kb.armed ? '#ffaa38' : '#2a3346';
    ctx.strokeStyle = '#f4cf7a';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(kb.x - 13, kb.y - 6, 26, 12, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawOneWayGate(ctx, gate) {
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 207, 122, 0.58)';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(gate.x1, gate.y1);
    ctx.lineTo(gate.x2, gate.y2);
    ctx.stroke();
    ctx.restore();
  }

  drawVaultScoop(ctx, scoop, rules, t) {
    const lit = rules.lockLit || rules.superJackpotLit || rules.phase === 'title';
    const accent = rules.superJackpotLit ? '#ff4b6b' : '#3ee4ff';

    ctx.save();
    ctx.translate(scoop.x, scoop.y);

    // Outer plasma glow when Vault Lock or Super Jackpot is ready
    if (lit || scoop.flash > 0.05) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 38);
      g.addColorStop(0, accent);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = Math.max(scoop.flash * 0.9, 0.35 + Math.sin(t * 6) * 0.16);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Recessed vault socket
    const wellGrad = ctx.createRadialGradient(0, 0, 3, 0, 0, 19);
    wellGrad.addColorStop(0, '#04070e');
    wellGrad.addColorStop(0.75, '#0d1b2e');
    wellGrad.addColorStop(1, '#263854');
    ctx.beginPath();
    ctx.arc(0, 0, 19, 0, Math.PI * 2);
    ctx.fillStyle = wellGrad;
    ctx.fill();

    // Spinning celestial ring inside vault
    ctx.rotate(t * (lit ? 2.4 : 0.6));
    ctx.strokeStyle = lit ? accent : 'rgba(149, 163, 188, 0.45)';
    ctx.lineWidth = 2.2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Lock status pips right beside vault
    for (let i = 0; i < 3; i++) {
      const px = scoop.x - 16 + i * 16;
      const py = scoop.y + 30;
      const filled = i < rules.vaultLocks || rules.multiballActive;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = filled ? '#5ef2ff' : '#172236';
      ctx.fill();
      ctx.strokeStyle = filled ? '#e3ffff' : 'rgba(62, 228, 255, 0.45)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  }

  drawDropTargets(ctx, targets, t) {
    for (const dt of targets) {
      const mx = (dt.x1 + dt.x2) * 0.5;
      const my = (dt.y1 + dt.y2) * 0.5;
      const angle = Math.atan2(dt.y2 - dt.y1, dt.x2 - dt.x1);
      const len = Math.hypot(dt.x2 - dt.x1, dt.y2 - dt.y1);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(angle);

      if (dt.dropped) {
        // Recessed empty slot
        ctx.fillStyle = '#090e1a';
        ctx.strokeStyle = 'rgba(56, 229, 157, 0.32)';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-len * 0.5, -4, len, 8);
        ctx.strokeRect(-len * 0.5, -4, len, 8);
      } else {
        // Raised physical beveled emerald/ivory target plate
        const glowAlpha = 0.25 + 0.12 * Math.sin(t * 5);
        ctx.fillStyle = `rgba(56, 229, 157, ${glowAlpha})`;
        ctx.fillRect(-len * 0.55, -9, len * 1.1, 18);

        const grad = ctx.createLinearGradient(0, -6, 0, 6);
        grad.addColorStop(0, '#d6ffec');
        grad.addColorStop(0.5, '#38e59d');
        grad.addColorStop(1, '#117a51');
        ctx.fillStyle = grad;
        ctx.strokeStyle = '#eafff5';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(-len * 0.5, -5.5, len, 11, 2.5);
        ctx.fill();
        ctx.stroke();

        ctx.rotate(-angle);
        ctx.fillStyle = '#072419';
        ctx.font = '800 9px "Trebuchet MS", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(dt.letter, 0, 0.5);
      }
      ctx.restore();
    }
  }

  drawSlingshots(ctx, slingshots) {
    for (const s of slingshots) {
      const pts = s.points;
      ctx.save();

      // Contact shadow
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x + 3, p.y + 5) : ctx.lineTo(p.x + 3, p.y + 5)));
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      // Art-Deco plated triangular body
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.closePath();
      const bodyGrad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[2].x, pts[2].y);
      bodyGrad.addColorStop(0, s.flash > 0.1 ? '#72f4ff' : '#263856');
      bodyGrad.addColorStop(1, s.flash > 0.1 ? '#ffb648' : '#131d30');
      ctx.fillStyle = bodyGrad;
      ctx.fill();
      ctx.strokeStyle = '#d9a44b';
      ctx.lineWidth = 2.6;
      ctx.stroke();

      // Luminous active rubber bumper strip on hypotenuse
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.strokeStyle = s.flash > 0.1 ? '#ffffff' : '#3ee4ff';
      ctx.lineWidth = s.flash > 0.1 ? 6 : 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Corner brass posts on slingshot vertices
      for (const p of pts) {
        this.drawBrassRivet(ctx, p.x, p.y);
      }
      ctx.restore();
    }
  }

  drawPosts(ctx, posts) {
    for (const post of posts) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(post.x + 2, post.y + 3, post.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.fill();

      const g = ctx.createRadialGradient(
        post.x - post.radius * 0.35,
        post.y - post.radius * 0.35,
        1,
        post.x,
        post.y,
        post.radius
      );
      g.addColorStop(0, '#fff7d8');
      g.addColorStop(0.55, post.accent);
      g.addColorStop(1, '#3b260c');
      ctx.beginPath();
      ctx.arc(post.x, post.y, post.radius, 0, Math.PI * 2);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }
  }

  drawBumpers(ctx, bumpers, rules, t) {
    bumpers.forEach((b, idx) => {
      const recoil = 1 + b.pulse * 0.14;
      const idleGlow = 0.28 + 0.12 * Math.sin(t * 4.5 + idx * 1.9);
      const glowStrength = Math.min(1, idleGlow + b.flash * 0.85);

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(recoil, recoil);

      // Additive radial glow halo onto playfield wood
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const halo = ctx.createRadialGradient(0, 0, b.radius * 0.5, 0, 0, b.radius * 2.1);
      halo.addColorStop(0, b.accent);
      halo.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = glowStrength * 0.65;
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Grounded drop shadow
      ctx.beginPath();
      ctx.arc(3, 5, b.radius + 1, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.fill();

      // Outer rubber skirt ring
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.flash > 0.15 ? '#fff8de' : '#1b2436';
      ctx.fill();
      ctx.strokeStyle = b.accent;
      ctx.lineWidth = 4;
      ctx.stroke();

      // Brushed brass dome cap
      const dome = ctx.createRadialGradient(-7, -8, 2, 0, 0, b.radius - 4);
      dome.addColorStop(0, '#fff7dc');
      dome.addColorStop(0.35, b.flash > 0.15 ? '#ffffff' : b.accent);
      dome.addColorStop(0.82, '#5a3614');
      dome.addColorStop(1, '#1d1410');
      ctx.beginPath();
      ctx.arc(0, 0, b.radius - 5, 0, Math.PI * 2);
      ctx.fillStyle = dome;
      ctx.fill();
      ctx.strokeStyle = '#ffebb5';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Inner engraved star bezel
      ctx.fillStyle = '#120e0b';
      ctx.beginPath();
      ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 240, 195, 0.8)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.fillStyle = '#fff3cf';
      ctx.font = '800 7.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(rules.multiplier > 1 ? `${b.basePoints * rules.multiplier}` : b.label.slice(0, 4), 0, 0.5);

      ctx.restore();
    });
  }

  drawSpinner(ctx, sp) {
    const foreshorten = Math.max(0.16, Math.abs(Math.cos(sp.angle)));
    const halfW = sp.width * 0.44;
    const plateH = 14 * foreshorten;

    ctx.save();
    ctx.translate(sp.x, sp.y);

    // Bracket posts on both sides
    this.drawBrassRivet(ctx, -halfW - 3, 0);
    this.drawBrassRivet(ctx, halfW + 3, 0);

    // Axle bar
    ctx.strokeStyle = '#d4e2f7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-halfW - 2, 0);
    ctx.lineTo(halfW + 2, 0);
    ctx.stroke();

    // Spinning metallic turbine plate
    const grad = ctx.createLinearGradient(0, -plateH, 0, plateH);
    grad.addColorStop(0, sp.flash > 0.1 ? '#ffffff' : '#ff7b97');
    grad.addColorStop(0.5, '#ff4b6b');
    grad.addColorStop(1, '#7a162b');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#ffd9e1';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-halfW + 3, -plateH, (halfW - 3) * 2, plateH * 2, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawPlunger(ctx, plunger) {
    const x = plunger.laneX;
    const topY = plunger.restY + plunger.pull;
    const bottomY = 758;
    const coils = 8;

    ctx.save();
    // Coiled brass compression spring
    ctx.strokeStyle = '#d9a44b';
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, bottomY);
    for (let i = 0; i <= coils; i++) {
      const f = i / coils;
      const y = bottomY - (bottomY - topY - 10) * f;
      const dx = i === 0 || i === coils ? 0 : i % 2 === 0 ? -11 : 11;
      ctx.lineTo(x + dx, y);
    }
    ctx.stroke();

    // Brass plunger striker cap
    const capGrad = ctx.createLinearGradient(x - 16, topY, x + 16, topY);
    capGrad.addColorStop(0, '#80561c');
    capGrad.addColorStop(0.5, '#ffe7a6');
    capGrad.addColorStop(1, '#784e18');
    ctx.fillStyle = capGrad;
    ctx.strokeStyle = '#fff2c9';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(x - 16, topY - 2, 32, 11, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawFlipper(ctx, flipper) {
    const { pivotX, pivotY, angle, length, baseRadius, tipRadius, pressed } = flipper;
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(angle);

    // Tapered flipper silhouette path
    const buildShape = (offsetX, offsetY) => {
      ctx.beginPath();
      ctx.arc(offsetX, offsetY, baseRadius, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(length + offsetX, offsetY, tipRadius, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
    };

    // Grounded shadow
    buildShape(3, 5);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.fill();

    // Outer tactile rubber sleeve
    buildShape(0, 0);
    ctx.fillStyle = pressed ? '#ffcf6b' : '#d99838';
    ctx.fill();
    ctx.strokeStyle = '#fff0c4';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Inner ivory & brushed steel core
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius - 3.2, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(length, 0, Math.max(2.5, tipRadius - 2.6), -Math.PI * 0.5, Math.PI * 0.5);
    ctx.closePath();
    const coreGrad = ctx.createLinearGradient(0, -baseRadius, 0, baseRadius);
    coreGrad.addColorStop(0, '#fff9eb');
    coreGrad.addColorStop(0.55, '#dfd4bf');
    coreGrad.addColorStop(1, '#92836a');
    ctx.fillStyle = coreGrad;
    ctx.fill();

    // Brass pivot axle hub
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = '#382510';
    ctx.fill();
    ctx.strokeStyle = '#f4cf7a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.restore();
  }

  drawSolarRamp(ctx, ramp, rules, t) {
    const pts = ramp.spline.points;
    const splitIdx = Math.floor(pts.length * ramp.wireformStartT);
    const glassPts = pts.slice(0, splitIdx + 1);
    const wirePts = pts.slice(splitIdx);

    const tracePath = (list, ox = 0, oy = 0) => {
      ctx.beginPath();
      list.forEach((p, idx) =>
        idx === 0 ? ctx.moveTo(p.x + ox, p.y + oy) : ctx.lineTo(p.x + ox, p.y + oy)
      );
    };

    const traceOffsetRail = (list, offset) => {
      ctx.beginPath();
      for (let i = 0; i < list.length; i++) {
        const prev = list[Math.max(0, i - 1)];
        const next = list[Math.min(list.length - 1, i + 1)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.max(0.001, Math.hypot(dx, dy));
        const nx = -dy / len;
        const ny = dx / len;
        const px = list[i].x + nx * offset;
        const py = list[i].y + ny * offset;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Cast drop shadow on playfield underneath the elevated ramp
    tracePath(glassPts, 10, 14);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.34)';
    ctx.lineWidth = ramp.width + 6;
    ctx.stroke();

    // 2. Translucent Smoked-Amber Glass Deck
    const activeGlow = Math.max(ramp.glow, rules.jackpotLit ? 0.55 : 0.16);
    tracePath(glassPts);
    ctx.strokeStyle = `rgba(255, 168, 56, ${0.15 + activeGlow * 0.24})`;
    ctx.lineWidth = ramp.width;
    ctx.stroke();

    // 3. Animated chase chevron LEDs embedded in glass ramp deck
    const chevronCount = 7;
    for (let i = 0; i < chevronCount; i++) {
      const phase = ((t * 0.72 + i / chevronCount) % 1) * (ramp.spline.totalLength * ramp.wireformStartT);
      const s = sampleSplineAtDistance(ramp.spline, phase);
      const angle = Math.atan2(s.ty, s.tx);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -7);
      ctx.lineTo(-1, 0);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.fillStyle = rules.jackpotLit
        ? 'rgba(255, 240, 130, 0.82)'
        : `rgba(255, 190, 82, ${0.42 + activeGlow * 0.48})`;
      ctx.fill();
      ctx.restore();
    }

    // 4. Twin Polished Chrome/Brass Guide Rails framing glass ramp
    const railHalf = ramp.width * 0.5;
    for (const side of [-railHalf, railHalf]) {
      traceOffsetRail(glassPts, side);
      ctx.strokeStyle = '#9f712b';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      traceOffsetRail(glassPts, side);
      ctx.strokeStyle = ramp.glow > 0.2 ? '#fff4c8' : '#f4cf7a';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }

    // 5. Gleaming Twin-Rail Brass Wireform Return down right edge to right inlane
    tracePath(wirePts, 7, 9);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.lineWidth = 22;
    ctx.stroke();

    for (const side of [-10, 10]) {
      traceOffsetRail(wirePts, side);
      ctx.strokeStyle = '#9a6e29';
      ctx.lineWidth = 4.2;
      ctx.stroke();

      traceOffsetRail(wirePts, side);
      ctx.strokeStyle = '#ffeab0';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Wireform cross-braces
    for (let i = 2; i < wirePts.length - 1; i += 5) {
      const prev = wirePts[i - 1];
      const next = wirePts[i + 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const inv = 1 / Math.max(0.001, Math.hypot(dx, dy));
      const nx = -dy * inv;
      const ny = dx * inv;
      ctx.beginPath();
      ctx.moveTo(wirePts[i].x - nx * 10, wirePts[i].y - ny * 10);
      ctx.lineTo(wirePts[i].x + nx * 10, wirePts[i].y + ny * 10);
      ctx.strokeStyle = '#c89742';
      ctx.lineWidth = 2.2;
      ctx.stroke();
    }

    // 6. Ramp Entrance Arch Gate Frame
    const gate = sampleSplineAtDistance(ramp.spline, 4);
    const gateAngle = Math.atan2(gate.ty, gate.tx) + Math.PI * 0.5;
    ctx.save();
    ctx.translate(gate.x, gate.y);
    ctx.rotate(gateAngle);
    ctx.strokeStyle = '#f4cf7a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(20, 0);
    ctx.stroke();
    ctx.fillStyle = rules.jackpotLit ? '#ffe66d' : '#ff9d2e';
    ctx.beginPath();
    ctx.arc(-18, 0, 4.2, 0, Math.PI * 2);
    ctx.arc(18, 0, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  drawBall(ctx, ball, elevated) {
    const speed = Math.hypot(ball.vx, ball.vy);

    // Subtle velocity-scaled luminous trail
    if (ball.trail.length > 1 && speed > 140) {
      ctx.save();
      for (let i = 1; i < ball.trail.length; i++) {
        const pt = ball.trail[i];
        if (pt.layer !== ball.layer) continue;
        const f = 1 - i / ball.trail.length;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, ball.radius * (0.35 + f * 0.5), 0, Math.PI * 2);
        ctx.fillStyle = elevated
          ? `rgba(255, 198, 92, ${f * 0.28})`
          : `rgba(186, 226, 255, ${f * 0.22})`;
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    // Contact / elevated drop shadow
    const shadowOffset = elevated ? 10 : 3.5;
    const shadowBlurScale = elevated ? 1.15 : 1.02;
    ctx.beginPath();
    ctx.arc(ball.x + shadowOffset, ball.y + shadowOffset + 2, ball.radius * shadowBlurScale, 0, Math.PI * 2);
    ctx.fillStyle = elevated ? 'rgba(0, 0, 0, 0.36)' : 'rgba(0, 0, 0, 0.54)';
    ctx.fill();

    // Scale slightly up when riding the elevated ramp for tangible depth
    const drawRadius = elevated ? ball.radius * 1.09 : ball.radius;

    // Multi-stop chrome steel sphere shading
    const sphere = ctx.createRadialGradient(
      ball.x - drawRadius * 0.36,
      ball.y - drawRadius * 0.38,
      drawRadius * 0.08,
      ball.x,
      ball.y,
      drawRadius
    );
    sphere.addColorStop(0, '#ffffff');
    sphere.addColorStop(0.24, '#eef4ff');
    sphere.addColorStop(0.56, '#8ea1bc');
    sphere.addColorStop(0.84, '#364359');
    sphere.addColorStop(1, '#1a2232');

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, drawRadius, 0, Math.PI * 2);
    ctx.fillStyle = sphere;
    ctx.fill();

    // Warm golden rim bounce from playfield lighting
    ctx.strokeStyle = elevated ? 'rgba(255, 224, 138, 0.72)' : 'rgba(220, 236, 255, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Crisp zenith specular glint
    ctx.beginPath();
    ctx.arc(ball.x - drawRadius * 0.34, ball.y - drawRadius * 0.36, drawRadius * 0.24, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.fill();
    ctx.restore();
  }

  drawEffects(ctx, rules) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const sw of rules.shockwaves) {
      const alpha = Math.max(0, sw.life / sw.maxLife);
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 3 * alpha + 1;
      ctx.stroke();
    }

    for (const p of rules.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Crisp high-contrast floating score callouts
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const ft of rules.floatingTexts) {
      const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.4);
      ctx.globalAlpha = alpha;
      ctx.font = `800 ${ft.size}px "Trebuchet MS", sans-serif`;
      ctx.strokeStyle = 'rgba(6, 10, 18, 0.92)';
      ctx.lineWidth = 4;
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.renderer = { TableRenderer };
