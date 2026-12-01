import { describe, expect, it } from 'vitest';
import { DEFAULT_GAME_CONFIG } from '../../src/config/gameConfig';
import { distance } from '../../src/domain/math/vec2';
import { createInitialGameState } from '../../src/domain/model/gameState';
import type { IRandom } from '../../src/domain/ports/random';
import {
  computeSpawnInterval,
  getEnemyTypeWeights,
} from '../../src/domain/systems/spawnCurves';
import { updateSpawning } from '../../src/domain/systems/spawnDirector';

function makeSeqRandom(values: number[]): IRandom {
  let idx = 0;
  const next = () => {
    const val = values[idx % values.length];
    idx += 1;
    return val;
  };
  return {
    next,
    range: (min, max) => min + next() * (max - min),
    int: (min, maxExclusive) => Math.floor(min + next() * (maxExclusive - min)),
  };
}

describe('spawnDirector', () => {
  it('decreases spawn interval over time down to the configured minimum', () => {
    const cfg = DEFAULT_GAME_CONFIG.spawning;
    const t0 = computeSpawnInterval(0, cfg);
    const t30 = computeSpawnInterval(30, cfg);
    const t120 = computeSpawnInterval(120, cfg);
    const t999 = computeSpawnInterval(999, cfg);

    expect(t0).toBeCloseTo(cfg.baseInterval, 5);
    expect(t30).toBeLessThan(t0);
    expect(t120).toBeLessThan(t30);
    expect(t999).toBe(cfg.minInterval);
  });

  it('unlocks brutes at 15s and rangers at 40s', () => {
    expect(getEnemyTypeWeights(5).map((w) => w.type)).toEqual(['swarmer']);
    expect(getEnemyTypeWeights(25).map((w) => w.type)).toEqual(['swarmer', 'brute']);
    expect(getEnemyTypeWeights(50).map((w) => w.type)).toEqual(['swarmer', 'brute', 'ranger']);
  });

  it('rejects spawn points too close to players and materializes enemy after telegraph', () => {
    const state = createInitialGameState(DEFAULT_GAME_CONFIG, 'playing');
    // Put all 3 players near the top-left corner so candidates near (0,0) get rejected
    state.players[0].position = { x: 40, y: 40 };
    state.players[1].position = { x: 80, y: 40 };
    state.players[2].position = { x: 60, y: 80 };
    state.spawnCooldown = 0;

    // Sequence first tries top-left (0, 0.01), then switches to bottom edge (0.6, 0.9)
    const rng = makeSeqRandom([0.1, 0.0, 0.01, 0.6, 0.9]);
    updateSpawning(state, 0.016, DEFAULT_GAME_CONFIG, rng);

    expect(state.telegraphs).toHaveLength(1);
    expect(state.enemies).toHaveLength(0);

    const telegraph = state.telegraphs[0];
    for (const player of state.players) {
      expect(distance(telegraph.borderPoint, player.position)).toBeGreaterThanOrEqual(
        DEFAULT_GAME_CONFIG.spawning.minSafePlayerDist,
      );
    }

    updateSpawning(state, DEFAULT_GAME_CONFIG.spawning.telegraphDuration, DEFAULT_GAME_CONFIG, rng);
    expect(state.telegraphs).toHaveLength(0);
    expect(state.enemies).toHaveLength(1);
  });
});
