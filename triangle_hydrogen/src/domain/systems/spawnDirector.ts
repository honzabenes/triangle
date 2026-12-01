import type { GameConfig } from '../../config/gameConfig';
import { clampPointToBounds } from '../math/geometry';
import { distanceSq } from '../math/vec2';
import type { Vec2 } from '../math/vec2';
import type { PlayerState } from '../model/entities';
import type { GameState } from '../model/gameState';
import type { IRandom } from '../ports/random';
import { computeSpawnInterval, createEnemy, pickEnemyType } from './spawnCurves';

function samplePerimeterCandidate(
  config: GameConfig,
  random: IRandom,
): { borderPoint: Vec2; spawnPoint: Vec2 } {
  const { width, height } = config.arena;
  const offset = config.spawning.offEdgeOffset;
  const edge = random.int(0, 4);

  let spawnPoint: Vec2;
  switch (edge) {
    case 0:
      spawnPoint = { x: random.range(0, width), y: -offset };
      break;
    case 1:
      spawnPoint = { x: width + offset, y: random.range(0, height) };
      break;
    case 2:
      spawnPoint = { x: random.range(0, width), y: height + offset };
      break;
    default:
      spawnPoint = { x: -offset, y: random.range(0, height) };
      break;
  }

  return {
    borderPoint: clampPointToBounds(spawnPoint, 0, 0, width, height),
    spawnPoint,
  };
}

function minPlayerDistSq(
  point: Vec2,
  players: readonly [PlayerState, PlayerState, PlayerState],
): number {
  let minSq = Infinity;
  for (const player of players) {
    const dSq = distanceSq(point, player.position);
    if (dSq < minSq) {
      minSq = dSq;
    }
  }
  return minSq;
}

function pickSafeSpawnCandidate(
  state: GameState,
  config: GameConfig,
  random: IRandom,
): { borderPoint: Vec2; spawnPoint: Vec2 } {
  const minSafeSq = config.spawning.minSafePlayerDist * config.spawning.minSafePlayerDist;
  let fallback = samplePerimeterCandidate(config, random);
  let bestDistSq = minPlayerDistSq(fallback.borderPoint, state.players);

  if (bestDistSq >= minSafeSq) {
    return fallback;
  }

  for (let i = 1; i < config.spawning.maxSafeAttempts; i++) {
    const candidate = samplePerimeterCandidate(config, random);
    const dSq = minPlayerDistSq(candidate.borderPoint, state.players);
    if (dSq >= minSafeSq) {
      return candidate;
    }
    if (dSq > bestDistSq) {
      bestDistSq = dSq;
      fallback = candidate;
    }
  }

  return fallback;
}

/** Advances spawn telegraphs, completes delayed enemy entries, and schedules new spawns. */
export function updateSpawning(
  state: GameState,
  dt: number,
  config: GameConfig,
  random: IRandom,
): void {
  const pending = [];
  for (const telegraph of state.telegraphs) {
    telegraph.remainingTime -= dt;
    if (telegraph.remainingTime <= 0) {
      if (state.enemies.length < config.spawning.maxActiveEnemies) {
        state.enemies.push(
          createEnemy(state.nextEntityId++, telegraph.type, telegraph.spawnPoint, config),
        );
      }
    } else {
      pending.push(telegraph);
    }
  }
  state.telegraphs = pending;

  state.spawnCooldown -= dt;
  const totalIncoming = state.enemies.length + state.telegraphs.length;
  if (state.spawnCooldown <= 0 && totalIncoming < config.spawning.maxActiveEnemies) {
    const type = pickEnemyType(state.elapsedSurvival, random);
    const { borderPoint, spawnPoint } = pickSafeSpawnCandidate(state, config, random);
    state.telegraphs.push({
      id: state.nextEntityId++,
      type,
      borderPoint,
      spawnPoint,
      remainingTime: config.spawning.telegraphDuration,
      totalTime: config.spawning.telegraphDuration,
    });
    state.spawnCooldown = computeSpawnInterval(state.elapsedSurvival, config.spawning);
  }
}
