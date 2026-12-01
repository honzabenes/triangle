import type { GameConfig } from '../../config/gameConfig';
import type { GameSnapshot } from '../../domain/model/gameState';
import { computeSpawnInterval } from '../../domain/systems/spawnCurves';
import type { RenderContextInfo } from '../../engine/ports';
import { PALETTE } from '../palette';
import { formatTime } from './hudHelpers';

export function renderTopBar(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  info: RenderContextInfo,
  config: GameConfig,
): void {
  const { width } = config.arena;
  const currentInterval = computeSpawnInterval(snapshot.elapsedSurvival, config.spawning);
  const intensity = (config.spawning.baseInterval / currentInterval).toFixed(1);

  ctx.save();
  ctx.fillStyle = 'rgba(13, 17, 23, 0.72)';
  ctx.fillRect(0, 0, width, 40);

  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = 'bold 16px ui-monospace, monospace';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText(`TIME ${formatTime(snapshot.elapsedSurvival)}`, 18, 20);

  ctx.textAlign = 'center';
  ctx.fillText(`SCORE ${Math.floor(snapshot.score)}`, width / 2, 20);

  ctx.textAlign = 'right';
  ctx.font = '13px ui-monospace, monospace';
  ctx.fillStyle = PALETTE.textSecondary;
  const muteTag = info.isMuted ? 'MUTED' : 'SFX ON';
  ctx.fillText(`SPAWN x${intensity}  |  [P/Esc] Pause  [M] ${muteTag}`, width - 18, 20);
  ctx.restore();
}

export function renderCountdown(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  config: GameConfig,
): void {
  const { width, height } = config.arena;
  ctx.save();
  ctx.fillStyle = PALETTE.textPrimary;
  ctx.font = 'bold 34px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`GET READY  ${snapshot.phaseTimer.toFixed(1)}s`, width / 2, height * 0.2);
  ctx.restore();
}
