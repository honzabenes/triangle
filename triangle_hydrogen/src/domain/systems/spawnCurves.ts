import type { GameConfig, SpawningConfig } from '../../config/gameConfig';
import type { Vec2 } from '../math/vec2';
import type { EnemyState } from '../model/entities';
import type { EnemyType } from '../model/types';
import type { IRandom } from '../ports/random';

interface EnemyWeight {
  readonly type: EnemyType;
  readonly weight: number;
}

export function computeSpawnInterval(elapsedSeconds: number, cfg: SpawningConfig): number {
  const interval = cfg.baseInterval / (1 + cfg.escalationRate * Math.max(0, elapsedSeconds));
  return Math.max(cfg.minInterval, interval);
}

export function getEnemyTypeWeights(elapsedSeconds: number): readonly EnemyWeight[] {
  if (elapsedSeconds < 15) {
    return [{ type: 'swarmer', weight: 1 }];
  }
  if (elapsedSeconds < 40) {
    return [
      { type: 'swarmer', weight: 0.7 },
      { type: 'brute', weight: 0.3 },
    ];
  }
  if (elapsedSeconds < 80) {
    return [
      { type: 'swarmer', weight: 0.5 },
      { type: 'brute', weight: 0.25 },
      { type: 'ranger', weight: 0.25 },
    ];
  }
  return [
    { type: 'swarmer', weight: 0.4 },
    { type: 'brute', weight: 0.3 },
    { type: 'ranger', weight: 0.3 },
  ];
}

export function pickEnemyType(elapsedSeconds: number, random: IRandom): EnemyType {
  const weights = getEnemyTypeWeights(elapsedSeconds);
  let roll = random.next();
  for (const entry of weights) {
    roll -= entry.weight;
    if (roll <= 0) {
      return entry.type;
    }
  }
  return weights[weights.length - 1].type;
}

export function createEnemy(
  id: number,
  type: EnemyType,
  position: Vec2,
  config: GameConfig,
): EnemyState {
  const stats = config.enemies[type];
  return {
    id,
    type,
    position,
    velocity: { x: 0, y: 0 },
    heading: 0,
    radius: stats.radius,
    hp: stats.hp,
    maxHp: stats.hp,
    burningThisTick: false,
    rangerPhase: 'moving',
    phaseTimer: 0,
    aimTarget: null,
  };
}
