import { normalize, scale, sub } from '../math/vec2';
import type { EnemyState } from '../model/entities';
import type { EnemyUpdateContext, IEnemyBehavior } from '../ports/enemyBehavior';
import { findNearestPlayer } from './targetFinder';

export class SwarmerBehavior implements IEnemyBehavior {
  update(enemy: EnemyState, ctx: EnemyUpdateContext): void {
    const { player } = findNearestPlayer(enemy.position, ctx.players);
    const dir = normalize(sub(player.position, enemy.position));
    enemy.velocity = scale(dir, ctx.config.enemies.swarmer.speed);
    enemy.heading = Math.atan2(dir.y, dir.x);
  }
}
