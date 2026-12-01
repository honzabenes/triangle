import { add, distance, length, scale, sub, type Vec2 } from './vec2';

export function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function distancePointToSegment(point: Vec2, a: Vec2, b: Vec2): number {
	const ab = sub(b, a);
	const lengthSquared = ab.x * ab.x + ab.y * ab.y;
	if (lengthSquared === 0) return distance(point, a);

	const ap = sub(point, a);
	const t = clamp((ap.x * ab.x + ap.y * ab.y) / lengthSquared, 0, 1);
	return distance(point, add(a, scale(ab, t)));
}

export function closestPointOnSegment(point: Vec2, a: Vec2, b: Vec2): Vec2 {
	const ab = sub(b, a);
	const lengthSquared = ab.x * ab.x + ab.y * ab.y;
	if (lengthSquared === 0) return a;
	const ap = sub(point, a);
	const t = clamp((ap.x * ab.x + ap.y * ab.y) / lengthSquared, 0, 1);
	return add(a, scale(ab, t));
}

export function circlesOverlap(
	centerA: Vec2,
	radiusA: number,
	centerB: Vec2,
	radiusB: number,
): boolean {
	return distance(centerA, centerB) <= radiusA + radiusB;
}

export function segmentCrossesCircle(a: Vec2, b: Vec2, center: Vec2, radius: number): boolean {
	return distancePointToSegment(center, a, b) < radius;
}

export function pushOutOfCircle(
	center: Vec2,
	radius: number,
	fixedCenter: Vec2,
	fixedRadius: number,
): Vec2 {
	const minDistance = radius + fixedRadius;
	const offset = sub(center, fixedCenter);
	const current = length(offset);
	if (current >= minDistance) return center;

	const direction = current === 0 ? { x: 1, y: 0 } : scale(offset, 1 / current);
	return add(fixedCenter, scale(direction, minDistance));
}
