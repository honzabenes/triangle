import type { Vec2 } from './vec2';

/** Computes squared Euclidean distance from point P to finite line segment AB. */
export function distancePointToSegmentSq(point: Vec2, a: Vec2, b: Vec2): number {
  const abX = b.x - a.x;
  const abY = b.y - a.y;
  const abLenSq = abX * abX + abY * abY;
  if (abLenSq <= 1e-8) {
    const dx = point.x - a.x;
    const dy = point.y - a.y;
    return dx * dx + dy * dy;
  }

  const apX = point.x - a.x;
  const apY = point.y - a.y;
  const t = Math.max(0, Math.min(1, (apX * abX + apY * abY) / abLenSq));
  const closestX = a.x + t * abX;
  const closestY = a.y + t * abY;
  const dx = point.x - closestX;
  const dy = point.y - closestY;
  return dx * dx + dy * dy;
}

/** Computes shortest Euclidean distance from point P to finite line segment AB. */
export function distancePointToSegment(point: Vec2, a: Vec2, b: Vec2): number {
  return Math.sqrt(distancePointToSegmentSq(point, a, b));
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function clampPointToBounds(
  point: Vec2,
  minX: number,
  minY: number,
  maxX: number,
  maxY: number,
): Vec2 {
  return {
    x: clamp(point.x, minX, maxX),
    y: clamp(point.y, minY, maxY),
  };
}

/** Generates 3 vertices of an upward-pointing equilateral triangle around center. */
export function equilateralTrianglePoints(
  center: Vec2,
  radius: number,
): readonly [Vec2, Vec2, Vec2] {
  const angles = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6] as const;
  return [
    { x: center.x + Math.cos(angles[0]) * radius, y: center.y + Math.sin(angles[0]) * radius },
    { x: center.x + Math.cos(angles[1]) * radius, y: center.y + Math.sin(angles[1]) * radius },
    { x: center.x + Math.cos(angles[2]) * radius, y: center.y + Math.sin(angles[2]) * radius },
  ];
}
