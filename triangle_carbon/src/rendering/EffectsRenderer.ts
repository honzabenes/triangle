import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState } from '../core/GameState';
import type { FatalHitInfo } from '../core/types';
import { clamp } from '../math/geometry';

export class EffectsRenderer {
  public drawTriangleFill(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    if (!state.beams.every((b) => b.isLethal())) return;
    const [p0, p1, p2] = state.players;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(p0.position.x, p0.position.y);
    ctx.lineTo(p1.position.x, p1.position.y);
    ctx.lineTo(p2.position.x, p2.position.y);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 245, 255, 0.032)';
    ctx.fill();
    ctx.restore();
  }

  public drawBeams(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    const { maxLength, flickerThresholdRatio } = GAME_CONFIG.laser;
    for (const beam of state.beams) {
      const [idxA, idxB] = beam.playerIndices;
      const colorA = state.players[idxA]?.color ?? '#00f5ff';
      const colorB = state.players[idxB]?.color ?? '#ff2a85';

      ctx.save();
      if (beam.status === 'INACTIVE') {
        ctx.setLineDash([7, 11]);
        this.strokeSegment(ctx, beam.start.x, beam.start.y, beam.end.x, beam.end.y, 'rgba(140, 165, 205, 0.2)', 1.5);
        ctx.restore();
        continue;
      }

      const ratio = beam.tensionRatio(maxLength);
      let alpha = 0.95 - ratio * 0.18;
      let widthScale = 1 - ratio * 0.22;
      if (beam.status === 'FLICKERING') {
        const tension = clamp((ratio - flickerThresholdRatio) / (1 - flickerThresholdRatio), 0, 1);
        const wave = Math.sin(state.visualTime * (36 + tension * 48));
        alpha = wave > -0.25 ? 0.85 - tension * 0.25 : 0.22;
        widthScale = wave > 0 ? 0.9 : 0.45;
      }

      const stroke = beam.length > 1 ? this.gradient(ctx, beam.start.x, beam.start.y, beam.end.x, beam.end.y, colorA, colorB) : colorA;
      ctx.lineCap = 'round';
      ctx.globalAlpha = alpha * 0.38;
      this.strokeSegment(ctx, beam.start.x, beam.start.y, beam.end.x, beam.end.y, stroke, beam.width * 2.2 * widthScale);
      ctx.globalAlpha = alpha;
      this.strokeSegment(ctx, beam.start.x, beam.start.y, beam.end.x, beam.end.y, stroke, beam.width * widthScale);
      ctx.globalAlpha = alpha * 0.9;
      this.strokeSegment(ctx, beam.start.x, beam.start.y, beam.end.x, beam.end.y, '#ffffff', Math.max(1.5, beam.width * 0.32 * widthScale));
      ctx.restore();
    }
  }

  public drawSpawnTelegraphs(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    const { width, height } = GAME_CONFIG.arena;
    for (const tg of state.spawnTelegraphs) {
      const progress = clamp(tg.elapsed / tg.duration, 0, 1);
      const pulse = 0.55 + 0.45 * Math.sin(progress * Math.PI * 6);
      const cx = clamp(tg.position.x, 24, width - 24);
      const cy = clamp(tg.position.y, 24, height - 24);

      ctx.save();
      ctx.globalAlpha = 0.45 + 0.5 * pulse;
      this.strokeRing(ctx, cx, cy, 22 * (1 - progress * 0.55), tg.color, 2);
      ctx.strokeStyle = tg.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 9);
      ctx.lineTo(cx + 9, cy);
      ctx.lineTo(cx, cy + 9);
      ctx.lineTo(cx - 9, cy);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = tg.color;
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', cx, cy + 0.5);
      ctx.restore();
    }
  }

  public drawAimTelegraphs(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    for (const enemy of state.enemies) {
      const aim = enemy.getAimTelegraph();
      if (!aim) continue;
      const pulse = 0.4 + 0.5 * Math.abs(Math.sin(aim.progress * Math.PI * 5));
      ctx.save();
      ctx.globalAlpha = 0.35 + 0.55 * aim.progress * pulse;
      ctx.setLineDash([8, 6]);
      this.strokeSegment(ctx, aim.origin.x, aim.origin.y, aim.target.x, aim.target.y, enemy.color, 2 + aim.progress * 1.5);
      ctx.setLineDash([]);
      this.strokeRing(ctx, aim.origin.x, aim.origin.y, enemy.radius + 6 * (1 - aim.progress), enemy.color, 2);
      ctx.restore();
    }
  }

  public drawKillEffects(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    for (const fx of state.killEffects) {
      const t = clamp(fx.elapsed / fx.duration, 0, 1);
      const r = fx.baseRadius * (1 + t * 1.9);
      ctx.save();
      ctx.globalAlpha = 1 - t;
      this.strokeRing(ctx, fx.position.x, fx.position.y, r, fx.color, 3.5 * (1 - t * 0.6));
      this.strokeRing(ctx, fx.position.x, fx.position.y, r * 0.65, '#ffffff', 1.5);
      ctx.restore();
    }
  }

  public drawFatalHighlight(ctx: CanvasRenderingContext2D, hit: FatalHitInfo, visualTime: number): void {
    const pulse = 0.65 + 0.35 * Math.sin(visualTime * 45);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 45, 85, ${pulse})`;
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, GAME_CONFIG.arena.width - 6, GAME_CONFIG.arena.height - 6);
    this.strokeRing(ctx, hit.contactPoint.x, hit.contactPoint.y, 26 * pulse, '#ffffff', 3);
    this.strokeRing(ctx, hit.contactPoint.x, hit.contactPoint.y, 12, '#ff2a55', 3);
    ctx.restore();
  }

  private strokeSegment(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, style: string | CanvasGradient, width: number): void {
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }

  private strokeRing(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, width: number): void {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  private gradient(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, c0: string, c1: string): CanvasGradient {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, c0);
    g.addColorStop(1, c1);
    return g;
  }
}
