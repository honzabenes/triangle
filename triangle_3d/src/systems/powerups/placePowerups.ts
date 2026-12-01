import { config, type PowerupKind } from '../../config';
import { clamp } from '../../math/geometry';
import type { Random } from '../../math/random';
import { distance, type Vec2 } from '../../math/vec2';
import { allocateId, type World } from '../../world/World';

export function placePowerup(world: World, random: Random): void {
	if (!hasRoomForAnother(world)) return;
	addPowerup(world, freeSpot(world, random), random);
}

export function maybeDropPowerup(world: World, position: Vec2, random: Random): void {
	if (world.wave.number < config.powerups.firstWave || !hasRoomForAnother(world)) return;
	if (random() >= config.powerups.dropChance) return;
	addPowerup(world, insideWalls(position), random);
}

function hasRoomForAnother(world: World): boolean {
	return world.powerups.length < config.powerups.maxOnFloor;
}

function addPowerup(world: World, position: Vec2, random: Random): void {
	world.powerups.push({
		id: allocateId(world),
		kind: pickKind(world, random),
		position,
		spawnedAt: world.time,
	});
}

function pickKind(world: World, random: Random): PowerupKind {
	const shieldsFull = world.shields >= config.powerups.maxShields;
	const offered = config.powerups.kinds.filter((kind) => kind !== 'shield' || !shieldsFull);
	return offered[Math.floor(random() * offered.length)] ?? 'coffee';
}

function freeSpot(world: World, random: Random): Vec2 {
	const { width, height } = config.arena;
	const { wallInset, pillarRoom, placementTries } = config.powerups;
	for (let attempt = 0; attempt < placementTries; attempt++) {
		const spot = {
			x: wallInset + random() * (width - 2 * wallInset),
			y: wallInset + random() * (height - 2 * wallInset),
		};
		const clear = world.obstacles.every(
			(obstacle) => distance(spot, obstacle.position) >= obstacle.radius + pillarRoom,
		);
		if (clear) return spot;
	}
	return { x: width / 2, y: height / 2 };
}

function insideWalls(position: Vec2): Vec2 {
	const { wallInset } = config.powerups;
	return {
		x: clamp(position.x, wallInset, config.arena.width - wallInset),
		y: clamp(position.y, wallInset, config.arena.height - wallInset),
	};
}
