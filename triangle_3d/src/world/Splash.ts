import type { Vec2 } from '../math/vec2';

export interface Splash {
	readonly id: number;
	readonly position: Vec2;
	readonly radius: number;
	readonly startedAt: number;
}
