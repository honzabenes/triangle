import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { GameLoop } from '../src/core/GameLoop';
import { DasherEnemy } from '../src/entities/enemies/DasherEnemy';
import { Player } from '../src/entities/Player';
import { Vec2 } from '../src/math/Vec2';

describe('Player movement normalization and arena clamping', () => {
  it('moves diagonally at exact same scalar speed as cardinal movement and clamps inside bounds', () => {
    const pCardinal = new Player({
      index: 0,
      label: 'P1',
      color: '#00f5ff',
      radius: 16,
      speed: 300,
      startPosition: { x: 500, y: 360 },
    });
    const pDiagonal = new Player({
      index: 1,
      label: 'P2',
      color: '#ff2a85',
      radius: 16,
      speed: 300,
      startPosition: { x: 500, y: 360 },
    });

    pCardinal.update(1, { x: 1, y: 0 }, 1280, 720);
    pDiagonal.update(1, { x: 1, y: 1 }, 1280, 720);

    expect(Vec2.distance(pCardinal.position, { x: 500, y: 360 })).toBeCloseTo(300, 6);
    expect(Vec2.distance(pDiagonal.position, { x: 500, y: 360 })).toBeCloseTo(300, 6);

    // Clamp against top-left and bottom-right boundaries
    pCardinal.update(10, { x: -1, y: -1 }, 1280, 720);
    expect(pCardinal.position).toEqual({ x: 16, y: 16 });
    pCardinal.update(10, { x: 1, y: 1 }, 1280, 720);
    expect(pCardinal.position).toEqual({ x: 1280 - 16, y: 720 - 16 });
  });
});

describe('DasherEnemy state machine and GameLoop dt clamping', () => {
  it('drifts in, exposes aim telegraph for 0.6s, then dashes rapidly without giant substeps', () => {
    const dasher = new DasherEnemy({ x: 0, y: 360 });
    const context = {
      playerPositions: [{ x: 640, y: 360 }],
      arenaWidth: 1280,
      arenaHeight: 720,
    };

    expect(dasher.getAimTelegraph()).toBeNull();
    dasher.update(GAME_CONFIG.enemies.dasher.entryDurationSec + 0.01, context);
    expect(dasher.getAimTelegraph()).not.toBeNull();

    const posBeforeDash = dasher.position;
    dasher.update(GAME_CONFIG.enemies.dasher.aimDurationSec + 0.01, context);
    dasher.update(0.1, context);
    expect(dasher.getAimTelegraph()).toBeNull();
    expect(Vec2.distance(dasher.position, posBeforeDash)).toBeGreaterThan(40);
  });

  it('clamps huge raw frame delta (e.g. tab switch 5s) to <= 0.05s in GameLoop', () => {
    let frameCallback: ((ts: number) => void) | null = null;
    let totalSimulatedSec = 0;
    const loop = new GameLoop(
      (dt) => {
        totalSimulatedSec += dt;
      },
      () => undefined,
      {
        requestFrame: (cb) => {
          frameCallback = cb;
          return 1;
        },
        cancelFrame: () => undefined,
      },
      1 / 120,
      0.05,
    );

    loop.start();
    if (frameCallback) (frameCallback as (ts: number) => void)(1000);
    if (frameCallback) (frameCallback as (ts: number) => void)(6000); // 5.0s spike
    expect(totalSimulatedSec).toBeLessThanOrEqual(0.05 + 1e-9);
    expect(totalSimulatedSec).toBeGreaterThanOrEqual(0.04);
    loop.stop();
  });
});
