import { GAME_CONFIG } from '../../config/gameConfig';
import type { AimTelegraph } from '../../core/types';
import { rayRectExit } from '../../math/geometry';
import { Vec2 } from '../../math/Vec2';
import { Enemy, type EnemyUpdateContext } from './Enemy';

type DasherPhase = 'ENTERING' | 'AIMING' | 'DASHING' | 'RECOVERING';

export class DasherEnemy extends Enemy {
  private readonly cfg = GAME_CONFIG.enemies.dasher;
  private phase: DasherPhase = 'ENTERING';
  private phaseTimer: number;
  private dashDirection: Vec2 = { x: 1, y: 0 };
  private aimTargetPoint: Vec2;

  public constructor(position: Vec2) {
    const cfg = GAME_CONFIG.enemies.dasher;
    super({
      position,
      radius: cfg.radius,
      color: cfg.color,
      shape: 'diamond',
      scoreValue: cfg.scoreValue,
    });
    this.phaseTimer = cfg.entryDurationSec;
    this.aimTargetPoint = position;
  }

  public override getAimTelegraph(): AimTelegraph | null {
    if (this.phase !== 'AIMING') {
      return null;
    }
    const progress = 1 - Math.max(0, this.phaseTimer / this.cfg.aimDurationSec);
    return {
      origin: this.position,
      target: this.aimTargetPoint,
      progress: Math.min(1, Math.max(0, progress)),
    };
  }

  public override onLaserHit(_beamDirection: Vec2): Enemy[] {
    return [];
  }

  protected override updateBehavior(dt: number, context: EnemyUpdateContext): void {
    this.phaseTimer -= dt;
    if (this.phase === 'ENTERING' || this.phase === 'RECOVERING') {
      this.driftTowardTarget(dt, context);
      if (this.phaseTimer <= 0) {
        this.beginAiming(context);
      }
      return;
    }

    if (this.phase === 'AIMING') {
      if (this.phaseTimer <= 0) {
        this.phase = 'DASHING';
        this.phaseTimer = this.cfg.maxDashDurationSec;
      }
      return;
    }

    this.advanceDash(dt, context);
  }

  private driftTowardTarget(dt: number, context: EnemyUpdateContext): void {
    const center = { x: context.arenaWidth * 0.5, y: context.arenaHeight * 0.5 };
    const target = this.findNearestPlayer(context.playerPositions) ?? center;
    const dir = Vec2.normalize(Vec2.sub(target, this.position));
    const safeDir = Vec2.lengthSq(dir) < 1e-6 ? { x: 1, y: 0 } : dir;
    this.rotation = Math.atan2(safeDir.y, safeDir.x);
    this.position = Vec2.add(this.position, Vec2.scale(safeDir, this.cfg.entrySpeed * dt));
    if (this.phase === 'RECOVERING') {
      this.position = Vec2.clampToRect(
        this.position,
        this.radius,
        context.arenaWidth - this.radius,
        this.radius,
        context.arenaHeight - this.radius,
      );
    }
  }

  private beginAiming(context: EnemyUpdateContext): void {
    const center = { x: context.arenaWidth * 0.5, y: context.arenaHeight * 0.5 };
    const target = this.findNearestPlayer(context.playerPositions) ?? center;
    const rawDir = Vec2.normalize(Vec2.sub(target, this.position));
    this.dashDirection =
      Vec2.lengthSq(rawDir) < 1e-6
        ? Vec2.normalize(Vec2.sub(center, this.position))
        : rawDir;
    if (Vec2.lengthSq(this.dashDirection) < 1e-6) {
      this.dashDirection = { x: 1, y: 0 };
    }
    this.rotation = Math.atan2(this.dashDirection.y, this.dashDirection.x);
    this.aimTargetPoint = rayRectExit(
      this.position,
      this.dashDirection,
      context.arenaWidth,
      context.arenaHeight,
    );
    this.phase = 'AIMING';
    this.phaseTimer = this.cfg.aimDurationSec;
  }

  private advanceDash(dt: number, context: EnemyUpdateContext): void {
    let remainingDist = this.cfg.dashSpeed * dt;
    while (remainingDist > 0) {
      const stepDist = Math.min(remainingDist, this.cfg.maxSubstepDisplacement);
      remainingDist -= stepDist;
      const next = Vec2.add(this.position, Vec2.scale(this.dashDirection, stepDist));
      const hitWall =
        (next.x <= this.radius && this.dashDirection.x < 0) ||
        (next.x >= context.arenaWidth - this.radius && this.dashDirection.x > 0) ||
        (next.y <= this.radius && this.dashDirection.y < 0) ||
        (next.y >= context.arenaHeight - this.radius && this.dashDirection.y > 0);
      this.position = Vec2.clampToRect(
        next,
        this.radius,
        context.arenaWidth - this.radius,
        this.radius,
        context.arenaHeight - this.radius,
      );
      if (hitWall || this.phaseTimer <= 0) {
        this.phase = 'RECOVERING';
        this.phaseTimer = this.cfg.recoverDurationSec;
        return;
      }
    }
  }
}
