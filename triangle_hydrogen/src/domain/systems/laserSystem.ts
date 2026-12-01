import type { LaserConfig } from '../../config/gameConfig';
import { distance } from '../math/vec2';
import type { LaserEdge, PlayerState } from '../model/entities';
import type { LaserStatus } from '../model/types';

export function resolveLaserStatus(length: number, config: LaserConfig): LaserStatus {
  if (length > config.maxLength) {
    return 'broken';
  }
  if (length >= config.maxLength * config.warningRatio) {
    return 'warning';
  }
  return 'active';
}

/** Recomputes endpoints, lengths, and Active/Warning/Broken status for all 3 triangle edges. */
export function updateLasers(
  lasers: readonly [LaserEdge, LaserEdge, LaserEdge],
  players: readonly [PlayerState, PlayerState, PlayerState],
  config: LaserConfig,
): void {
  for (const edge of lasers) {
    const start = players[edge.from].position;
    const end = players[edge.to].position;
    const len = distance(start, end);
    edge.start = start;
    edge.end = end;
    edge.length = len;
    edge.status = resolveLaserStatus(len, config);
  }
}
