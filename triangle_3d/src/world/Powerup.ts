import type { PowerupKind } from '../config';
import type { Vec2 } from '../math/vec2';

export interface Powerup {
	readonly id: number;
	readonly kind: PowerupKind;
	readonly position: Vec2;
	readonly spawnedAt: number;
}
