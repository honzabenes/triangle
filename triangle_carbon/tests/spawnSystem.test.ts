import { describe, expect, it } from 'vitest';
import { GAME_CONFIG } from '../src/config/gameConfig';
import { GameState } from '../src/core/GameState';
import {
  computeSpawnInterval,
  getSpawnWeights,
  selectEnemyKind,
  SpawnSystem,
} from '../src/systems/SpawnSystem';

describe('SpawnSystem difficulty curve and rollout phases', () => {
  it('follows exponential decay from T_0 toward asymptotic floor T_min', () => {
    const t0 = computeSpawnInterval(0);
    const t20 = computeSpawnInterval(20);
    const t60 = computeSpawnInterval(60);
    const t1000 = computeSpawnInterval(1000);

    expect(t0).toBeCloseTo(GAME_CONFIG.spawn.initialIntervalSec, 6);
    expect(t20).toBeLessThan(t0);
    expect(t60).toBeLessThan(t20);
    expect(t60).toBeGreaterThan(GAME_CONFIG.spawn.minIntervalSec);
    expect(t1000).toBeCloseTo(GAME_CONFIG.spawn.minIntervalSec, 4);
  });

  it('transitions enemy type weights across 0-15s, 15-35s, and 35s+ phases', () => {
    const p1 = getSpawnWeights(5);
    expect(p1).toEqual({ chaser: 1, dasher: 0, splitter: 0 });
    expect(selectEnemyKind(p1, 0.99)).toBe('chaser');

    const p2 = getSpawnWeights(20);
    expect(p2).toEqual({ chaser: 0.7, dasher: 0.3, splitter: 0 });
    expect(selectEnemyKind(p2, 0.69)).toBe('chaser');
    expect(selectEnemyKind(p2, 0.71)).toBe('dasher');

    const p3 = getSpawnWeights(40);
    expect(p3).toEqual({ chaser: 0.5, dasher: 0.3, splitter: 0.2 });
    expect(selectEnemyKind(p3, 0.49)).toBe('chaser');
    expect(selectEnemyKind(p3, 0.75)).toBe('dasher');
    expect(selectEnemyKind(p3, 0.85)).toBe('splitter');
  });

  it('creates a 0.75s perimeter telegraph before spawning a live enemy', () => {
    const state = new GameState();
    const spawnSystem = new SpawnSystem(() => 0.25);

    spawnSystem.update(GAME_CONFIG.spawn.firstSpawnDelaySec + 0.01, state);
    expect(state.spawnTelegraphs.length).toBe(1);
    expect(state.enemies.length).toBe(0);

    spawnSystem.update(GAME_CONFIG.spawn.telegraphDurationSec - 0.1, state);
    expect(state.spawnTelegraphs.length).toBe(1);
    expect(state.enemies.length).toBe(0);

    spawnSystem.update(0.15, state);
    expect(state.enemies.length).toBe(1);
  });
});
