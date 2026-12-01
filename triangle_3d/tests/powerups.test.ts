import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import { createEnemy } from '../src/enemies/createEnemy';
import { seededRandom } from '../src/math/random';
import {
	enemySpeedFactor,
	laserDamagePerSecond,
	laserHalfWidth,
	laserMaxLength,
	playerSpeed,
} from '../src/systems/modifiers';
import { applyPowerup } from '../src/systems/powerups/applyPowerup';
import { collectPowerups } from '../src/systems/powerups/collectPowerups';
import { placePowerup } from '../src/systems/powerups/placePowerups';
import { forgetOldThings, tickEffects } from '../src/systems/tidyUp';
import { createWorld } from '../src/world/World';

describe('powerups', () => {
	it('applies each timed modifier and refreshes without stacking', () => {
		const world = createWorld();
		const p0 = world.players[0]!;

		applyPowerup(world, 'coffee', p0);
		expect(playerSpeed(world)).toBeCloseTo(config.player.speed * 1.4);
		tickEffects(world, 4);
		applyPowerup(world, 'coffee', p0);
		expect(world.effects.coffee).toBe(config.powerups.effectSeconds.coffee);

		applyPowerup(world, 'longHose', p0);
		expect(laserMaxLength(world)).toBeCloseTo(config.laser.maxLength * 1.5);

		applyPowerup(world, 'pressure', p0);
		expect(laserHalfWidth(world)).toBe(config.laser.halfWidth * 4);
		expect(laserDamagePerSecond(world)).toBe(config.laser.damagePerSecond * 3);

		applyPowerup(world, 'wetFloor', p0);
		expect(enemySpeedFactor(world)).toBe(0.5);
	});

	it('caps shields at maxShields and foamBomb soaks nearby enemies', () => {
		const world = createWorld();
		const p0 = world.players[0]!;
		applyPowerup(world, 'shield', p0);
		applyPowerup(world, 'shield', p0);
		applyPowerup(world, 'shield', p0);
		expect(world.shields).toBe(config.powerups.maxShields);

		const near = createEnemy(1, 'brute', { x: p0.position.x + 100, y: p0.position.y });
		const far = createEnemy(2, 'brute', { x: p0.position.x + 500, y: p0.position.y });
		world.enemies.push(near, far);

		applyPowerup(world, 'foamBomb', p0);
		expect(near.hp).toBeLessThanOrEqual(0);
		expect(far.hp).toBe(150);
	});

	it('collects overlapped tokens and expires uncollected ones', () => {
		const world = createWorld();
		const rng = seededRandom(11);
		placePowerup(world, rng);
		expect(world.powerups).toHaveLength(1);

		world.players[0]!.position = { ...world.powerups[0]!.position };
		collectPowerups(world);
		expect(world.powerups).toHaveLength(0);

		placePowerup(world, rng);
		world.time += config.powerups.lifeSeconds + 1;
		forgetOldThings(world);
		expect(world.powerups).toHaveLength(0);
	});
});
