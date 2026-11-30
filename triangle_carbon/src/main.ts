import { GAME_CONFIG } from './config/gameConfig';
import { GameEngine } from './core/GameEngine';
import { GameLoop } from './core/GameLoop';
import type { IStorage } from './core/types';
import { ApiLeaderboardRepository } from './infrastructure/ApiLeaderboardRepository';
import {
  type KeyValueStore,
  LocalStorageLeaderboardRepository,
} from './infrastructure/LocalStorageLeaderboardRepository';
import { CanvasRenderer } from './rendering/CanvasRenderer';
import { GameOverOverlay } from './rendering/GameOverOverlay';
import { InputSystem } from './systems/InputSystem';

function createSafeKeyValueStore(): KeyValueStore | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createBrowserStorage(key: string): IStorage {
  return {
    getHighScore(): number {
      try {
        const raw = window.localStorage.getItem(key);
        if (raw === null) {
          return 0;
        }
        const parsed = Number.parseInt(raw, 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      } catch {
        return 0;
      }
    },
    setHighScore(score: number): void {
      try {
        window.localStorage.setItem(key, String(Math.floor(score)));
      } catch {
        // Ignore storage quota or private-mode restrictions.
      }
    },
  };
}

function bootstrap(): void {
  const canvasElement = document.getElementById('game-canvas');
  if (!(canvasElement instanceof HTMLCanvasElement)) {
    throw new Error('Missing #game-canvas element in document.');
  }

  const overlayElement = document.getElementById('game-over-overlay');
  if (!(overlayElement instanceof HTMLElement)) {
    throw new Error('Missing #game-over-overlay element in document.');
  }

  const renderer = new CanvasRenderer(canvasElement);
  const syncViewport = (): void => {
    renderer.resize(window.innerWidth, window.innerHeight, window.devicePixelRatio || 1);
  };
  syncViewport();

  const input = new InputSystem(window);
  const storage = createBrowserStorage(GAME_CONFIG.scoring.highScoreStorageKey);
  const localLeaderboard = new LocalStorageLeaderboardRepository(createSafeKeyValueStore());
  const leaderboardRepository = new ApiLeaderboardRepository(localLeaderboard, '/api');

  const engine = new GameEngine({ input, renderer, storage });
  const overlay = new GameOverOverlay(overlayElement, leaderboardRepository, {
    onRequestRestart: () => {
      engine.restartFromGameOver();
      overlay.sync(engine.getState());
      engine.render();
    },
    onInputFocus: () => {
      input.clearState();
    },
  });

  const renderFrame = (): void => {
    engine.render();
    overlay.sync(engine.getState());
  };

  const loop = new GameLoop((fixedDt) => engine.step(fixedDt), renderFrame);

  window.addEventListener('resize', () => {
    syncViewport();
    renderFrame();
  });

  window.addEventListener('blur', () => {
    engine.pauseIfPlaying();
    loop.resetTiming();
    renderFrame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      engine.pauseIfPlaying();
      loop.resetTiming();
      renderFrame();
    }
  });

  loop.start();
}

bootstrap();
