import { config } from '../config';
import type { World } from '../world/World';

export function tickEffects(world: World, dt: number): void {
	for (const effect of Object.keys(world.effects) as (keyof World['effects'])[]) {
		world.effects[effect] = Math.max(0, world.effects[effect] - dt);
	}
}

export function forgetOldThings(world: World): void {
	world.splashes = world.splashes.filter(
		(splash) => world.time - splash.startedAt < config.splash.seconds,
	);
	world.powerups = world.powerups.filter(
		(powerup) => world.time - powerup.spawnedAt < config.powerups.lifeSeconds,
	);
}
