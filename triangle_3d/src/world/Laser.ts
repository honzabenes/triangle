import type { Vec2 } from '../math/vec2';

export interface Laser {
	readonly fromId: number;
	readonly toId: number;
	readonly from: Vec2;
	readonly to: Vec2;
	readonly blocked: boolean;
	readonly strain: number;
	readonly overstretch: number;
	readonly snapped: boolean;
	readonly active: boolean;
}
