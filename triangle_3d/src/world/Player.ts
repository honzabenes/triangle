import type { Vec2 } from '../math/vec2';

export interface Player {
	readonly id: number;
	readonly radius: number;
	position: Vec2;
	velocity: Vec2;
	facing: number;
	walked: number;
}
