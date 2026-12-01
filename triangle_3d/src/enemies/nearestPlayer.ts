import { distance, type Vec2 } from '../math/vec2';
import type { Player } from '../world/Player';

export function nearestPlayer(from: Vec2, players: readonly Player[]): Player {
	const first = players[0];
	if (!first) throw new Error('World must contain at least one player');
	let nearest = first;
	let bestDist = distance(from, first.position);

	for (let i = 1; i < players.length; i++) {
		const candidate = players[i];
		if (!candidate) continue;
		const dist = distance(from, candidate.position);
		if (dist < bestDist) {
			bestDist = dist;
			nearest = candidate;
		}
	}
	return nearest;
}
