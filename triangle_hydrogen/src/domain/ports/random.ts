export interface IRandom {
  /** Returns a float in [0, 1). */
  next(): number;
  /** Returns a float in [min, max). */
  range(min: number, max: number): number;
  /** Returns an integer in [min, maxExclusive). */
  int(min: number, maxExclusive: number): number;
}

export class MathRandom implements IRandom {
  next(): number {
    return Math.random();
  }

  range(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }

  int(min: number, maxExclusive: number): number {
    return Math.floor(this.range(min, maxExclusive));
  }
}
