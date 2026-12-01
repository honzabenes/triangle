import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import { createEnemy } from '../src/enemies/createEnemy';
import { seededRandom } from '../src/math/random';
import { announceTrain, updateTrain } from '../src/systems/updateTrain';
import { createWorld } from '../src/world/World';

describe('trains', () => {
	it('is harmless during warning and lethal to enemies and players once moving', () => {
		const world = createWorld();
		announceTrain(world, seededRandom(3));
		const train = world.train!;
		world.shields = 2;

		world.players[0]!.position = { x: train.trackX, y: 450 };
		const brute = createEnemy(1, 'brute', { x: train.trackX, y: 200 });
		world.enemies.push(brute);

		updateTrain(world, 1.0);
		expect(world.over).toBe(false);
		expect(brute.hp).toBe(150);

		updateTrain(world, config.train.warningSeconds);
		updateTrain(world, 0.4);
		expect(brute.hp).toBe(0);
		expect(world.over).toBe(true);
		expect(world.caught).toBe(0);
		expect(world.caughtBy).toBe('train');
	});
});
