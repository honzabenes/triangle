export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

const ZERO_LENGTH_SQ_EPSILON = 1e-12;

export const Vec2 = {
  create(x: number, y: number): Vec2 {
    return { x, y };
  },

  zero(): Vec2 {
    return { x: 0, y: 0 };
  },

  add(a: Vec2, b: Vec2): Vec2 {
    return { x: a.x + b.x, y: a.y + b.y };
  },

  sub(a: Vec2, b: Vec2): Vec2 {
    return { x: a.x - b.x, y: a.y - b.y };
  },

  scale(v: Vec2, scalar: number): Vec2 {
    return { x: v.x * scalar, y: v.y * scalar };
  },

  dot(a: Vec2, b: Vec2): number {
    return a.x * b.x + a.y * b.y;
  },

  cross(a: Vec2, b: Vec2): number {
    return a.x * b.y - a.y * b.x;
  },

  lengthSq(v: Vec2): number {
    return v.x * v.x + v.y * v.y;
  },

  length(v: Vec2): number {
    return Math.sqrt(v.x * v.x + v.y * v.y);
  },

  distanceSq(a: Vec2, b: Vec2): number {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  },

  distance(a: Vec2, b: Vec2): number {
    return Math.sqrt(Vec2.distanceSq(a, b));
  },

  normalize(v: Vec2): Vec2 {
    const lenSq = Vec2.lengthSq(v);
    if (lenSq < ZERO_LENGTH_SQ_EPSILON) {
      return { x: 0, y: 0 };
    }
    const invLen = 1 / Math.sqrt(lenSq);
    return { x: v.x * invLen, y: v.y * invLen };
  },

  perpendiculars(direction: Vec2): readonly [Vec2, Vec2] {
    const unit = Vec2.normalize(direction);
    const safe = Vec2.lengthSq(unit) < ZERO_LENGTH_SQ_EPSILON ? { x: 1, y: 0 } : unit;
    return [
      { x: -safe.y, y: safe.x },
      { x: safe.y, y: -safe.x },
    ];
  },

  clampToRect(v: Vec2, minX: number, maxX: number, minY: number, maxY: number): Vec2 {
    return {
      x: Math.min(Math.max(v.x, minX), maxX),
      y: Math.min(Math.max(v.y, minY), maxY),
    };
  },

  centroid(points: readonly Vec2[]): Vec2 {
    if (points.length === 0) {
      return { x: 0, y: 0 };
    }
    let sumX = 0;
    let sumY = 0;
    for (const p of points) {
      sumX += p.x;
      sumY += p.y;
    }
    return { x: sumX / points.length, y: sumY / points.length };
  },
};
