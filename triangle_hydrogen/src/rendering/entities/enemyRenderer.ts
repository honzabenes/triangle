import type { EnemyState } from '../../domain/model/entities';
import { ENEMY_COLORS, PALETTE } from '../palette';

export function renderEnemy(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
  const baseColor = enemy.burningThisTick ? '#ffffff' : ENEMY_COLORS[enemy.type];
  ctx.save();

  if (enemy.type === 'ranger' && enemy.rangerPhase === 'aiming' && enemy.aimTarget) {
    ctx.strokeStyle = PALETTE.rangerAimLine;
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(enemy.position.x, enemy.position.y);
    ctx.lineTo(enemy.aimTarget.x, enemy.aimTarget.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  ctx.translate(enemy.position.x, enemy.position.y);
  ctx.fillStyle = baseColor;

  if (enemy.type === 'swarmer') {
    drawSwarmerShape(ctx, enemy);
  } else if (enemy.type === 'brute') {
    drawBruteShape(ctx, enemy);
  } else {
    drawRangerShape(ctx, enemy);
  }

  ctx.restore();
}

function drawSwarmerShape(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
  ctx.rotate(enemy.heading);
  const r = enemy.radius;
  ctx.beginPath();
  ctx.moveTo(r * 1.2, 0);
  ctx.lineTo(-r * 0.85, r * 0.85);
  ctx.lineTo(-r * 0.4, 0);
  ctx.lineTo(-r * 0.85, -r * 0.85);
  ctx.closePath();
  ctx.fill();
}

function drawBruteShape(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
  const r = enemy.radius;
  ctx.fillRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
  ctx.strokeStyle = '#fed7aa';
  ctx.lineWidth = 2;
  ctx.strokeRect(-r * 0.82, -r * 0.82, r * 1.64, r * 1.64);
  drawHpRing(ctx, enemy, r + 5, '#fef08a', 3);
}

function drawRangerShape(ctx: CanvasRenderingContext2D, enemy: EnemyState): void {
  const sides = 5;
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = enemy.heading + (i * Math.PI * 2) / sides;
    const x = Math.cos(angle) * enemy.radius;
    const y = Math.sin(angle) * enemy.radius;
    if (i === 0) {
      ctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
    }
  }
  ctx.closePath();
  ctx.fill();
  drawHpRing(ctx, enemy, enemy.radius + 4, '#f5d0fe', 2.5);
}

function drawHpRing(
  ctx: CanvasRenderingContext2D,
  enemy: EnemyState,
  radius: number,
  color: string,
  lineWidth: number,
): void {
  if (enemy.hp >= enemy.maxHp) {
    return;
  }
  const ratio = Math.max(0, enemy.hp / enemy.maxHp);
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(0, 0, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
  ctx.stroke();
}
