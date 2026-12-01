import { config } from '../config';
import { angleOf, turnTowards } from '../math/angles';
import { add, length, scale, type Vec2 } from '../math/vec2';
import type { Enemy } from '../world/Enemy';
import type { World } from '../world/World';
import { keepOutOfObstacles } from './keepOutOfObstacles';
import { enemySpeedFactor } from './modifiers';

export function updateEnemies(world: World, dt: number): void {
	const slowdown = enemySpeedFactor(world);

	for (const enemy of world.enemies) {
		enemy.behavior.update(enemy, world, dt);
		const moved = scale(enemy.velocity, slowdown * dt);
		const wanted = add(enemy.position, moved);
		enemy.position = keepOutOfObstacles(wanted, enemy.radius, world.obstacles);
		turnAndStride(enemy, length(moved), dt);
	}
}

function turnAndStride(enemy: Enemy, distMoved: number, dt: number): void {
	enemy.walked += distMoved;
	const heading: Vec2 | null = length(enemy.velocity) > 0 ? enemy.velocity : enemy.aim;
	if (!heading) return;
	enemy.facing = turnTowards(enemy.facing, angleOf(heading), config.enemyTurnSpeed * dt);
}
