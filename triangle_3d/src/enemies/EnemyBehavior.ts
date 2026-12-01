import type { Enemy } from '../world/Enemy';
import type { World } from '../world/World';

export interface EnemyBehavior {
	update(enemy: Enemy, world: World, dt: number): void;
}
