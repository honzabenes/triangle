import { describe, expect, it } from 'vitest';
import {
  distancePointToSegment,
  equilateralTrianglePoints,
} from '../../src/domain/math/geometry';
import { distance, normalizeInputAxis } from '../../src/domain/math/vec2';

describe('geometry & vec2 math', () => {
  it('normalizes diagonal movement input to unit length', () => {
    const axis = normalizeInputAxis(1, -1);
    expect(Math.hypot(axis.x, axis.y)).toBeCloseTo(1, 5);
    expect(axis.x).toBeCloseTo(Math.SQRT1_2, 5);
    expect(axis.y).toBeCloseTo(-Math.SQRT1_2, 5);
  });

  it('keeps zero input at zero', () => {
    expect(normalizeInputAxis(0, 0)).toEqual({ x: 0, y: 0 });
  });

  it('computes shortest distance from a point to a finite line segment', () => {
    const a = { x: 0, y: 0 };
    const b = { x: 100, y: 0 };

    expect(distancePointToSegment({ x: 50, y: 12 }, a, b)).toBeCloseTo(12, 5);
    expect(distancePointToSegment({ x: 130, y: 40 }, a, b)).toBeCloseTo(50, 5);
    expect(distancePointToSegment({ x: 5, y: 0 }, { x: 2, y: 4 }, { x: 2, y: 4 })).toBeCloseTo(5, 5);
  });

  it('builds an equilateral triangle centered at origin', () => {
    const [p0, p1, p2] = equilateralTrianglePoints({ x: 640, y: 360 }, 110);
    const d01 = distance(p0, p1);
    const d12 = distance(p1, p2);
    const d20 = distance(p2, p0);

    expect(d01).toBeCloseTo(d12, 5);
    expect(d12).toBeCloseTo(d20, 5);
  });
});
