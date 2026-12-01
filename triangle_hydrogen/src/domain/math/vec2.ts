export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export const ZERO_VEC2: Vec2 = { x: 0, y: 0 };

export function vec2(x: number, y: number): Vec2 {
  return { x, y };
}

export function add(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
  return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, s: number): Vec2 {
  return { x: v.x * s, y: v.y * s };
}

export function dot(a: Vec2, b: Vec2): number {
  return a.x * b.x + a.y * b.y;
}

export function lengthSq(v: Vec2): number {
  return v.x * v.x + v.y * v.y;
}

export function length(v: Vec2): number {
  return Math.hypot(v.x, v.y);
}

export function distanceSq(a: Vec2, b: Vec2): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

export function distance(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/** Returns a unit vector in the same direction, or ZERO_VEC2 if length is negligible. */
export function normalize(v: Vec2): Vec2 {
  const len = Math.hypot(v.x, v.y);
  if (len <= 1e-8) {
    return ZERO_VEC2;
  }
  return { x: v.x / len, y: v.y / len };
}

/** Normalizes input direction only if magnitude exceeds 1 (keeps zero or analog vectors intact). */
export function normalizeInputAxis(dx: number, dy: number): Vec2 {
  const len = Math.hypot(dx, dy);
  if (len <= 1e-8) {
    return ZERO_VEC2;
  }
  if (len <= 1) {
    return { x: dx, y: dy };
  }
  return { x: dx / len, y: dy / len };
}
