import type { GameConfig } from '../config/gameConfig';
import type { GameSnapshot } from '../domain/model/gameState';
import type { IRenderer, RenderContextInfo } from '../engine/ports';
import { renderArena } from './arenaRenderer';
import { renderEntities } from './entityRenderer';
import { renderHudAndOverlays } from './hudRenderer';

export class Canvas2DRenderer implements IRenderer {
  private readonly ctx: CanvasRenderingContext2D;
  private dpr = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly config: GameConfig,
  ) {
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context');
    }
    this.ctx = context;
    window.addEventListener('resize', this.onWindowResize);
    this.resize();
  }

  resize(): void {
    const { width, height } = this.config.arena;
    const scale = Math.min(window.innerWidth / width, window.innerHeight / height);
    const displayW = Math.max(320, Math.floor(width * scale));
    const displayH = Math.max(180, Math.floor(height * scale));
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.style.width = `${displayW}px`;
    this.canvas.style.height = `${displayH}px`;
    this.canvas.width = Math.floor(displayW * this.dpr);
    this.canvas.height = Math.floor(displayH * this.dpr);
  }

  render(snapshot: GameSnapshot, info: RenderContextInfo): void {
    const { width, height } = this.config.arena;
    const scaleX = this.canvas.width / width;
    const scaleY = this.canvas.height / height;

    this.ctx.save();
    this.ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    renderArena(this.ctx, snapshot, this.config, info.timeMs);
    renderEntities(this.ctx, snapshot, info.timeMs);
    renderHudAndOverlays(this.ctx, snapshot, info, this.config);
    this.ctx.restore();
  }

  dispose(): void {
    window.removeEventListener('resize', this.onWindowResize);
  }

  private readonly onWindowResize = (): void => {
    this.resize();
  };
}
