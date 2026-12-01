import { describe, expect, it } from 'vitest';
import { seededRandom } from '../src/math/random';
import { enemiesOf, planWave } from '../src/systems/waves/planWave';
import { runWaves } from '../src/systems/waves/runWaves';
import { createWorld } from '../src/world/World';

describe('waves', () => {
	it('introduces mechanics gradually across the first five scripted waves', () => {
		expect(planWave(1).powerup).toBe(false);
		expect(planWave(2).powerup).toBe(true);
		expect(planWave(3).enemies.dasher).toBe(2);
		expect(planWave(4).trains).toBe(1);
		expect(planWave(5).enemies.brute).toBe(1);
	});

	it('scales enemy counts and trains in endless waves', () => {
		const w6 = planWave(6);
		const w10 = planWave(10);
		expect(enemiesOf(w10).length).toBeGreaterThan(enemiesOf(w6).length);
		expect(w6.trains).toBe(1);
		expect(w10.trains).toBe(2);
	});

	it('spawns nothing during break and transitions to active wave when break ends', () => {
		const world = createWorld();
		const rng = seededRandom(7);
		runWaves(world, 2.0, rng);
		expect(world.wave.phase).toBe('break');
		expect(world.enemies).toHaveLength(0);

		runWaves(world, 2.5, rng);
		expect(world.wave.phase).toBe('active');

		runWaves(world, 0.05, rng);
		expect(world.enemies).toHaveLength(1);
	});
});
