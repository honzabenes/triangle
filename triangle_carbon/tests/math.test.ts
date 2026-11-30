import { describe, expect, it } from 'vitest';
import {
  circlesIntersect,
  closestPointOnSegment,
  segmentIntersectsCircle,
  sweptCircleIntersectsSegment,
} from '../src/math/geometry';
import { Vec2 } from '../src/math/Vec2';

describe('Vec2 math utilities', () => {
  it('normalizes cardinal and diagonal vectors accurately', () => {
    const right = Vec2.normalize({ x: 5, y: 0 });
    expect(right.x).toBeCloseTo(1, 8);
    expect(right.y).toBeCloseTo(0, 8);

    const diag = Vec2.normalize({ x: 1, y: 1 });
    expect(diag.x).toBeCloseTo(1 / Math.SQRT2, 8);
    expect(diag.y).toBeCloseTo(1 / Math.SQRT2, 8);
    expect(Vec2.length(diag)).toBeCloseTo(1, 8);
  });

  it('safely returns zero vector when normalizing zero or near-zero vectors', () => {
    const zero = Vec2.normalize({ x: 0, y: 0 });
    expect(zero).toEqual({ x: 0, y: 0 });
    expect(Number.isNaN(zero.x)).toBe(false);
    expect(Number.isNaN(zero.y)).toBe(false);

    const tiny = Vec2.normalize({ x: 1e-9, y: -1e-9 });
    expect(tiny).toEqual({ x: 0, y: 0 });
  });

  it('computes orthogonal unit perpendiculars and safe fallback on zero direction', () => {
    const [n1, n2] = Vec2.perpendiculars({ x: 10, y: 0 });
    expect(n1.x).toBeCloseTo(0, 8);
    expect(n1.y).toBeCloseTo(1, 8);
    expect(n2.x).toBeCloseTo(0, 8);
    expect(n2.y).toBeCloseTo(-1, 8);

    const [fallback1, fallback2] = Vec2.perpendiculars({ x: 0, y: 0 });
    expect(Vec2.length(fallback1)).toBeCloseTo(1, 8);
    expect(Vec2.dot(fallback1, fallback2)).toBeCloseTo(-1, 8);
  });
});

describe('geometry intersections', () => {
  const segA = { x: 100, y: 200 };
  const segB = { x: 300, y: 200 };
  const effectiveRadius = 18;

  it('detects midpoint segment-to-circle hit', () => {
    expect(segmentIntersectsCircle(segA, segB, { x: 200, y: 215 }, effectiveRadius)).toBe(true);
    expect(segmentIntersectsCircle(segA, segB, { x: 200, y: 218 }, effectiveRadius)).toBe(true);
  });

  it('detects endpoint segment-to-circle hit and misses beyond endpoint cap', () => {
    expect(segmentIntersectsCircle(segA, segB, { x: 85, y: 200 }, effectiveRadius)).toBe(true);
    expect(segmentIntersectsCircle(segA, segB, { x: 315, y: 200 }, effectiveRadius)).toBe(true);
    expect(segmentIntersectsCircle(segA, segB, { x: 80, y: 200 }, effectiveRadius)).toBe(false);
  });

  it('returns false on clear perpendicular miss', () => {
    expect(segmentIntersectsCircle(segA, segB, { x: 200, y: 225 }, effectiveRadius)).toBe(false);
  });

  it('handles degenerate overlapping endpoints (A === B) without NaN', () => {
    const overlap = { x: 400, y: 400 };
    const closest = closestPointOnSegment({ x: 410, y: 400 }, overlap, overlap);
    expect(closest).toEqual(overlap);

    expect(segmentIntersectsCircle(overlap, overlap, { x: 412, y: 400 }, 15)).toBe(true);
    expect(segmentIntersectsCircle(overlap, overlap, { x: 420, y: 400 }, 15)).toBe(false);

    const microOffset = { x: 400.0001, y: 400.0001 };
    expect(segmentIntersectsCircle(overlap, microOffset, { x: 410, y: 400 }, 15)).toBe(true);
  });

  it('detects circle-to-circle contact and swept fast-mover beam crossing', () => {
    expect(circlesIntersect({ x: 0, y: 0 }, 10, { x: 20, y: 0 }, 10)).toBe(true);
    expect(circlesIntersect({ x: 0, y: 0 }, 10, { x: 21, y: 0 }, 10)).toBe(false);

    const crossed = sweptCircleIntersectsSegment(
      { x: 100, y: 300 },
      { x: 400, y: 300 },
      { x: 250, y: 220 },
      { x: 250, y: 380 },
      18,
    );
    expect(crossed).toBe(true);
  });
});
