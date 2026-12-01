import type { GameConfig } from '../../config/gameConfig';
import { clampPointToBounds } from '../math/geometry';
import { add, normalize, normalizeInputAxis, scale, sub } from '../math/vec2';
import type { PlayerState } from '../model/entities';
import type { FrameInput } from '../model/gameState';

/** Advances player positions from normalized directional inputs and separates overlapping vertices. */
export function updatePlayersMovement(
  players: readonly [PlayerState, PlayerState, PlayerState],
  input: FrameInput,
  dt: number,
  config: GameConfig,
): void {
  const { width, height, playerMargin } = config.arena;
  const maxX = width - playerMargin;
  const maxY = height - playerMargin;

  for (let i = 0; i < players.length; i++) {
    const player = players[i];
    const axis = input.axes[i];
    const dir = normalizeInputAxis(axis.dx, axis.dy);
    const velocity = scale(dir, config.player.speed);
    player.velocity = velocity;
    player.position = add(player.position, scale(velocity, dt));
  }

  separateOverlappingPlayers(players);

  for (const player of players) {
    player.position = clampPointToBounds(player.position, playerMargin, playerMargin, maxX, maxY);
  }
}

function separateOverlappingPlayers(
  players: readonly [PlayerState, PlayerState, PlayerState],
): void {
  for (let i = 0; i < players.length; i++) {
    for (let j = i + 1; j < players.length; j++) {
      const a = players[i];
      const b = players[j];
      const minDist = a.radius + b.radius;
      const delta = sub(b.position, a.position);
      const dist = Math.hypot(delta.x, delta.y);

      if (dist >= minDist) {
        continue;
      }

      const pushDir = dist > 1e-6 ? normalize(delta) : { x: 1, y: 0 };
      const halfOverlap = (minDist - dist) * 0.5;
      const offset = scale(pushDir, halfOverlap);
      a.position = sub(a.position, offset);
      b.position = add(b.position, offset);
    }
  }
}
