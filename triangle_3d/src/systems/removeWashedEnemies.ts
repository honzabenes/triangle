import type { Random } from '../math/random';
import { allocateId, type World } from '../world/World';
import { maybeDropPowerup } from './powerups/placePowerups';

export function removeWashedEnemies(world: World, random: Random): void {
	const washed = world.enemies.filter((enemy) => enemy.hp <= 0);
	if (washed.length === 0) return;

	world.enemies = world.enemies.filter((enemy) => enemy.hp > 0);
	world.kills += washed.length;
	for (const { position, radius } of washed) {
		world.splashes.push({
			id: allocateId(world),
			position,
			radius,
			startedAt: world.time,
		});
		maybeDropPowerup(world, position, random);
	}
}
