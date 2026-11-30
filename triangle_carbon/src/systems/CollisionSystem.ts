import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState } from '../core/GameState';
import type { FatalHitInfo } from '../core/types';
import type { Enemy } from '../entities/enemies/Enemy';
import {
  closestPointOnSegment,
  segmentIntersectsCircle,
  sweptCircleIntersectsSegment,
} from '../math/geometry';
import { Vec2 } from '../math/Vec2';

export interface CollisionResult {
  readonly fatalHit: FatalHitInfo | null;
  readonly killsThisStep: number;
}

export class CollisionSystem {
  public update(state: GameState): CollisionResult {
    const fatalHit = this.detectPlayerHit(state);
    if (fatalHit !== null) {
      return { fatalHit, killsThisStep: 0 };
    }

    const surviving: Enemy[] = [];
    const spawnedChildren: Enemy[] = [];
    let killsThisStep = 0;

    for (const enemy of state.enemies) {
      const slicingBeam = enemy.isLaserVulnerable()
        ? this.findSlicingBeam(enemy, state)
        : null;

      if (slicingBeam !== null) {
        killsThisStep += 1;
        state.kills += 1;
        state.score += enemy.scoreValue;
        state.killEffects.push({
          position: enemy.position,
          color: enemy.color,
          baseRadius: enemy.radius,
          elapsed: 0,
          duration: GAME_CONFIG.timing.killRingDurationSec,
        });
        const children = enemy.onLaserHit(slicingBeam);
        spawnedChildren.push(...children);
      } else {
        surviving.push(enemy);
      }
    }

    if (killsThisStep > 0 || spawnedChildren.length > 0) {
      state.enemies = [...surviving, ...spawnedChildren];
    }

    return { fatalHit: null, killsThisStep };
  }

  private detectPlayerHit(state: GameState): FatalHitInfo | null {
    for (const player of state.players) {
      for (const enemy of state.enemies) {
        const combinedRadius = player.radius + enemy.radius;
        if (
          segmentIntersectsCircle(
            enemy.prevPosition,
            enemy.position,
            player.position,
            combinedRadius,
          )
        ) {
          const enemyClosest = closestPointOnSegment(
            player.position,
            enemy.prevPosition,
            enemy.position,
          );
          const dir = Vec2.normalize(Vec2.sub(enemyClosest, player.position));
          const contactPoint =
            Vec2.lengthSq(dir) < 1e-6
              ? player.position
              : Vec2.add(player.position, Vec2.scale(dir, player.radius));
          return {
            playerIndex: player.index,
            playerPosition: player.position,
            enemyPosition: enemy.position,
            contactPoint,
          };
        }
      }
    }
    return null;
  }

  private findSlicingBeam(enemy: Enemy, state: GameState): Vec2 | null {
    for (const beam of state.beams) {
      if (!beam.isLethal()) {
        continue;
      }
      const effectiveRadius = enemy.radius + beam.width * 0.5;
      if (
        sweptCircleIntersectsSegment(
          beam.start,
          beam.end,
          enemy.prevPosition,
          enemy.position,
          effectiveRadius,
        )
      ) {
        return beam.direction();
      }
    }
    return null;
  }
}
