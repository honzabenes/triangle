import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState } from '../core/GameState';
import type { Enemy } from '../entities/enemies/Enemy';
import type { Player } from '../entities/Player';
import { EffectsRenderer } from './EffectsRenderer';
import { HudRenderer } from './HudRenderer';
import type { IRenderer } from './IRenderer';

export class CanvasRenderer implements IRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly effects = new EffectsRenderer();
  private readonly hud = new HudRenderer();

  public constructor(canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Failed to acquire 2D canvas rendering context.');
    }
    this.canvas = canvas;
    this.ctx = context;
  }

  public resize(viewportWidth: number, viewportHeight: number, devicePixelRatio: number): void {
    const { width, height, viewportMarginPx } = GAME_CONFIG.arena;
    const availW = Math.max(160, viewportWidth - viewportMarginPx * 2);
    const availH = Math.max(90, viewportHeight - viewportMarginPx * 2);
    const scale = Math.min(availW / width, availH / height);
    const cssWidth = Math.max(1, Math.floor(width * scale));
    const cssHeight = Math.max(1, Math.floor(height * scale));
    const safeDpr = Math.max(1, devicePixelRatio || 1);

    this.canvas.style.width = `${cssWidth}px`;
    this.canvas.style.height = `${cssHeight}px`;
    this.canvas.width = Math.round(cssWidth * safeDpr);
    this.canvas.height = Math.round(cssHeight * safeDpr);
  }

  public render(state: Readonly<GameState>): void {
    const { width, height } = GAME_CONFIG.arena;
    this.ctx.setTransform(this.canvas.width / width, 0, 0, this.canvas.height / height, 0, 0);
    this.drawArenaBackground();
    this.effects.drawTriangleFill(this.ctx, state);
    this.effects.drawSpawnTelegraphs(this.ctx, state);
    this.effects.drawAimTelegraphs(this.ctx, state);
    this.effects.drawBeams(this.ctx, state);

    for (const enemy of state.enemies) this.drawEnemy(enemy);
    for (const player of state.players) this.drawPlayer(player);

    this.effects.drawKillEffects(this.ctx, state);
    if (state.phase === 'DEATH_FREEZE' && state.fatalHit !== null) {
      this.effects.drawFatalHighlight(this.ctx, state.fatalHit, state.visualTime);
    }
    this.hud.render(this.ctx, state);
  }

  private drawArenaBackground(): void {
    const { width, height, gridSpacing, backgroundColor, gridColor, borderColor } = GAME_CONFIG.arena;
    this.ctx.fillStyle = backgroundColor;
    this.ctx.fillRect(0, 0, width, height);

    this.ctx.strokeStyle = gridColor;
    this.ctx.lineWidth = 1;
    this.ctx.beginPath();
    for (let x = gridSpacing; x < width; x += gridSpacing) {
      this.ctx.moveTo(x, 0);
      this.ctx.lineTo(x, height);
    }
    for (let y = gridSpacing; y < height; y += gridSpacing) {
      this.ctx.moveTo(0, y);
      this.ctx.lineTo(width, y);
    }
    this.ctx.stroke();

    this.ctx.strokeStyle = borderColor;
    this.ctx.lineWidth = 2;
    this.ctx.strokeRect(1, 1, width - 2, height - 2);
  }

  private drawPlayer(player: Player): void {
    const { x, y } = player.position;
    const r = player.radius;
    this.ctx.save();
    this.ctx.globalAlpha = 0.24;
    this.ctx.fillStyle = player.color;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r * 1.5, 0, Math.PI * 2);
    this.ctx.fill();

    this.ctx.globalAlpha = 1;
    this.ctx.fillStyle = '#090f1d';
    this.ctx.strokeStyle = player.color;
    this.ctx.lineWidth = 3.2;
    this.ctx.beginPath();
    this.ctx.arc(x, y, r, 0, Math.PI * 2);
    this.ctx.fill();
    this.ctx.stroke();

    this.ctx.fillStyle = player.color;
    this.ctx.font = 'bold 11px system-ui, sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'middle';
    this.ctx.fillText(player.label, x, y + 0.5);
    this.ctx.restore();
  }

  private drawEnemy(enemy: Enemy): void {
    const { x, y } = enemy.position;
    const r = enemy.radius;
    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.rotate(enemy.rotation);
    this.ctx.fillStyle = enemy.color;
    this.ctx.strokeStyle = '#ffffff';
    this.ctx.lineWidth = 1.6;

    this.ctx.beginPath();
    if (enemy.shape === 'circle') {
      this.ctx.arc(0, 0, r, 0, Math.PI * 2);
    } else if (enemy.shape === 'diamond') {
      this.ctx.moveTo(r * 1.25, 0);
      this.ctx.lineTo(0, r * 0.88);
      this.ctx.lineTo(-r * 1.05, 0);
      this.ctx.lineTo(0, -r * 0.88);
      this.ctx.closePath();
    } else {
      for (let i = 0; i < 6; i += 1) {
        const angle = (Math.PI / 3) * i;
        if (i === 0) this.ctx.moveTo(Math.cos(angle) * r, Math.sin(angle) * r);
        else this.ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
      }
      this.ctx.closePath();
    }
    this.ctx.globalAlpha = 0.85;
    this.ctx.fill();
    this.ctx.globalAlpha = 1;
    this.ctx.stroke();

    if (!enemy.isLaserVulnerable()) {
      this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
      this.ctx.stroke();
    }
    this.ctx.restore();
  }
}
