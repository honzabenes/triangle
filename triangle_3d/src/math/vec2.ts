export interface Vec2 {
	readonly x: number;
	readonly y: number;
}

export const ZERO: Vec2 = { x: 0, y: 0 };

export function add(a: Vec2, b: Vec2): Vec2 {
	return { x: a.x + b.x, y: a.y + b.y };
}

export function sub(a: Vec2, b: Vec2): Vec2 {
	return { x: a.x - b.x, y: a.y - b.y };
}

export function scale(v: Vec2, factor: number): Vec2 {
	return { x: v.x * factor, y: v.y * factor };
}

export function dot(a: Vec2, b: Vec2): number {
	return a.x * b.x + a.y * b.y;
}

export function length(v: Vec2): number {
	return Math.hypot(v.x, v.y);
}

export function distance(a: Vec2, b: Vec2): number {
	return length(sub(a, b));
}

export function normalize(v: Vec2): Vec2 {
	const len = length(v);
	return len === 0 ? ZERO : scale(v, 1 / len);
}

export function directionTo(from: Vec2, to: Vec2): Vec2 {
	return normalize(sub(to, from));
}

export function approach(current: Vec2, target: Vec2, maxChange: number): Vec2 {
	const difference = sub(target, current);
	if (length(difference) <= maxChange) return target;
	return add(current, scale(normalize(difference), maxChange));
}

export function lerpVec2(a: Vec2, b: Vec2, t: number): Vec2 {
	return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}
