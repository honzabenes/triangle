import type { AimTelegraph, EnemyShape, ICollidable } from '../../core/types';
import { Vec2 } from '../../math/Vec2';

export interface EnemyUpdateContext {
  readonly playerPositions: readonly Vec2[];
  readonly arenaWidth: number;
  readonly arenaHeight: number;
}

export interface EnemyBaseParams {
  readonly position: Vec2;
  readonly radius: number;
  readonly color: string;
  readonly shape: EnemyShape;
  readonly scoreValue: number;
  readonly laserImmunitySec?: number;
}

export abstract class Enemy implements ICollidable {
  public position: Vec2;
  public prevPosition: Vec2;
  public readonly radius: number;
  public readonly color: string;
  public readonly shape: EnemyShape;
  public readonly scoreValue: number;
  public rotation = 0;
  private laserImmunityRemaining: number;

  protected constructor(params: EnemyBaseParams) {
    this.position = params.position;
    this.prevPosition = params.position;
    this.radius = params.radius;
    this.color = params.color;
    this.shape = params.shape;
    this.scoreValue = params.scoreValue;
    this.laserImmunityRemaining = params.laserImmunitySec ?? 0;
  }

  public update(dt: number, context: EnemyUpdateContext): void {
    this.prevPosition = this.position;
    this.laserImmunityRemaining = Math.max(0, this.laserImmunityRemaining - dt);
    this.updateBehavior(dt, context);
  }

  public isLaserVulnerable(): boolean {
    return this.laserImmunityRemaining <= 0;
  }

  public getAimTelegraph(): AimTelegraph | null {
    return null;
  }

  public abstract onLaserHit(beamDirection: Vec2): Enemy[];

  protected abstract updateBehavior(dt: number, context: EnemyUpdateContext): void;

  protected findNearestPlayer(positions: readonly Vec2[]): Vec2 | null {
    let best: Vec2 | null = null;
    let bestDistSq = Number.POSITIVE_INFINITY;
    for (const candidate of positions) {
      const distSq = Vec2.distanceSq(this.position, candidate);
      if (distSq < bestDistSq) {
        bestDistSq = distSq;
        best = candidate;
      }
    }
    return best;
  }
}
