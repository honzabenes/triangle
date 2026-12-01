import { angleOf } from '../math/angles';
import { segmentCrossesCircle } from '../math/geometry';
import { directionTo, distance, length, sub, type Vec2 } from '../math/vec2';
import type { Obstacle } from '../world/Obstacle';

const CLEARANCE = 6;
const NEAR_MISS = CLEARANCE / 2;

export function steerAround(
	from: Vec2,
	radius: number,
	target: Vec2,
	obstacles: readonly Obstacle[],
): Vec2 {
	const straight = directionTo(from, target);
	const blocker = firstInTheWay(from, radius, target, obstacles);
	if (!blocker) return straight;

	const toBlocker = sub(blocker.position, from);
	const blockerDist = length(toBlocker);
	if (blockerDist === 0) return straight;

	const keepOut = blocker.radius + radius + CLEARANCE;
	const brushAngle = Math.asin(Math.min(1, keepOut / blockerDist));
	const blockerIsOnLeft = straight.x * toBlocker.y - straight.y * toBlocker.x > 0;

	const heading = angleOf(toBlocker) + (blockerIsOnLeft ? -brushAngle : brushAngle);
	return { x: Math.cos(heading), y: Math.sin(heading) };
}

function firstInTheWay(
	from: Vec2,
	radius: number,
	target: Vec2,
	obstacles: readonly Obstacle[],
): Obstacle | undefined {
	const reach = radius + NEAR_MISS;
	return obstacles
		.filter((obstacle) =>
			segmentCrossesCircle(from, target, obstacle.position, obstacle.radius + reach),
		)
		.sort((a, b) => distance(from, a.position) - distance(from, b.position))[0];
}
