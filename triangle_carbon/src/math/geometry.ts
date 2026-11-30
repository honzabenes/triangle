import { Vec2 } from './Vec2';

const DEGENERATE_SEGMENT_EPSILON_SQ = 1e-6;

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function circlesIntersect(
  centerA: Vec2,
  radiusA: number,
  centerB: Vec2,
  radiusB: number,
): boolean {
  const combined = radiusA + radiusB;
  return Vec2.distanceSq(centerA, centerB) <= combined * combined;
}

export function closestPointOnSegment(point: Vec2, segA: Vec2, segB: Vec2): Vec2 {
  const ab = Vec2.sub(segB, segA);
  const lenSq = Vec2.lengthSq(ab);
  if (lenSq < DEGENERATE_SEGMENT_EPSILON_SQ) {
    return segA;
  }
  const ap = Vec2.sub(point, segA);
  const t = clamp(Vec2.dot(ap, ab) / lenSq, 0, 1);
  return {
    x: segA.x + ab.x * t,
    y: segA.y + ab.y * t,
  };
}

export function segmentIntersectsCircle(
  segA: Vec2,
  segB: Vec2,
  center: Vec2,
  effectiveRadius: number,
): boolean {
  const ab = Vec2.sub(segB, segA);
  const lenSq = Vec2.lengthSq(ab);
  if (lenSq < DEGENERATE_SEGMENT_EPSILON_SQ) {
    return Vec2.distanceSq(center, segA) <= effectiveRadius * effectiveRadius;
  }
  const closest = closestPointOnSegment(center, segA, segB);
  return Vec2.distanceSq(center, closest) <= effectiveRadius * effectiveRadius;
}

function segmentsCross(a1: Vec2, a2: Vec2, b1: Vec2, b2: Vec2): boolean {
  const aVec = Vec2.sub(a2, a1);
  const bVec = Vec2.sub(b2, b1);
  if (
    Vec2.lengthSq(aVec) < DEGENERATE_SEGMENT_EPSILON_SQ ||
    Vec2.lengthSq(bVec) < DEGENERATE_SEGMENT_EPSILON_SQ
  ) {
    return false;
  }
  const d1 = Vec2.cross(aVec, Vec2.sub(b1, a1));
  const d2 = Vec2.cross(aVec, Vec2.sub(b2, a1));
  const d3 = Vec2.cross(bVec, Vec2.sub(a1, b1));
  const d4 = Vec2.cross(bVec, Vec2.sub(a2, b1));
  return d1 * d2 <= 0 && d3 * d4 <= 0;
}

export function sweptCircleIntersectsSegment(
  segA: Vec2,
  segB: Vec2,
  prevCenter: Vec2,
  currCenter: Vec2,
  effectiveRadius: number,
): boolean {
  if (Vec2.distanceSq(prevCenter, currCenter) < DEGENERATE_SEGMENT_EPSILON_SQ) {
    return segmentIntersectsCircle(segA, segB, currCenter, effectiveRadius);
  }
  if (segmentsCross(segA, segB, prevCenter, currCenter)) {
    return true;
  }
  return (
    segmentIntersectsCircle(segA, segB, prevCenter, effectiveRadius) ||
    segmentIntersectsCircle(segA, segB, currCenter, effectiveRadius) ||
    segmentIntersectsCircle(prevCenter, currCenter, segA, effectiveRadius) ||
    segmentIntersectsCircle(prevCenter, currCenter, segB, effectiveRadius)
  );
}

export function rayRectExit(
  origin: Vec2,
  direction: Vec2,
  width: number,
  height: number,
): Vec2 {
  const dir = Vec2.normalize(direction);
  if (Vec2.lengthSq(dir) < DEGENERATE_SEGMENT_EPSILON_SQ) {
    return origin;
  }
  let minT = Number.POSITIVE_INFINITY;
  if (Math.abs(dir.x) > 1e-6) {
    const tx = dir.x > 0 ? (width - origin.x) / dir.x : (0 - origin.x) / dir.x;
    if (tx > 0 && tx < minT) minT = tx;
  }
  if (Math.abs(dir.y) > 1e-6) {
    const ty = dir.y > 0 ? (height - origin.y) / dir.y : (0 - origin.y) / dir.y;
    if (ty > 0 && ty < minT) minT = ty;
  }
  if (!Number.isFinite(minT)) {
    return origin;
  }
  return Vec2.clampToRect(Vec2.add(origin, Vec2.scale(dir, minT)), 0, width, 0, height);
}
