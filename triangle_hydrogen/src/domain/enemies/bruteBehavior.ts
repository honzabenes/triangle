import { normalize, scale, sub } from '../math/vec2';
import type { EnemyState } from '../model/entities';
import type { EnemyUpdateContext, IEnemyBehavior } from '../ports/enemyBehavior';
import { findNearestPlayer } from './targetFinder';

export class BruteBehavior implements IEnemyBehavior {
  update(enemy: EnemyState, ctx: EnemyUpdateContext): void {
    const { player } = findNearestPlayer(enemy.position, ctx.players);
    const dir = normalize(sub(player.position, enemy.position));
    const bruteCfg = ctx.config.enemies.brute;
    const speed = enemy.burningThisTick
      ? bruteCfg.speed * bruteCfg.burnSpeedMultiplier
      : bruteCfg.speed;

    enemy.velocity = scale(dir, speed);
    enemy.heading = Math.atan2(dir.y, dir.x);
  }
}
