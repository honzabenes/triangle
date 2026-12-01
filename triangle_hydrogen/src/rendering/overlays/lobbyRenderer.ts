import type { GameConfig } from '../../config/gameConfig';
import { formatKeyLabel } from '../../config/keyBindings';
import type { PlayerKeyBinding } from '../../config/keyBindings';
import type { RenderContextInfo } from '../../engine/ports';
import { PALETTE, PLAYER_COLORS } from '../palette';
import { drawOverlayPanel, formatTime } from './hudHelpers';

export function renderLobby(
  ctx: CanvasRenderingContext2D,
  info: RenderContextInfo,
  config: GameConfig,
): void {
  const { width, height } = config.arena;
  const cardW = 860;
  const cardH = 510;
  const x = (width - cardW) / 2;
  const y = (height - cardH) / 2;

  ctx.save();
  drawOverlayPanel(ctx, x, y, cardW, cardH, PALETTE.panelBg, PALETTE.panelBorder);

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = 'bold 38px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TRILASER', width / 2, y + 54);

  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText(
    '3-Player Local Co-op — Slice enemies with your laser edges. One hit ends the run.',
    width / 2,
    y + 86,
  );

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 14px ui-monospace, monospace';
  ctx.fillText(`Preset: ${info.preset.label}   [TAB to switch]`, width / 2, y + 124);

  const colWidth = 240;
  const startX = width / 2 - colWidth * 1.5 - 20;
  info.preset.bindings.forEach((binding, idx) => {
    renderKeyRolloverPad(ctx, binding, startX + idx * (colWidth + 20), y + 150, colWidth, info.heldCodes);
  });

  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillText(
    'Test holding keys together above to check keyboard rollover! Overstretched beams (>460px) break.',
    width / 2,
    y + 345,
  );
  ctx.fillText(
    'Enemies:  Red Swarmer (1-hit)  •  Orange Brute (Tank, burn 1s)  •  Violet Ranger (Shoots bolts through beams)',
    width / 2,
    y + 374,
  );

  if (info.bestScore.bestScore > 0) {
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 15px ui-monospace, monospace';
    ctx.fillText(
      `BEST: ${info.bestScore.bestScore} pts  (${formatTime(info.bestScore.bestSurvivalSeconds)})`,
      width / 2,
      y + 414,
    );
  }

  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText('Press SPACE to Start', width / 2, y + 465);
  ctx.restore();
}

function renderKeyRolloverPad(
  ctx: CanvasRenderingContext2D,
  binding: PlayerKeyBinding,
  x: number,
  y: number,
  width: number,
  heldCodes: ReadonlySet<string>,
): void {
  const color = PLAYER_COLORS[binding.playerId];
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, 160);

  ctx.fillStyle = color;
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`PLAYER ${binding.playerId + 1}`, x + width / 2, y + 26);

  const cx = x + width / 2;
  const keySize = 36;
  drawKeyCap(ctx, binding.up, cx - keySize / 2, y + 48, keySize, color, heldCodes.has(binding.up));
  drawKeyCap(ctx, binding.left, cx - keySize * 1.65, y + 92, keySize, color, heldCodes.has(binding.left));
  drawKeyCap(ctx, binding.down, cx - keySize / 2, y + 92, keySize, color, heldCodes.has(binding.down));
  drawKeyCap(ctx, binding.right, cx + keySize * 0.65, y + 92, keySize, color, heldCodes.has(binding.right));
  ctx.restore();
}

function drawKeyCap(
  ctx: CanvasRenderingContext2D,
  code: string,
  x: number,
  y: number,
  size: number,
  color: string,
  pressed: boolean,
): void {
  ctx.fillStyle = pressed ? color : 'rgba(30, 41, 59, 0.9)';
  ctx.fillRect(x, y, size, size);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, size, size);

  ctx.fillStyle = pressed ? '#0d1117' : PALETTE.textPrimary;
  ctx.font = 'bold 12px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatKeyLabel(code), x + size / 2, y + size / 2 + 1);
}
