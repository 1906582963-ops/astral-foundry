// Parametric table geometry for Astral Foundry Pinball (640 x 800 playfield world).
// All rails, arches, flippers, bumpers, slingshots, drop targets, spinner,
// vault scoop, and the elevated glass Solar Ramp are defined here.

const TABLE_WIDTH = 640;
const TABLE_HEIGHT = 800;
const BALL_RADIUS = 12.5;
const PLAYFIELD_CENTER_X = 297;
const DRAIN_Y = 788;

function sampleEllipticalArc(cx, cy, rx, ry, startAngle, endAngle, steps) {
  const points = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = startAngle + (endAngle - startAngle) * t;
    points.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }
  return points;
}

function polylineToSegments(points, tag = 'wall', restitution = 0.56) {
  const segments = [];
  for (let i = 0; i < points.length - 1; i++) {
    segments.push({
      x1: points[i].x,
      y1: points[i].y,
      x2: points[i + 1].x,
      y2: points[i + 1].y,
      tag,
      restitution,
    });
  }
  return segments;
}

function buildRampSpline(controlPoints, samplesPerSpan = 12) {
  const points = [];
  for (let i = 0; i < controlPoints.length - 1; i++) {
    const p0 = controlPoints[Math.max(0, i - 1)];
    const p1 = controlPoints[i];
    const p2 = controlPoints[i + 1];
    const p3 = controlPoints[Math.min(controlPoints.length - 1, i + 2)];
    for (let s = 0; s < samplesPerSpan; s++) {
      const t = s / samplesPerSpan;
      const t2 = t * t;
      const t3 = t2 * t;
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y =
        0.5 *
        (2 * p1.y +
          (-p0.y + p2.y) * t +
          (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 +
          (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      points.push({ x, y });
    }
  }
  points.push(controlPoints[controlPoints.length - 1]);

  let totalLength = 0;
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    totalLength += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    lengths.push(totalLength);
  }
  return { points, lengths, totalLength };
}

function createTableLayout() {
  // Smooth semicircular-elliptical top arch spanning x = 32..608, apex at y = 24
  const topArchPoints = sampleEllipticalArc(320, 236, 288, 212, Math.PI, Math.PI * 2, 48);

  // Inner upper-left guide curve framing the left orbit and Solar Ramp entrance
  const leftOrbitGuide = [
    { x: 96, y: 215 },
    { x: 108, y: 152 },
    { x: 146, y: 108 },
    { x: 192, y: 88 },
  ];

  // Inner upper-right guide curve framing the right orbit / spinner entrance
  const rightOrbitGuide = [
    { x: 422, y: 88 },
    { x: 468, y: 112 },
    { x: 500, y: 158 },
    { x: 512, y: 212 },
  ];

  // Forge Vault horseshoe cradle walls on upper-right inner pocket
  const vaultArchPoints = sampleEllipticalArc(436, 216, 24, 24, Math.PI * 1.12, Math.PI * 2.18, 12);

  // Static solid collision segments (layer 0 playfield)
  const walls = [
    // Outer top arch
    ...polylineToSegments(topArchPoints, 'arch', 0.55),

    // Outer left wall -> lower apron funnel into drain
    { x1: 32, y1: 236, x2: 32, y2: 650, tag: 'outer-left', restitution: 0.56 },
    { x1: 32, y1: 650, x2: 184, y2: 744, tag: 'apron-left', restitution: 0.42 },
    { x1: 184, y1: 744, x2: 184, y2: 800, tag: 'drain-wall', restitution: 0.2 },

    // Outer right plunger wall & floor
    { x1: 608, y1: 236, x2: 608, y2: 760, tag: 'plunger-outer', restitution: 0.45 },
    { x1: 562, y1: 760, x2: 608, y2: 760, tag: 'plunger-floor', restitution: 0.2 },

    // Shooter lane divider wall (x = 562, below the one-way gate)
    { x1: 562, y1: 224, x2: 562, y2: 650, tag: 'shooter-divider', restitution: 0.56 },
    { x1: 562, y1: 650, x2: 410, y2: 744, tag: 'apron-right', restitution: 0.42 },
    { x1: 410, y1: 744, x2: 410, y2: 800, tag: 'drain-wall', restitution: 0.2 },

    // Left inlane / outlane divider and flipper feed guide
    { x1: 78, y1: 530, x2: 78, y2: 634, tag: 'inlane-left', restitution: 0.5 },
    { x1: 78, y1: 634, x2: 182, y2: 700, tag: 'feed-left', restitution: 0.32 },

    // Right inlane / outlane divider and flipper feed guide
    { x1: 516, y1: 530, x2: 516, y2: 634, tag: 'inlane-right', restitution: 0.5 },
    { x1: 516, y1: 634, x2: 412, y2: 700, tag: 'feed-right', restitution: 0.32 },

    // Upper-left sculpted wall pocket behind A-R-C drop targets
    { x1: 32, y1: 318, x2: 58, y2: 336, tag: 'target-ledge', restitution: 0.54 },
    { x1: 58, y1: 336, x2: 84, y2: 454, tag: 'target-back', restitution: 0.54 },
    { x1: 84, y1: 454, x2: 32, y2: 492, tag: 'target-ledge', restitution: 0.54 },

    // Upper-left & upper-right orbit curves
    ...polylineToSegments(leftOrbitGuide, 'guide-rail', 0.58),
    ...polylineToSegments(rightOrbitGuide, 'guide-rail', 0.58),

    // Top S-U-N rollover lane dividers (cleanly separated below the Solar Ramp arch)
    { x1: 226, y1: 104, x2: 226, y2: 162, tag: 'rollover-fin', restitution: 0.5 },
    { x1: 278, y1: 104, x2: 278, y2: 162, tag: 'rollover-fin', restitution: 0.5 },
    { x1: 330, y1: 104, x2: 330, y2: 162, tag: 'rollover-fin', restitution: 0.5 },
    { x1: 382, y1: 104, x2: 382, y2: 162, tag: 'rollover-fin', restitution: 0.5 },

    // Forge Vault cradle walls
    ...polylineToSegments(vaultArchPoints, 'vault-wall', 0.48),

    // Ramp entrance left & right funnel guides (directs clean shots into Solar Ramp mouth)
    { x1: 112, y1: 282, x2: 124, y2: 228, tag: 'ramp-rail', restitution: 0.48 },
    { x1: 178, y1: 278, x2: 168, y2: 222, tag: 'ramp-rail', restitution: 0.48 },

    // Upper-right mini-flipper feed bracket
    { x1: 562, y1: 368, x2: 536, y2: 406, tag: 'upper-feed', restitution: 0.42 },

    // Passive back edges of Left & Right Slingshots
    { x1: 122, y1: 516, x2: 122, y2: 606, tag: 'slingshot-body', restitution: 0.55 },
    { x1: 122, y1: 606, x2: 184, y2: 632, tag: 'slingshot-body', restitution: 0.55 },
    { x1: 472, y1: 516, x2: 472, y2: 606, tag: 'slingshot-body', restitution: 0.55 },
    { x1: 472, y1: 606, x2: 410, y2: 632, tag: 'slingshot-body', restitution: 0.55 },
  ];

  // One-way shooter exit gate: lets launched ball exit left into playfield, blocks re-entry
  const oneWayGates = [
    {
      x1: 562,
      y1: 118,
      x2: 562,
      y2: 224,
      allowNx: -1,
      allowNy: 0,
      label: 'SHOOTER GATE',
    },
  ];

  // Rubber-banded triangular slingshot active kick faces
  const slingshots = [
    {
      id: 'sling-left',
      x1: 122,
      y1: 516,
      x2: 184,
      y2: 632,
      kickNx: 0.87,
      kickNy: -0.49,
      kickSpeed: 640,
      points: [
        { x: 122, y: 516 },
        { x: 122, y: 606 },
        { x: 184, y: 632 },
      ],
      flash: 0,
    },
    {
      id: 'sling-right',
      x1: 472,
      y1: 516,
      x2: 410,
      y2: 632,
      kickNx: -0.87,
      kickNy: -0.49,
      kickSpeed: 640,
      points: [
        { x: 472, y: 516 },
        { x: 472, y: 606 },
        { x: 410, y: 632 },
      ],
      flash: 0,
    },
  ];

  // Three forged-brass pop bumpers in the upper Forge Cluster
  const bumpers = [
    {
      id: 'bumper-ignite',
      label: 'IGNITE',
      x: 244,
      y: 230,
      radius: 27,
      kickSpeed: 650,
      basePoints: 500,
      accent: '#ff9d2e',
      flash: 0,
      pulse: 0,
    },
    {
      id: 'bumper-forge',
      label: 'FORGE',
      x: 356,
      y: 230,
      radius: 27,
      kickSpeed: 650,
      basePoints: 500,
      accent: '#3ee4ff',
      flash: 0,
      pulse: 0,
    },
    {
      id: 'bumper-core',
      label: 'CORE',
      x: 300,
      y: 314,
      radius: 29,
      kickSpeed: 700,
      basePoints: 750,
      accent: '#ff5274',
      flash: 0,
      pulse: 0,
    },
  ];

  // Rounded brass bumper posts at key wall corners to prevent snags and add lively deflection
  const posts = [
    { x: 78, y: 530, radius: 7, accent: '#f4cf7a' },
    { x: 516, y: 530, radius: 7, accent: '#f4cf7a' },
    { x: 122, y: 516, radius: 6, accent: '#3ee4ff' },
    { x: 472, y: 516, radius: 6, accent: '#3ee4ff' },
    { x: 226, y: 104, radius: 5, accent: '#f4cf7a' },
    { x: 278, y: 104, radius: 5, accent: '#f4cf7a' },
    { x: 330, y: 104, radius: 5, accent: '#f4cf7a' },
    { x: 382, y: 104, radius: 5, accent: '#f4cf7a' },
    { x: 112, y: 282, radius: 6, accent: '#ff9d2e' },
    { x: 178, y: 278, radius: 6, accent: '#ff9d2e' },
    { x: 562, y: 224, radius: 5, accent: '#f4cf7a' },
  ];

  // Top S-U-N rollover lane switches
  const rollovers = [
    { id: 'lane-s', letter: 'S', x: 252, y: 134, radius: 15, lit: false, cooldown: 0 },
    { id: 'lane-u', letter: 'U', x: 304, y: 134, radius: 15, lit: false, cooldown: 0 },
    { id: 'lane-n', letter: 'N', x: 356, y: 134, radius: 15, lit: false, cooldown: 0 },
  ];

  // Inlane / outlane rollover switches
  const lowerRollovers = [
    { id: 'outlane-left', label: 'KICK', x: 55, y: 576, radius: 14, cooldown: 0, flash: 0 },
    { id: 'inlane-left', label: '2×', x: 99, y: 576, radius: 14, cooldown: 0, flash: 0 },
    { id: 'inlane-right', label: '2×', x: 494, y: 576, radius: 14, cooldown: 0, flash: 0 },
    { id: 'outlane-right', label: 'OUT', x: 539, y: 576, radius: 14, cooldown: 0, flash: 0 },
  ];

  // Mid-left A-R-C physical drop targets
  const dropTargets = [
    { id: 'drop-a', letter: 'A', x1: 66, y1: 342, x2: 73, y2: 372, dropped: false, flash: 0 },
    { id: 'drop-r', letter: 'R', x1: 75, y1: 380, x2: 82, y2: 410, dropped: false, flash: 0 },
    { id: 'drop-c', letter: 'C', x1: 84, y1: 418, x2: 91, y2: 448, dropped: false, flash: 0 },
  ];

  // Right-corridor whirling Turbine Spinner (clear of right wireform rail)
  const spinner = {
    x: 492,
    y: 314,
    width: 44,
    angle: 0,
    angularVelocity: 0,
    cooldown: 0,
    flash: 0,
    spinAccumulator: 0,
  };

  // Upper-right Forge Vault ball lock saucer / scoop
  const vaultScoop = {
    x: 436,
    y: 216,
    radius: 17,
    holdTimer: 0,
    capturedBall: null,
    cooldown: 0,
    flash: 0,
  };

  // Left Outlane automatic electromagnetic Kickback
  const kickback = {
    x: 55,
    y: 632,
    radius: 16,
    armed: true,
    flash: 0,
    cooldown: 0,
  };

  // Elevated Smoked-Glass Solar Ramp + Brass Wireform Return to Right Inlane
  const rampControlPoints = [
    { x: 146, y: 256 },
    { x: 118, y: 174 },
    { x: 152, y: 94 },
    { x: 252, y: 58 },
    { x: 388, y: 68 },
    { x: 490, y: 132 },
    { x: 540, y: 236 },
    { x: 545, y: 374 },
    { x: 536, y: 492 },
    { x: 496, y: 558 },
  ];
  const solarRamp = {
    entryX: 146,
    entryY: 254,
    entryRadius: 24,
    minEntrySpeed: 290,
    width: 34,
    wireformStartT: 0.62,
    apexT: 0.44,
    spline: buildRampSpline(rampControlPoints, 14),
    glow: 0,
  };

  // Playfield inlaid shot-guide arrows (lit dynamically by rules engine)
  const inserts = [
    { id: 'arrow-ramp', label: 'SOLAR RAMP', x: 158, y: 326, angle: -1.78, color: '#ff9d2e', lit: true, pulse: true },
    { id: 'arrow-vault', label: 'VAULT LOCK', x: 414, y: 278, angle: -1.24, color: '#3ee4ff', lit: false, pulse: false },
    { id: 'arrow-targets', label: 'A·R·C BANK', x: 128, y: 406, angle: -2.92, color: '#38e59d', lit: true, pulse: false },
    { id: 'arrow-spinner', label: 'TURBINE', x: 484, y: 360, angle: -1.48, color: '#ff5274', lit: true, pulse: false },
    { id: 'arrow-orbit', label: 'ORBIT', x: 70, y: 266, angle: -1.58, color: '#f4cf7a', lit: true, pulse: false },
  ];

  // Articulated main dual flippers + upper-right cross-shot mini-flipper
  const flippers = [
    {
      id: 'flipper-left',
      side: 'left',
      pivotX: 182,
      pivotY: 700,
      length: 94,
      baseRadius: 11,
      tipRadius: 7,
      restAngle: 0.46,
      activeAngle: -0.54,
      angle: 0.46,
      prevAngle: 0.46,
      angularVelocity: 0,
      upSpeed: 24,
      downSpeed: 15,
      pressed: false,
    },
    {
      id: 'flipper-right',
      side: 'right',
      pivotX: 412,
      pivotY: 700,
      length: 94,
      baseRadius: 11,
      tipRadius: 7,
      restAngle: Math.PI - 0.46,
      activeAngle: Math.PI + 0.54,
      angle: Math.PI - 0.46,
      prevAngle: Math.PI - 0.46,
      angularVelocity: 0,
      upSpeed: 24,
      downSpeed: 15,
      pressed: false,
    },
    {
      id: 'flipper-upper-right',
      side: 'right',
      isUpper: true,
      pivotX: 534,
      pivotY: 412,
      length: 56,
      baseRadius: 8.5,
      tipRadius: 5.5,
      restAngle: Math.PI - 0.56,
      activeAngle: Math.PI + 0.34,
      angle: Math.PI - 0.56,
      prevAngle: Math.PI - 0.56,
      angularVelocity: 0,
      upSpeed: 26,
      downSpeed: 16,
      pressed: false,
    },
  ];

  // Plunger resting coordinates inside the right shooter lane
  const plunger = {
    laneX: 585,
    restY: 704,
    maxPull: 66,
    pull: 0,
    charging: false,
  };

  return {
    width: TABLE_WIDTH,
    height: TABLE_HEIGHT,
    ballRadius: BALL_RADIUS,
    walls,
    oneWayGates,
    slingshots,
    bumpers,
    posts,
    rollovers,
    lowerRollovers,
    dropTargets,
    spinner,
    vaultScoop,
    kickback,
    solarRamp,
    inserts,
    flippers,
    plunger,
    topArchPoints,
    leftOrbitGuide,
    rightOrbitGuide,
    vaultArchPoints,
  };
}

function sampleSplineAtDistance(spline, distance) {
  const clamped = Math.max(0, Math.min(spline.totalLength, distance));
  const { points, lengths } = spline;
  let lo = 0;
  let hi = lengths.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] <= clamped) lo = mid;
    else hi = mid;
  }
  const segLen = Math.max(0.0001, lengths[hi] - lengths[lo]);
  const f = (clamped - lengths[lo]) / segLen;
  const pA = points[lo];
  const pB = points[hi];
  const dx = pB.x - pA.x;
  const dy = pB.y - pA.y;
  const inv = 1 / Math.max(0.0001, Math.hypot(dx, dy));
  return {
    x: pA.x + dx * f,
    y: pA.y + dy * f,
    tx: dx * inv,
    ty: dy * inv,
    progress: clamped / spline.totalLength,
  };
}

globalThis.AstralFoundry = globalThis.AstralFoundry || {};
globalThis.AstralFoundry.tableLayout = {
  TABLE_WIDTH,
  TABLE_HEIGHT,
  BALL_RADIUS,
  PLAYFIELD_CENTER_X,
  DRAIN_Y,
  createTableLayout,
  sampleSplineAtDistance,
};
