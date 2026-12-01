import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_CONFIG } from '../../src/config/gameConfig';
import { RangerBehavior } from '../../src/domain/enemies/rangerBehavior';
import { createInitialPlayers } from '../../src/domain/model/gameState';
import { createEnemy } from '../../src/domain/systems/spawnCurves';

describe('RangerBehavior', () => {
  it('enters aiming inside arena range and fires a projectile after aimDuration', () => {
    const behavior = new RangerBehavior();
    const players = createInitialPlayers(DEFAULT_GAME_CONFIG);
    players[0].position = { x: 400, y: 360 };
    players[1].position = { x: 800, y: 360 };
    players[2].position = { x: 600, y: 600 };

    const ranger = createEnemy(1, 'ranger', { x: 200, y: 360 }, DEFAULT_GAME_CONFIG);
    const spawned: Array<{ pos: { x: number; y: number }; vel: { x: number; y: number } }> = [];

    const ctx = {
      dt: 0.1,
      players,
      config: DEFAULT_GAME_CONFIG,
      spawnProjectile: (pos: { x: number; y: number }, vel: { x: number; y: number }) => {
        spawned.push({ pos, vel });
      },
    };

    behavior.update(ranger, ctx);
    expect(ranger.rangerPhase).toBe('aiming');
    expect(ranger.aimTarget).toEqual(players[0].position);
    expect(spawned).toHaveLength(0);

    // Advance past aimDuration (0.75s)
    for (let i = 0; i < 8; i++) {
      behavior.update(ranger, ctx);
    }

    expect(spawned).toHaveLength(1);
    expect(ranger.rangerPhase).toBe('cooldown');
    expect(Math.hypot(spawned[0].vel.x, spawned[0].vel.y)).toBeCloseTo(
      DEFAULT_GAME_CONFIG.enemies.ranger.projectileSpeed,
      3,
    );
  });
});
