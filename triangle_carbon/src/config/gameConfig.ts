import type { Vec2 } from '../math/Vec2';

export const ARENA_WIDTH = 1280;
export const ARENA_HEIGHT = 720;

export const GAME_CONFIG = {
  arena: {
    width: ARENA_WIDTH,
    height: ARENA_HEIGHT,
    gridSpacing: 64,
    viewportMarginPx: 16,
    backgroundColor: '#070a14',
    gridColor: 'rgba(64, 110, 180, 0.11)',
    borderColor: 'rgba(0, 245, 255, 0.45)',
  },
  timing: {
    fixedStepSec: 1 / 120,
    maxFrameDeltaSec: 0.05,
    deathFreezeSec: 0.3,
    gameOverInputLockSec: 0.4,
    killRingDurationSec: 0.15,
  },
  players: {
    count: 3,
    radius: 16,
    speed: 310,
    colors: ['#00f5ff', '#ff2a85', '#ffe600'] as readonly [string, string, string],
    labels: ['P1', 'P2', 'P3'] as readonly [string, string, string],
    startPositions: [
      { x: 510, y: 435 },
      { x: 640, y: 210 },
      { x: 770, y: 435 },
    ] as readonly [Vec2, Vec2, Vec2],
  },
  laser: {
    maxLength: ARENA_WIDTH * 0.45,
    flickerThresholdRatio: 0.85,
    beamWidth: 8,
    pairs: [
      [0, 1],
      [1, 2],
      [2, 0],
    ] as readonly [readonly [number, number], readonly [number, number], readonly [number, number]],
  },
  spawn: {
    initialIntervalSec: 2.0,
    minIntervalSec: 0.35,
    decayRate: 0.015,
    firstSpawnDelaySec: 0.65,
    telegraphDurationSec: 0.75,
    perimeterCornerMargin: 28,
    phase1EndSec: 15,
    phase2EndSec: 35,
    phase1Weights: { chaser: 1.0, dasher: 0.0, splitter: 0.0 },
    phase2Weights: { chaser: 0.7, dasher: 0.3, splitter: 0.0 },
    phase3Weights: { chaser: 0.5, dasher: 0.3, splitter: 0.2 },
  },
  enemies: {
    chaser: {
      radius: 14,
      speed: 145,
      color: '#ff3355',
      scoreValue: 25,
    },
    dasher: {
      radius: 14,
      entrySpeed: 95,
      entryDurationSec: 0.85,
      aimDurationSec: 0.6,
      dashSpeed: 680,
      maxDashDurationSec: 1.6,
      recoverDurationSec: 0.75,
      maxSubstepDisplacement: 12,
      color: '#ff8c1a',
      scoreValue: 40,
    },
    splitter: {
      radius: 20,
      speed: 85,
      spinSpeedRad: 0.9,
      splitPerpendicularOffset: 14,
      color: '#b84dff',
      scoreValue: 50,
    },
    miniChaser: {
      radius: 9,
      speed: 205,
      gracePeriodSec: 0.15,
      ejectSpeed: 240,
      ejectDurationSec: 0.16,
      color: '#e66bff',
      scoreValue: 15,
    },
  },
  scoring: {
    pointsPerTenthSec: 1,
    tenthSecStep: 0.1,
    highScoreStorageKey: 'tri_laser_arena_high_score_v1',
  },
} as const;
