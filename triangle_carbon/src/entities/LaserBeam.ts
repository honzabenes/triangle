import { Vec2 } from '../math/Vec2';

export type BeamStatus = 'ACTIVE' | 'FLICKERING' | 'INACTIVE';

export class LaserBeam {
  public readonly playerIndices: readonly [number, number];
  public readonly width: number;
  public start: Vec2;
  public end: Vec2;
  public length: number;
  public status: BeamStatus;

  public constructor(
    playerIndices: readonly [number, number],
    start: Vec2,
    end: Vec2,
    width: number,
  ) {
    this.playerIndices = playerIndices;
    this.width = width;
    this.start = start;
    this.end = end;
    this.length = Vec2.distance(start, end);
    this.status = 'ACTIVE';
  }

  public isLethal(): boolean {
    return this.status === 'ACTIVE' || this.status === 'FLICKERING';
  }

  public direction(): Vec2 {
    const delta = Vec2.sub(this.end, this.start);
    const normalized = Vec2.normalize(delta);
    return Vec2.lengthSq(normalized) < 1e-6 ? { x: 1, y: 0 } : normalized;
  }

  public tensionRatio(maxLength: number): number {
    if (maxLength <= 0) {
      return 1;
    }
    return Math.min(1, Math.max(0, this.length / maxLength));
  }
}
