import type { PlayerState } from '../domain/model/entities';
import type { GameSnapshot } from '../domain/model/gameState';
import { renderEnemy } from './entities/enemyRenderer';
import { renderLasers, renderTriangleFill } from './entities/laserRenderer';
import { PALETTE, PLAYER_COLORS } from './palette';

export function renderEntities(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeMs: number,
): void {
  renderTriangleFill(ctx, snapshot.players, snapshot.lasers);
  renderLasers(ctx, snapshot.lasers, timeMs);
  renderParticles(ctx, snapshot);
  renderProjectiles(ctx, snapshot);
  for (const enemy of snapshot.enemies) {
    renderEnemy(ctx, enemy);
  }
  const showTags = snapshot.phase === 'countdown' || snapshot.phase === 'lobby';
  for (const player of snapshot.players) {
    renderPlayer(ctx, player, showTags);
  }
  renderDeathHighlight(ctx, snapshot, timeMs);
}

function renderPlayer(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  showTag: boolean,
): void {
  const color = PLAYER_COLORS[player.id];
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(player.position.x, player.position.y, player.radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#0d1117';
  ctx.font = 'bold 11px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`P${player.id + 1}`, player.position.x, player.position.y + 0.5);

  if (showTag) {
    ctx.fillStyle = color;
    ctx.font = '11px ui-monospace, monospace';
    ctx.fillText(`P${player.id + 1}`, player.position.x, player.position.y - player.radius - 10);
  }
  ctx.restore();
}

function renderProjectiles(ctx: CanvasRenderingContext2D, snapshot: GameSnapshot): void {
  for (const proj of snapshot.projectiles) {
    ctx.save();
    ctx.fillStyle = PALETTE.projectileFill;
    ctx.shadowColor = PALETTE.projectileGlow;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(proj.position.x, proj.position.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderParticles(ctx: CanvasRenderingContext2D, snapshot: GameSnapshot): void {
  for (const p of snapshot.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.remainingLife / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.position.x, p.position.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function renderDeathHighlight(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  timeMs: number,
): void {
  const hit = snapshot.deathHighlight;
  if (!hit || snapshot.phase !== 'game_over') {
    return;
  }
  const pulse = 6 + 4 * Math.sin(timeMs * 0.025);
  ctx.save();
  ctx.strokeStyle = PALETTE.deathRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(hit.playerPosition.x, hit.playerPosition.y, 20 + pulse, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(hit.hazardPosition.x, hit.hazardPosition.y, hit.hazardRadius + 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}
