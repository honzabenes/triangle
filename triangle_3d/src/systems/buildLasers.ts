import { config } from '../config';
import { segmentCrossesCircle } from '../math/geometry';
import { distance, type Vec2 } from '../math/vec2';
import type { Laser } from '../world/Laser';
import type { Obstacle } from '../world/Obstacle';
import type { Player } from '../world/Player';

export function buildLasers(
	players: readonly Player[],
	obstacles: readonly Obstacle[],
	maxLength: number = config.laser.maxLength,
	previous: readonly Laser[] = [],
	dt = 0,
): Laser[] {
	const lasers: Laser[] = [];
	for (let i = 0; i < players.length; i++) {
		const pA = players[i];
		if (!pA) continue;
		for (let j = i + 1; j < players.length; j++) {
			const pB = players[j];
			if (!pB) continue;
			const from = pA.position;
			const to = pB.position;
			const blocked = isBlocked(from, to, obstacles);
			const state = tension(distance(from, to) / maxLength, previous[lasers.length], dt);
			lasers.push({
				fromId: pA.id,
				toId: pB.id,
				from,
				to,
				blocked,
				...state,
				active: !blocked && !state.snapped,
			});
		}
	}
	return lasers;
}

function tension(strain: number, before: Laser | undefined, dt: number) {
	const { snapSeconds, snapLengthFactor, recoverRate } = config.laser;
	const built = before?.overstretch ?? 0;
	const overstretch =
		strain > 1
			? Math.min(snapSeconds, built + dt)
			: Math.max(0, built - recoverRate * dt);

	const justSnapped = overstretch >= snapSeconds || strain > snapLengthFactor;
	const snapped = strain > 1 && (justSnapped || (before?.snapped ?? false));
	return { strain, overstretch, snapped };
}

function isBlocked(from: Vec2, to: Vec2, obstacles: readonly Obstacle[]): boolean {
	return obstacles.some((obstacle) =>
		segmentCrossesCircle(from, to, obstacle.position, obstacle.radius),
	);
}
