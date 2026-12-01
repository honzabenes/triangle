import { config } from '../config';
import type { Random } from '../math/random';
import { distance } from '../math/vec2';
import type { Obstacle } from './Obstacle';

export function generateObstacles(random: Random): Obstacle[] {
	const { count, maxAttempts } = config.obstacles;
	const obstacles: Obstacle[] = [];

	for (let attempt = 0; attempt < maxAttempts && obstacles.length < count; attempt++) {
		const candidate = randomObstacle(obstacles.length + 1, random);
		if (fits(candidate, obstacles)) obstacles.push(candidate);
	}
	return obstacles;
}

function randomObstacle(id: number, random: Random): Obstacle {
	const { minRadius, maxRadius, edgeMargin } = config.obstacles;
	const { width, height } = config.arena;
	const radius = minRadius + random() * (maxRadius - minRadius);
	const inset = edgeMargin + radius;

	return {
		id,
		radius,
		position: {
			x: inset + random() * (width - 2 * inset),
			y: inset + random() * (height - 2 * inset),
		},
	};
}

function fits(candidate: Obstacle, placed: readonly Obstacle[]): boolean {
	return (
		isClearOfCenter(candidate) &&
		isClearOfTracks(candidate) &&
		placed.every((other) => gapBetween(candidate, other) >= config.obstacles.minGap)
	);
}

function isClearOfCenter({ position, radius }: Obstacle): boolean {
	const center = { x: config.arena.width / 2, y: config.arena.height / 2 };
	return distance(position, center) - radius >= config.obstacles.clearCenterRadius;
}

function isClearOfTracks({ position, radius }: Obstacle): boolean {
	const keepAway = config.train.laneHalfWidth + config.obstacles.trackMargin + radius;
	return config.train.trackXs.every((trackX) => Math.abs(position.x - trackX) >= keepAway);
}

function gapBetween(a: Obstacle, b: Obstacle): number {
	return distance(a.position, b.position) - a.radius - b.radius;
}
