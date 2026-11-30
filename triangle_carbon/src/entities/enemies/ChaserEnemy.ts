import { Vec2 } from '../../math/Vec2';
import { Enemy, type EnemyUpdateContext } from './Enemy';

export interface ChaserEnemyParams {
  readonly position: Vec2;
  readonly radius: number;
  readonly speed: number;
  readonly color: string;
  readonly scoreValue: number;
  readonly laserImmunitySec?: number;
  readonly ejectVelocity?: Vec2;
  readonly ejectDurationSec?: number;
}

export class ChaserEnemy extends Enemy {
  private readonly speed: number;
  private readonly ejectVelocity: Vec2;
  private ejectRemainingSec: number;

  public constructor(params: ChaserEnemyParams) {
    super({
      position: params.position,
      radius: params.radius,
      color: params.color,
      shape: 'circle',
      scoreValue: params.scoreValue,
      laserImmunitySec: params.laserImmunitySec,
    });
    this.speed = params.speed;
    this.ejectVelocity = params.ejectVelocity ?? Vec2.zero();
    this.ejectRemainingSec = params.ejectDurationSec ?? 0;
  }

  public override onLaserHit(_beamDirection: Vec2): Enemy[] {
    return [];
  }

  protected override updateBehavior(dt: number, context: EnemyUpdateContext): void {
    let remainingDt = dt;
    if (this.ejectRemainingSec > 0) {
      const ejectStep = Math.min(remainingDt, this.ejectRemainingSec);
      const next = Vec2.add(this.position, Vec2.scale(this.ejectVelocity, ejectStep));
      this.position = Vec2.clampToRect(
        next,
        this.radius,
        context.arenaWidth - this.radius,
        this.radius,
        context.arenaHeight - this.radius,
      );
      this.ejectRemainingSec -= ejectStep;
      remainingDt -= ejectStep;
    }

    if (remainingDt <= 0) {
      return;
    }

    const target = this.findNearestPlayer(context.playerPositions);
    if (!target) {
      return;
    }
    const toTarget = Vec2.sub(target, this.position);
    const dist = Vec2.length(toTarget);
    if (dist < 1e-6) {
      return;
    }
    const step = Math.min(this.speed * remainingDt, dist);
    this.position = Vec2.add(this.position, Vec2.scale(Vec2.normalize(toTarget), step));
  }
}
