import type { EnemyKind } from '../config';
import type { EnemyBehavior } from '../enemies/EnemyBehavior';
import type { Vec2 } from '../math/vec2';

export interface Enemy {
	readonly id: number;
	readonly kind: EnemyKind;
	readonly radius: number;
	readonly maxHp: number;
	readonly speed: number;
	readonly behavior: EnemyBehavior;
	position: Vec2;
	velocity: Vec2;
	hp: number;
	facing: number;
	walked: number;
	/** Announced dash direction during wind-up; null otherwise. */
	aim: Vec2 | null;
	/** True while actively sprinting in dash phase. */
	dashing: boolean;
}
