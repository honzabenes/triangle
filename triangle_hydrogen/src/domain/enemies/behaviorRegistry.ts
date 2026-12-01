import type { EnemyType } from '../model/types';
import type { IEnemyBehavior } from '../ports/enemyBehavior';
import { BruteBehavior } from './bruteBehavior';
import { RangerBehavior } from './rangerBehavior';
import { SwarmerBehavior } from './swarmerBehavior';

export function createBehaviorRegistry(): ReadonlyMap<EnemyType, IEnemyBehavior> {
  return new Map<EnemyType, IEnemyBehavior>([
    ['swarmer', new SwarmerBehavior()],
    ['brute', new BruteBehavior()],
    ['ranger', new RangerBehavior()],
  ]);
}
