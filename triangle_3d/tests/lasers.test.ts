import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import { createEnemy } from '../src/enemies/createEnemy';
import { buildLasers } from '../src/systems/buildLasers';
import { updateLasers } from '../src/systems/updateLasers';
import { createWorld } from '../src/world/World';

describe('sanitizer streams (lasers)', () => {
	it('builds three active lasers in starting formation', () => {
		const world = createWorld();
		const lasers = buildLasers(world.players, world.obstacles);
		expect(lasers).toHaveLength(3);
		expect(lasers.every((l) => l.active && !l.blocked && !l.snapped)).toBe(true);
	});

	it('disables a laser when cut by a pillar', () => {
		const world = createWorld();
		const mid = {
			x: (world.players[0]!.position.x + world.players[1]!.position.x) / 2,
			y: (world.players[0]!.position.y + world.players[1]!.position.y) / 2,
		};
		const blockedWorld = createWorld([{ id: 1, position: mid, radius: 35 }]);
		const lasers = buildLasers(blockedWorld.players, blockedWorld.obstacles);
		expect(lasers[0]!.blocked).toBe(true);
		expect(lasers[0]!.active).toBe(false);
	});

	it('grants 1 second of grace when overstretched, then snaps and recovers in range', () => {
		const world = createWorld();
		world.players[0]!.position = { x: 100, y: 450 };
		world.players[1]!.position = { x: 100 + config.laser.maxLength * 1.15, y: 450 };

		let lasers = buildLasers(world.players, [], config.laser.maxLength, [], 0.6);
		expect(lasers[0]!.strain).toBeGreaterThan(1);
		expect(lasers[0]!.snapped).toBe(false);
		expect(lasers[0]!.active).toBe(true);

		lasers = buildLasers(world.players, [], config.laser.maxLength, lasers, 0.5);
		expect(lasers[0]!.snapped).toBe(true);
		expect(lasers[0]!.active).toBe(false);

		world.players[1]!.position = { x: 400, y: 450 };
		lasers = buildLasers(world.players, [], config.laser.maxLength, lasers, 0.2);
		expect(lasers[0]!.snapped).toBe(false);
		expect(lasers[0]!.active).toBe(true);
	});

	it('snaps immediately beyond snapLengthFactor', () => {
		const world = createWorld();
		world.players[0]!.position = { x: 100, y: 450 };
		world.players[1]!.position = { x: 100 + config.laser.maxLength * 1.5, y: 450 };
		const lasers = buildLasers(world.players, [], config.laser.maxLength, [], 1 / 60);
		expect(lasers[0]!.snapped).toBe(true);
	});

	it('damages enemies touching an active laser', () => {
		const world = createWorld();
		const mid = {
			x: (world.players[0]!.position.x + world.players[1]!.position.x) / 2,
			y: (world.players[0]!.position.y + world.players[1]!.position.y) / 2,
		};
		const brute = createEnemy(1, 'brute', mid);
		world.enemies.push(brute);

		updateLasers(world, 0.5);
		expect(brute.hp).toBeCloseTo(150 - 60, 4);
	});
});
