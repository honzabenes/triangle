import type { ArenaConfig } from '../../config/gameConfig';
import { normalize, scale, sub, ZERO_VEC2 } from '../math/vec2';
import type { Vec2 } from '../math/vec2';
import type { EnemyState } from '../model/entities';
import type { EnemyUpdateContext, IEnemyBehavior } from '../ports/enemyBehavior';
import { findNearestPlayer } from './targetFinder';

function isInsideArena(pos: Vec2, radius: number, arena: ArenaConfig): boolean {
  return (
    pos.x >= radius &&
    pos.x <= arena.width - radius &&
    pos.y >= radius &&
    pos.y <= arena.height - radius
  );
}

export class RangerBehavior implements IEnemyBehavior {
  update(enemy: EnemyState, ctx: EnemyUpdateContext): void {
    const rangerCfg = ctx.config.enemies.ranger;

    if (enemy.rangerPhase === 'aiming') {
      enemy.velocity = ZERO_VEC2;
      enemy.phaseTimer -= ctx.dt;
      if (enemy.phaseTimer <= 0 && enemy.aimTarget !== null) {
        const shotDir = normalize(sub(enemy.aimTarget, enemy.position));
        const boltVel = scale(shotDir, rangerCfg.projectileSpeed);
        ctx.spawnProjectile(enemy.position, boltVel);
        enemy.aimTarget = null;
        enemy.rangerPhase = 'cooldown';
        enemy.phaseTimer = rangerCfg.cooldownDuration;
      }
      return;
    }

    if (enemy.rangerPhase === 'cooldown') {
      enemy.velocity = ZERO_VEC2;
      enemy.phaseTimer -= ctx.dt;
      if (enemy.phaseTimer <= 0) {
        enemy.rangerPhase = 'moving';
      }
      return;
    }

    const { player, distanceSq } = findNearestPlayer(enemy.position, ctx.players);
    const toTarget = sub(player.position, enemy.position);
    const dir = normalize(toTarget);
    enemy.heading = Math.atan2(dir.y, dir.x);

    const inside = isInsideArena(enemy.position, enemy.radius, ctx.config.arena);
    const maxRangeSq = rangerCfg.preferredMaxDist * rangerCfg.preferredMaxDist;

    if (inside && distanceSq <= maxRangeSq) {
      enemy.velocity = ZERO_VEC2;
      enemy.aimTarget = player.position;
      enemy.rangerPhase = 'aiming';
      enemy.phaseTimer = rangerCfg.aimDuration;
      return;
    }

    enemy.velocity = scale(dir, rangerCfg.speed);
  }
}
