import type { GameState } from '../core/GameState';

export interface IRenderer {
  render(state: Readonly<GameState>): void;
  resize(viewportWidth: number, viewportHeight: number, devicePixelRatio: number): void;
}
