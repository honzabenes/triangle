import type { Random } from '../math/random';
import type { Vec2 } from '../math/vec2';
import type { World } from '../world/World';
import { checkContacts } from './checkContacts';
import { movePlayers } from './movePlayers';
import { collectPowerups } from './powerups/collectPowerups';
import { removeWashedEnemies } from './removeWashedEnemies';
import { forgetOldThings, tickEffects } from './tidyUp';
import { updateEnemies } from './updateEnemies';
import { updateLasers } from './updateLasers';
import { updateTrain } from './updateTrain';
import { runWaves } from './waves/runWaves';

export type DirectionProvider = readonly Vec2[] | ((world: World) => readonly Vec2[]);

/**
 * Advances simulation by one fixed step.
 * Everything that eliminates enemies runs before checkContacts so same-step ties favor the crew.
 */
export function step(
	world: World,
	directions: DirectionProvider,
	dt: number,
	random: Random,
): void {
	world.time += dt;
	tickEffects(world, dt);
	const resolvedDirections =
		typeof directions === 'function' ? directions(world) : directions;
	movePlayers(world, resolvedDirections, dt);
	updateEnemies(world, dt);
	collectPowerups(world);
	updateLasers(world, dt);
	updateTrain(world, dt);
	checkContacts(world);
	removeWashedEnemies(world, random);
	runWaves(world, dt, random);
	forgetOldThings(world);
}
