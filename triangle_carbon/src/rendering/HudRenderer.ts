import { GAME_CONFIG } from '../config/gameConfig';
import { INPUT_PRESETS, type KeyLabels } from '../config/inputConfig';
import type { GameState } from '../core/GameState';

const MENU_CALLOUT_OFFSETS = [
  { dx: -134, dy: 4 },
  { dx: 138, dy: 0 },
  { dx: 134, dy: 4 },
] as const;

export function formatSurvivalTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = (safe - mins * 60).toFixed(1).padStart(4, '0');
  return `${String(mins).padStart(2, '0')}:${secs}`;
}

export class HudRenderer {
  public render(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    if (state.phase === 'MENU') {
      this.drawMenu(ctx, state);
      return;
    }
    this.drawTopBar(ctx, state);
    if (state.phase === 'PAUSED') this.drawPauseModal(ctx, state);
    else if (state.phase === 'GAME_OVER') this.drawGameOverModal(ctx, state);
  }

  private drawTopBar(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    const w = GAME_CONFIG.arena.width;
    ctx.save();
    ctx.fillStyle = 'rgba(7, 10, 20, 0.72)';
    ctx.fillRect(0, 0, w, 42);
    ctx.textBaseline = 'middle';
    this.text(ctx, `TIME  ${formatSurvivalTime(state.survivalTime)}`, 22, 21, '600 16px system-ui, sans-serif', '#d8e6ff', 'left');
    this.text(ctx, `KILLS  ${state.kills}`, 215, 21, '600 16px system-ui, sans-serif', '#d8e6ff', 'left');
    this.text(ctx, `SCORE  ${state.score}`, w * 0.5, 21, 'bold 18px system-ui, sans-serif', '#00f5ff', 'center');
    this.text(ctx, `BEST  ${state.highScore}`, w - 22, 21, '600 15px system-ui, sans-serif', state.isNewHighScore ? '#ffe600' : '#9ab0d6', 'right');
    ctx.restore();
  }

  private drawMenu(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    const { width: w, height: h } = GAME_CONFIG.arena;
    const preset = INPUT_PRESETS[state.presetId];

    ctx.save();
    this.text(ctx, 'TRI-LASER ARENA', w * 0.5, 66, '800 44px system-ui, sans-serif', '#ffffff');
    this.text(ctx, 'Slice enemies with laser beams  •  Stay within max tether range  •  One player hit ends the run', w * 0.5, 102, '500 16px system-ui, sans-serif', '#99b3d6');

    for (let i = 0; i < state.players.length; i += 1) {
      const player = state.players[i];
      const binding = preset.players[i];
      const offset = MENU_CALLOUT_OFFSETS[i];
      if (player && binding && offset) {
        const cx = player.position.x + offset.dx;
        const cy = player.position.y + offset.dy;
        this.drawKeyCluster(ctx, cx, cy, player.position.x, player.position.y, player.label, player.color, binding.labels);
      }
    }

    ctx.fillStyle = 'rgba(10, 16, 32, 0.86)';
    ctx.strokeStyle = 'rgba(0, 245, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.fillRect(w * 0.5 - 295, h - 138, 590, 50);
    ctx.strokeRect(w * 0.5 - 295, h - 138, 590, 50);
    this.text(ctx, `Controls: ${preset.title} (${preset.subtitle})   —   [TAB] Switch Preset`, w * 0.5, h - 113, '600 15px system-ui, sans-serif', '#d8e8ff');

    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(state.visualTime * 5);
    this.text(ctx, 'PRESS [SPACE] OR [ENTER] TO START', w * 0.5, h - 52, 'bold 21px system-ui, sans-serif', '#00f5ff');
    if (state.highScore > 0) {
      ctx.globalAlpha = 0.85;
      this.text(ctx, `HIGH SCORE: ${state.highScore}`, w * 0.5, h - 22, '600 14px system-ui, sans-serif', '#ffe600');
    }
    ctx.restore();
  }

  private drawKeyCluster(ctx: CanvasRenderingContext2D, cx: number, cy: number, px: number, py: number, label: string, color: string, keys: KeyLabels): void {
    const cap = 30;
    const step = 34;
    ctx.save();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(cx, cy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    ctx.textBaseline = 'middle';
    this.text(ctx, label, cx, cy - 42, 'bold 14px system-ui, sans-serif', color);
    this.drawKeyCap(ctx, cx, cy - step * 0.5 + 6, cap, keys.up, color);
    this.drawKeyCap(ctx, cx - step, cy + step * 0.5 + 6, cap, keys.left, color);
    this.drawKeyCap(ctx, cx, cy + step * 0.5 + 6, cap, keys.down, color);
    this.drawKeyCap(ctx, cx + step, cy + step * 0.5 + 6, cap, keys.right, color);
    ctx.restore();
  }

  private drawKeyCap(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, label: string, color: string): void {
    ctx.fillStyle = 'rgba(8, 13, 26, 0.94)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.fillRect(x - s * 0.5, y - s * 0.5, s, s);
    ctx.strokeRect(x - s * 0.5, y - s * 0.5, s, s);
    this.text(ctx, label, x, y + 0.5, 'bold 12px system-ui, sans-serif', '#ffffff');
  }

  private drawPauseModal(ctx: CanvasRenderingContext2D, state: Readonly<GameState>): void {
    const { width: w, height: h } = GAME_CONFIG.arena;
    const preset = INPUT_PRESETS[state.presetId];
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 16, 0.72)';
    ctx.fillRect(0, 0, w, h);
    this.text(ctx, 'PAUSED', w * 0.5, h * 0.5 - 38, '800 42px system-ui, sans-serif', '#ffffff');
    this.text(ctx, `${preset.title}:  ${preset.subtitle}`, w * 0.5, h * 0.5 + 8, '500 16px system-ui, sans-serif', '#9db4d8');
    this.text(ctx, 'Press [SPACE], [ENTER], [P], or [ESC] to Resume', w * 0.5, h * 0.5 + 52, 'bold 19px system-ui, sans-serif', '#00f5ff');
    ctx.restore();
  }

  private drawGameOverModal(ctx: CanvasRenderingContext2D, _state: Readonly<GameState>): void {
    const { width: w, height: h } = GAME_CONFIG.arena;
    ctx.save();
    ctx.fillStyle = 'rgba(5, 7, 15, 0.72)';
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  private text(ctx: CanvasRenderingContext2D, str: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'center'): void {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.fillText(str, x, y);
  }
}
