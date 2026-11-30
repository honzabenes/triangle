import { GAME_CONFIG } from '../../config/gameConfig';
import type { EnemyKind } from '../../core/types';
import type { Vec2 } from '../../math/Vec2';
import { ChaserEnemy } from './ChaserEnemy';
import { DasherEnemy } from './DasherEnemy';
import type { Enemy } from './Enemy';
import { SplitterEnemy } from './SplitterEnemy';

type EnemyCreator = (position: Vec2) => Enemy;

const ENEMY_CREATORS: Record<EnemyKind, EnemyCreator> = {
  chaser: (position) =>
    new ChaserEnemy({
      position,
      radius: GAME_CONFIG.enemies.chaser.radius,
      speed: GAME_CONFIG.enemies.chaser.speed,
      color: GAME_CONFIG.enemies.chaser.color,
      scoreValue: GAME_CONFIG.enemies.chaser.scoreValue,
    }),
  dasher: (position) => new DasherEnemy(position),
  splitter: (position) => new SplitterEnemy(position),
};

const ENEMY_COLORS: Record<EnemyKind, string> = {
  chaser: GAME_CONFIG.enemies.chaser.color,
  dasher: GAME_CONFIG.enemies.dasher.color,
  splitter: GAME_CONFIG.enemies.splitter.color,
};

export const EnemyFactory = {
  create(kind: EnemyKind, position: Vec2): Enemy {
    return ENEMY_CREATORS[kind](position);
  },

  colorForKind(kind: EnemyKind): string {
    return ENEMY_COLORS[kind];
  },
};
