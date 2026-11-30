import { GAME_CONFIG } from '../config/gameConfig';
import { type BeamStatus, LaserBeam } from '../entities/LaserBeam';
import type { Player } from '../entities/Player';
import { Vec2 } from '../math/Vec2';

export function evaluateBeamStatus(
  length: number,
  maxLength: number = GAME_CONFIG.laser.maxLength,
  flickerRatio: number = GAME_CONFIG.laser.flickerThresholdRatio,
): BeamStatus {
  if (length <= maxLength * flickerRatio) {
    return 'ACTIVE';
  }
  if (length <= maxLength) {
    return 'FLICKERING';
  }
  return 'INACTIVE';
}

export class LaserSystem {
  private readonly maxLength: number;
  private readonly flickerRatio: number;

  public constructor(
    maxLength: number = GAME_CONFIG.laser.maxLength,
    flickerRatio: number = GAME_CONFIG.laser.flickerThresholdRatio,
  ) {
    this.maxLength = maxLength;
    this.flickerRatio = flickerRatio;
  }

  public update(players: readonly Player[], beams: readonly LaserBeam[]): void {
    for (const beam of beams) {
      const [idxA, idxB] = beam.playerIndices;
      const playerA = players[idxA];
      const playerB = players[idxB];
      if (!playerA || !playerB) {
        continue;
      }
      beam.start = playerA.position;
      beam.end = playerB.position;
      beam.length = Vec2.distance(playerA.position, playerB.position);
      beam.status = evaluateBeamStatus(beam.length, this.maxLength, this.flickerRatio);
    }
  }
}
