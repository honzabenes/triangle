import { describe, expect, it } from 'vitest';
import { BotController } from '../src/ai/botController';
import { config } from '../src/config';
import { createEnemy } from '../src/enemies/createEnemy';
import { seededRandom } from '../src/math/random';
import { distance, ZERO } from '../src/math/vec2';
import { buildLasers } from '../src/systems/buildLasers';
import { step } from '../src/systems/step';
import { announceTrain } from '../src/systems/updateTrain';
import { createWorld } from '../src/world/World';

describe('allied Bot AI', () => {
	it('immediately evacuates a warning train track before the train arrives', () => {
		const world = createWorld();
		const bots = new BotController();
		const rng = seededRandom(5);
		announceTrain(world, rng);
		const train = world.train!;

		// Place Bot 1 directly on the flashing train track
		world.players[1]!.position = { x: train.trackX, y: 450 };
		world.lasers = buildLasers(world.players, world.obstacles);

		for (let i = 0; i < 60; i++) {
			const dt = 1 / 60;
			step(
				world,
				(w) => bots.computeDirections(w, ZERO, -Math.PI / 6, 'triangle', dt),
				dt,
				rng,
			);
		}
		const distFromTrack = Math.abs(world.players[1]!.position.x - train.trackX);
		expect(distFromTrack).toBeGreaterThan(
			config.train.laneHalfWidth + config.player.radius + 10,
		);
		expect(world.over).toBe(false);
	});

	it('sidesteps a Dasher wind-up telegraph line and survives the sprint', () => {
		const world = createWorld();
		const bots = new BotController();
		const rng = seededRandom(9);
		world.wave.phase = 'active';
		world.wave.queue = ['chaser']; // keep wave open
		world.wave.spawnIn = 99;

		const bot = world.players[1]!;
		const dasher = createEnemy(1, 'dasher', {
			x: bot.position.x,
			y: bot.position.y - 240,
		});
		world.enemies.push(dasher);
		world.lasers = buildLasers(world.players, world.obstacles);

		for (let i = 0; i < 90; i++) {
			const dt = 1 / 60;
			step(
				world,
				(w) => bots.computeDirections(w, ZERO, -Math.PI / 6, 'triangle', dt),
				dt,
				rng,
			);
		}
		expect(world.over).toBe(false);
	});

	it('pulls closer in regroup mode and rescues overstretched streams', () => {
		const world = createWorld();
		const bots = new BotController();
		const rng = seededRandom(14);

		// Stretch Bot 2 near maxLength
		world.players[0]!.position = { x: 600, y: 500 };
		world.players[2]!.position = { x: 600 + config.laser.maxLength * 0.98, y: 500 };
		world.lasers = buildLasers(world.players, world.obstacles);

		const initialDist = distance(
			world.players[0]!.position,
			world.players[2]!.position,
		);

		for (let i = 0; i < 60; i++) {
			const dt = 1 / 60;
			step(
				world,
				(w) => bots.computeDirections(w, ZERO, -Math.PI / 6, 'regroup', dt),
				dt,
				rng,
			);
		}
		const afterDist = distance(
			world.players[0]!.position,
			world.players[2]!.position,
		);
		expect(afterDist).toBeLessThan(initialDist - 120);
		expect(world.lasers.every((l) => !l.snapped)).toBe(true);
	});

	it('clears wave 1 autonomously across multiple random seeds without dying', () => {
		for (const seed of [1, 7, 15, 21, 33]) {
			const world = createWorld();
			const bots = new BotController();
			const rng = seededRandom(seed);
			world.lasers = buildLasers(world.players, world.obstacles);

			for (let i = 0; i < 60 * 42; i++) {
				const dt = 1 / 60;
				step(
					world,
					(w) => bots.computeDirections(w, ZERO, -Math.PI / 6, 'triangle', dt),
					dt,
					rng,
				);
				if (world.over || world.kills >= 4) break;
			}
			expect(
				world.over,
				`seed=${seed} caught=${world.caught} kills=${world.kills}`,
			).toBe(false);
			expect(
				world.kills,
				`seed=${seed} p=${JSON.stringify(world.players.map((p) => ({ x: Math.round(p.position.x), y: Math.round(p.position.y) })))} e=${JSON.stringify(world.enemies.map((e) => ({ x: Math.round(e.position.x), y: Math.round(e.position.y) })))}`,
			).toBeGreaterThanOrEqual(4);
		}
	});

	it('reciprocating scissor-sweep soaks and eliminates a 150 HP Brute safely', () => {
		const world = createWorld();
		const bots = new BotController();
		const rng = seededRandom(44);
		world.wave.phase = 'active';
		world.wave.queue = ['chaser'];
		world.wave.spawnIn = 999;

		const brute = createEnemy(1, 'brute', { x: 1050, y: 450 });
		world.enemies.push(brute);
		world.lasers = buildLasers(world.players, world.obstacles);

		for (let i = 0; i < 60 * 14; i++) {
			const dt = 1 / 60;
			step(
				world,
				(w) => bots.computeDirections(w, ZERO, -Math.PI / 6, 'triangle', dt),
				dt,
				rng,
			);
			if (world.over || world.kills >= 1) break;
		}
		expect(world.over).toBe(false);
		expect(world.kills).toBe(1);
	});
});
