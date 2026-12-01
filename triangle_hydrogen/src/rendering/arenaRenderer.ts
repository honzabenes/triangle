import type { GameConfig } from '../config/gameConfig';
import type { GameSnapshot } from '../domain/model/gameState';
import { ENEMY_COLORS, PALETTE } from './palette';

export function renderArena(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  config: GameConfig,
  timeMs: number,
): void {
  const { width, height } = config.arena;

  ctx.fillStyle = PALETTE.background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = PALETTE.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 64; x < width; x += 64) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = 64; y < height; y += 64) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();

  ctx.strokeStyle = PALETTE.arenaBorder;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, width - 2, height - 2);

  renderSpawnTelegraphs(ctx, snapshot, timeMs);
}

function renderSpawnTelegraphs(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeMs: number,
): void {
  const pulse = 0.55 + 0.45 * Math.sin(timeMs * 0.02);

  for (const telegraph of snapshot.telegraphs) {
    const progress = 1 - telegraph.remainingTime / telegraph.totalTime;
    const radius = 8 + progress * 12;
    const color = ENEMY_COLORS[telegraph.type];

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(telegraph.borderPoint.x, telegraph.borderPoint.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(telegraph.borderPoint.x, telegraph.borderPoint.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
