import { GAME_CONFIG } from '../config/gameConfig';
import type { GameState } from '../core/GameState';
import type { EnemyUpdateContext } from '../entities/enemies/Enemy';
import type { Vec2 } from '../math/Vec2';

export class MovementSystem {
  private readonly arenaWidth: number;
  private readonly arenaHeight: number;

  public constructor(
    arenaWidth: number = GAME_CONFIG.arena.width,
    arenaHeight: number = GAME_CONFIG.arena.height,
  ) {
    this.arenaWidth = arenaWidth;
    this.arenaHeight = arenaHeight;
  }

  public update(
    dt: number,
    state: GameState,
    moveAxes: readonly [Vec2, Vec2, Vec2],
  ): void {
    for (let i = 0; i < state.players.length; i += 1) {
      const player = state.players[i];
      const axis = moveAxes[i];
      if (player && axis) {
        player.update(dt, axis, this.arenaWidth, this.arenaHeight);
      }
    }

    const context: EnemyUpdateContext = {
      playerPositions: state.players.map((p) => p.position),
      arenaWidth: this.arenaWidth,
      arenaHeight: this.arenaHeight,
    };

    for (const enemy of state.enemies) {
      enemy.update(dt, context);
    }
  }
}
