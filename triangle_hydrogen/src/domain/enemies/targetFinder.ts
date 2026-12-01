import { distanceSq } from '../math/vec2';
import type { Vec2 } from '../math/vec2';
import type { PlayerState } from '../model/entities';

export interface NearestPlayerResult {
  readonly player: PlayerState;
  readonly distanceSq: number;
}

/** Finds the closest player vertex to a world position. */
export function findNearestPlayer(
  position: Vec2,
  players: readonly [PlayerState, PlayerState, PlayerState],
): NearestPlayerResult {
  let bestPlayer = players[0];
  let bestDistSq = distanceSq(position, bestPlayer.position);

  for (let i = 1; i < players.length; i++) {
    const candidate = players[i];
    const distSq = distanceSq(position, candidate.position);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestPlayer = candidate;
    }
  }

  return { player: bestPlayer, distanceSq: bestDistSq };
}
