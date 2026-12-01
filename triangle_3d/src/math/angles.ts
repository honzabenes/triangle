import type { Vec2 } from './vec2';

export function angleOf(v: Vec2): number {
	return Math.atan2(v.y, v.x);
}

export function angleDifference(from: number, to: number): number {
	return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function turnTowards(current: number, target: number, maxStep: number): number {
	const difference = angleDifference(current, target);
	if (Math.abs(difference) <= maxStep) return target;
	return current + Math.sign(difference) * maxStep;
}
