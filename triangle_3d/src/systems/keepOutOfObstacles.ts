import { pushOutOfCircle } from '../math/geometry';
import type { Vec2 } from '../math/vec2';
import type { Obstacle } from '../world/Obstacle';

export function keepOutOfObstacles(
	position: Vec2,
	radius: number,
	obstacles: readonly Obstacle[],
): Vec2 {
	return obstacles.reduce(
		(current, obstacle) =>
			pushOutOfCircle(current, radius, obstacle.position, obstacle.radius),
		position,
	);
}
