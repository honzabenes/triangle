import { circlesOverlap } from '../math/geometry';
import type { Enemy } from '../world/Enemy';
import type { Player } from '../world/Player';
import type { World } from '../world/World';

export function checkContacts(world: World): void {
	if (world.over) return;
	for (const enemy of world.enemies) {
		if (enemy.hp <= 0) continue;
		const touched = world.players.find((player) => touching(enemy, player));
		if (!touched) continue;

		if (world.shields > 0) {
			world.shields -= 1;
			world.shieldBreaks += 1;
			enemy.hp = 0;
			continue;
		}
		world.over = true;
		world.caught = touched.id;
		world.caughtBy = 'enemy';
		world.caughtSourcePosition = enemy.position;
		return;
	}
}

function touching(enemy: Enemy, player: Player): boolean {
	return circlesOverlap(enemy.position, enemy.radius, player.position, player.radius);
}
