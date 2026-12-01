import type { GameConfig } from '../config/gameConfig';
import type { GameSnapshot } from '../domain/model/gameState';
import type { RenderContextInfo } from '../engine/ports';
import { renderCountdown, renderTopBar } from './overlays/hudTopBarRenderer';
import { renderLobby } from './overlays/lobbyRenderer';
import { renderGameOverOverlay, renderPauseOverlay } from './overlays/modalOverlayRenderer';

export function renderHudAndOverlays(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  info: RenderContextInfo,
  config: GameConfig,
): void {
  if (
    snapshot.phase === 'playing' ||
    snapshot.phase === 'paused' ||
    snapshot.phase === 'countdown'
  ) {
    renderTopBar(ctx, snapshot, info, config);
  }

  switch (snapshot.phase) {
    case 'lobby':
      renderLobby(ctx, info, config);
      break;
    case 'countdown':
      renderCountdown(ctx, snapshot, config);
      break;
    case 'paused':
      renderPauseOverlay(ctx, info, config);
      break;
    case 'game_over':
      if (snapshot.phaseTimer <= 0) {
        renderGameOverOverlay(ctx, snapshot, info, config);
      }
      break;
    case 'playing':
      break;
  }
}
