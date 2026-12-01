import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_CONFIG } from '../../src/config/gameConfig';
import { createInitialGameState } from '../../src/domain/model/gameState';
import type { IRandom } from '../../src/domain/ports/random';
import { resolveCollisions } from '../../src/domain/systems/collisionSystem';
import { updateLasers } from '../../src/domain/systems/laserSystem';
import { createEnemy } from '../../src/domain/systems/spawnCurves';

const deterministicRandom: IRandom = {
  next: () => 0.5,
  range: (min, max) => (min + max) / 2,
  int: (min) => min,
};

describe('collisionSystem', () => {
  it('destroys a swarmer touching an active laser beam and awards score', () => {
    const state = createInitialGameState(DEFAULT_GAME_CONFIG, 'playing');
    state.players[0].position = { x: 200, y: 200 };
    state.players[1].position = { x: 400, y: 200 };
    state.players[2].position = { x: 300, y: 380 };
    updateLasers(state.lasers, state.players, DEFAULT_GAME_CONFIG.laser);

    state.enemies.push(createEnemy(1, 'swarmer', { x: 300, y: 204 }, DEFAULT_GAME_CONFIG));

    const emitted: Array<{ type: string }> = [];
    resolveCollisions(state, 1 / 60, DEFAULT_GAME_CONFIG, deterministicRandom, emitted as never);

    expect(state.enemies).toHaveLength(0);
    expect(state.kills.swarmer).toBe(1);
    expect(state.score).toBe(DEFAULT_GAME_CONFIG.enemies.swarmer.score);
    expect(emitted.some((e) => e.type === 'enemy_killed')).toBe(true);
  });

  it('allows enemies to pass through overstretched broken beams unharmed', () => {
    const state = createInitialGameState(DEFAULT_GAME_CONFIG, 'playing');
    state.players[0].position = { x: 100, y: 200 };
    state.players[1].position = { x: 700, y: 200 }; // 600px > 460px maxLength -> broken
    state.players[2].position = { x: 400, y: 600 };
    updateLasers(state.lasers, state.players, DEFAULT_GAME_CONFIG.laser);

    expect(state.lasers[0].status).toBe('broken');
    state.enemies.push(createEnemy(1, 'swarmer', { x: 400, y: 200 }, DEFAULT_GAME_CONFIG));

    resolveCollisions(state, 1 / 60, DEFAULT_GAME_CONFIG, deterministicRandom, []);
    expect(state.enemies).toHaveLength(1);
  });

  it('burns brutes gradually via DPS and slows them while burning', () => {
    const state = createInitialGameState(DEFAULT_GAME_CONFIG, 'playing');
    state.players[0].position = { x: 200, y: 200 };
    state.players[1].position = { x: 400, y: 200 };
    state.players[2].position = { x: 300, y: 380 };
    updateLasers(state.lasers, state.players, DEFAULT_GAME_CONFIG.laser);

    const brute = createEnemy(1, 'brute', { x: 300, y: 200 }, DEFAULT_GAME_CONFIG);
    state.enemies.push(brute);

    resolveCollisions(state, 0.5, DEFAULT_GAME_CONFIG, deterministicRandom, []);
    expect(state.enemies).toHaveLength(1);
    expect(brute.burningThisTick).toBe(true);
    expect(brute.hp).toBeCloseTo(50, 5);
  });

  it('triggers one-touch game over when a player touches a projectile', () => {
    const state = createInitialGameState(DEFAULT_GAME_CONFIG, 'playing');
    state.players[0].position = { x: 300, y: 300 };
    state.projectiles.push({
      id: 99,
      position: { x: 305, y: 300 },
      velocity: { x: -100, y: 0 },
      radius: 6,
      remainingLife: 2,
    });

    const events: Array<{ type: string }> = [];
    resolveCollisions(state, 1 / 60, DEFAULT_GAME_CONFIG, deterministicRandom, events as never);

    expect(state.phase).toBe('game_over');
    expect(state.players[0].health.current).toBe(0);
    expect(state.deathHighlight?.playerId).toBe(0);
    expect(events.some((e) => e.type === 'player_hit')).toBe(true);
  });
});
