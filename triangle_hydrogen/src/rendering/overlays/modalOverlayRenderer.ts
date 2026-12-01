import type { GameConfig } from '../../config/gameConfig';
import type { GameSnapshot } from '../../domain/model/gameState';
import type { RenderContextInfo } from '../../engine/ports';
import { PALETTE } from '../palette';
import { drawOverlayPanel, formatTime } from './hudHelpers';

export function renderPauseOverlay(
  ctx: CanvasRenderingContext2D,
  info: RenderContextInfo,
  config: GameConfig,
): void {
  const { width, height } = config.arena;
  const cardW = 560;
  const cardH = 260;
  const x = (width - cardW) / 2;
  const y = (height - cardH) / 2;

  ctx.save();
  drawOverlayPanel(ctx, x, y, cardW, cardH, PALETTE.panelBg, PALETTE.panelBorder);
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = 'bold 30px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', width / 2, y + 54);

  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText(`Controls: ${info.preset.label}`, width / 2, y + 104);
  ctx.fillText('[TAB] Switch Key Preset   •   [M] Toggle Audio', width / 2, y + 134);

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.fillText('[Esc / P] Resume   •   [R] Restart   •   [Backspace] Lobby', width / 2, y + 204);
  ctx.restore();
}

export function renderGameOverOverlay(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  info: RenderContextInfo,
  config: GameConfig,
): void {
  const { width, height } = config.arena;
  const cardW = 540;
  const cardH = 330;
  const x = (width - cardW) / 2;
  const y = (height - cardH) / 2;
  const finalScore = Math.floor(snapshot.score);

  ctx.save();
  drawOverlayPanel(ctx, x, y, cardW, cardH, PALETTE.panelBg, PALETTE.panelBorder);

  ctx.fillStyle = PALETTE.deathRing;
  ctx.font = 'bold 32px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TRIANGLE SHATTERED', width / 2, y + 54);

  const hitPlayer = snapshot.deathHighlight ? `P${snapshot.deathHighlight.playerId + 1}` : 'A player';
  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText(`${hitPlayer} took a direct hit`, width / 2, y + 86);

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = 'bold 20px ui-monospace, monospace';
  ctx.fillText(
    `SCORE: ${finalScore}   |   TIME: ${formatTime(snapshot.elapsedSurvival)}`,
    width / 2,
    y + 132,
  );

  ctx.fillStyle = '#fbbf24';
  ctx.font = 'bold 15px ui-monospace, monospace';
  ctx.fillText(
    `BEST: ${info.bestScore.bestScore} pts  (${formatTime(info.bestScore.bestSurvivalSeconds)})`,
    width / 2,
    y + 168,
  );

  ctx.fillStyle = PALETTE.textSecondary;
  ctx.font = '14px ui-monospace, monospace';
  ctx.fillText(
    `Kills — Swarmers: ${snapshot.kills.swarmer}  •  Brutes: ${snapshot.kills.brute}  •  Rangers: ${snapshot.kills.ranger}`,
    width / 2,
    y + 216,
  );

  ctx.fillStyle = snapshot.restartGuardTimer > 0 ? PALETTE.textSecondary : '#22d3ee';
  ctx.font = 'bold 17px ui-monospace, monospace';
  ctx.fillText('[SPACE / R] Play Again   •   [Backspace] Lobby', width / 2, y + 278);
  ctx.restore();
}
