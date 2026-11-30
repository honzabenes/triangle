import { GAME_CONFIG } from '../../config/gameConfig';
import { Vec2 } from '../../math/Vec2';
import { ChaserEnemy } from './ChaserEnemy';
import { Enemy, type EnemyUpdateContext } from './Enemy';

export class SplitterEnemy extends Enemy {
  private readonly cfg = GAME_CONFIG.enemies.splitter;
  private readonly miniCfg = GAME_CONFIG.enemies.miniChaser;
  private arenaWidth: number = GAME_CONFIG.arena.width;
  private arenaHeight: number = GAME_CONFIG.arena.height;

  public constructor(position: Vec2) {
    const cfg = GAME_CONFIG.enemies.splitter;
    super({
      position,
      radius: cfg.radius,
      color: cfg.color,
      shape: 'hexagon',
      scoreValue: cfg.scoreValue,
    });
  }

  public override onLaserHit(beamDirection: Vec2): Enemy[] {
    const normals = Vec2.perpendiculars(beamDirection);
    const children: Enemy[] = [];
    for (const normal of normals) {
      const rawSpawnPos = Vec2.add(
        this.position,
        Vec2.scale(normal, this.cfg.splitPerpendicularOffset),
      );
      const spawnPos = Vec2.clampToRect(
        rawSpawnPos,
        this.miniCfg.radius,
        this.arenaWidth - this.miniCfg.radius,
        this.miniCfg.radius,
        this.arenaHeight - this.miniCfg.radius,
      );
      children.push(
        new ChaserEnemy({
          position: spawnPos,
          radius: this.miniCfg.radius,
          speed: this.miniCfg.speed,
          color: this.miniCfg.color,
          scoreValue: this.miniCfg.scoreValue,
          laserImmunitySec: this.miniCfg.gracePeriodSec,
          ejectVelocity: Vec2.scale(normal, this.miniCfg.ejectSpeed),
          ejectDurationSec: this.miniCfg.ejectDurationSec,
        }),
      );
    }
    return children;
  }

  protected override updateBehavior(dt: number, context: EnemyUpdateContext): void {
    this.arenaWidth = context.arenaWidth;
    this.arenaHeight = context.arenaHeight;
    this.rotation += this.cfg.spinSpeedRad * dt;

    if (context.playerPositions.length === 0) {
      return;
    }
    const target = Vec2.centroid(context.playerPositions);
    const toTarget = Vec2.sub(target, this.position);
    const dist = Vec2.length(toTarget);
    if (dist < 1e-6) {
      return;
    }
    const step = Math.min(this.cfg.speed * dt, dist);
    this.position = Vec2.add(this.position, Vec2.scale(Vec2.normalize(toTarget), step));
  }
}
