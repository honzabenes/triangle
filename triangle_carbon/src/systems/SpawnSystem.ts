import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState } from '../core/GameState';
import type { EnemyKind, SpawnTelegraph } from '../core/types';
import { EnemyFactory } from '../entities/enemies/EnemyFactory';
import type { Vec2 } from '../math/Vec2';

export interface SpawnWeights {
  readonly chaser: number;
  readonly dasher: number;
  readonly splitter: number;
}

export function computeSpawnInterval(elapsedSec: number): number {
  const cfg = GAME_CONFIG.spawn;
  const clampedTime = Math.max(0, elapsedSec);
  return (
    cfg.minIntervalSec +
    (cfg.initialIntervalSec - cfg.minIntervalSec) * Math.exp(-cfg.decayRate * clampedTime)
  );
}

export function getSpawnWeights(elapsedSec: number): SpawnWeights {
  const cfg = GAME_CONFIG.spawn;
  if (elapsedSec < cfg.phase1EndSec) {
    return cfg.phase1Weights;
  }
  if (elapsedSec < cfg.phase2EndSec) {
    return cfg.phase2Weights;
  }
  return cfg.phase3Weights;
}

export function selectEnemyKind(weights: SpawnWeights, roll: number): EnemyKind {
  const clampedRoll = Math.min(0.999999, Math.max(0, roll));
  if (clampedRoll < weights.chaser) {
    return 'chaser';
  }
  if (clampedRoll < weights.chaser + weights.dasher) {
    return 'dasher';
  }
  return 'splitter';
}

export function samplePerimeterPosition(
  width: number,
  height: number,
  margin: number,
  edgeRoll: number,
  offsetRoll: number,
): Vec2 {
  const horizSpan = Math.max(1, width - margin * 2);
  const vertSpan = Math.max(1, height - margin * 2);
  const perimeter = (horizSpan + vertSpan) * 2;
  const pick = Math.min(0.999999, Math.max(0, edgeRoll)) * perimeter;
  const t = Math.min(1, Math.max(0, offsetRoll));

  if (pick < horizSpan) {
    return { x: margin + t * horizSpan, y: 0 };
  }
  if (pick < horizSpan * 2) {
    return { x: margin + t * horizSpan, y: height };
  }
  if (pick < horizSpan * 2 + vertSpan) {
    return { x: 0, y: margin + t * vertSpan };
  }
  return { x: width, y: margin + t * vertSpan };
}

export class SpawnSystem {
  private timerSec: number = GAME_CONFIG.spawn.firstSpawnDelaySec;
  private readonly rng: () => number;

  public constructor(rng: () => number = Math.random) {
    this.rng = rng;
  }

  public reset(): void {
    this.timerSec = GAME_CONFIG.spawn.firstSpawnDelaySec;
  }

  public update(dt: number, state: GameState): void {
    const activeTelegraphs: SpawnTelegraph[] = [];
    for (const telegraph of state.spawnTelegraphs) {
      telegraph.elapsed += dt;
      if (telegraph.elapsed >= telegraph.duration) {
        state.enemies.push(EnemyFactory.create(telegraph.kind, telegraph.position));
      } else {
        activeTelegraphs.push(telegraph);
      }
    }
    state.spawnTelegraphs = activeTelegraphs;

    this.timerSec -= dt;
    while (this.timerSec <= 0) {
      const weights = getSpawnWeights(state.survivalTime);
      const kind = selectEnemyKind(weights, this.rng());
      const position = samplePerimeterPosition(
        GAME_CONFIG.arena.width,
        GAME_CONFIG.arena.height,
        GAME_CONFIG.spawn.perimeterCornerMargin,
        this.rng(),
        this.rng(),
      );
      state.spawnTelegraphs.push({
        position,
        kind,
        color: EnemyFactory.colorForKind(kind),
        elapsed: 0,
        duration: GAME_CONFIG.spawn.telegraphDurationSec,
      });
      this.timerSec += computeSpawnInterval(state.survivalTime);
    }
  }
}
