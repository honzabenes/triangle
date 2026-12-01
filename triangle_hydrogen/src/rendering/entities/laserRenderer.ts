import type { LaserEdge, PlayerState } from '../../domain/model/entities';
import { PALETTE } from '../palette';

export function renderTriangleFill(
  ctx: CanvasRenderingContext2D,
  players: readonly [PlayerState, PlayerState, PlayerState],
  lasers: readonly [LaserEdge, LaserEdge, LaserEdge],
): void {
  if (lasers.some((edge) => edge.status === 'broken')) {
    return;
  }
  ctx.fillStyle = PALETTE.triangleFill;
  ctx.beginPath();
  ctx.moveTo(players[0].position.x, players[0].position.y);
  ctx.lineTo(players[1].position.x, players[1].position.y);
  ctx.lineTo(players[2].position.x, players[2].position.y);
  ctx.closePath();
  ctx.fill();
}

export function renderLasers(
  ctx: CanvasRenderingContext2D,
  lasers: readonly [LaserEdge, LaserEdge, LaserEdge],
  timeMs: number,
): void {
  const flicker = 0.65 + 0.35 * Math.sin(timeMs * 0.03);

  for (const edge of lasers) {
    ctx.save();
    ctx.lineCap = 'round';

    if (edge.status === 'broken') {
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = PALETTE.laserBroken;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(edge.start.x, edge.start.y);
      ctx.lineTo(edge.end.x, edge.end.y);
      ctx.stroke();
      ctx.restore();
      continue;
    }

    const isWarning = edge.status === 'warning';
    if (isWarning) {
      ctx.globalAlpha = flicker;
      ctx.setLineDash([12, 5]);
    }

    ctx.strokeStyle = isWarning ? PALETTE.laserWarningGlow : PALETTE.laserActiveGlow;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(edge.start.x, edge.start.y);
    ctx.lineTo(edge.end.x, edge.end.y);
    ctx.stroke();

    ctx.strokeStyle = isWarning ? PALETTE.laserWarningCore : PALETTE.laserActiveCore;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(edge.start.x, edge.start.y);
    ctx.lineTo(edge.end.x, edge.end.y);
    ctx.stroke();
    ctx.restore();
  }
}
