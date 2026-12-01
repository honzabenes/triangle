import type { GameConfig } from '../../config/gameConfig';
import type { Vec2 } from '../math/vec2';
import type { EnemyState, PlayerState } from '../model/entities';

export interface EnemyUpdateContext {
  readonly dt: number;
  readonly players: readonly [PlayerState, PlayerState, PlayerState];
  readonly config: GameConfig;
  spawnProjectile(position: Vec2, velocity: Vec2): void;
}

export interface IEnemyBehavior {
  update(enemy: EnemyState, ctx: EnemyUpdateContext): void;
}
