import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { config } from '../src/config';
import { createEnemy } from '../src/enemies/createEnemy';
import { Game } from '../src/Game';
import { seededRandom } from '../src/math/random';
import { ZERO } from '../src/math/vec2';
import { applyFirstPersonPose } from '../src/render3d/coord';
import { step } from '../src/systems/step';
import { createWorld } from '../src/world/World';

describe('game flow, state machine, and 3D camera mapping', () => {
	it('awards same-step laser kill + player contact ties to the crew', () => {
		const world = createWorld();
		const p0 = world.players[0]!;
		const p1 = world.players[1]!;
		p0.position = { x: 500, y: 450 };
		p1.position = { x: 800, y: 450 };

		const chaser = createEnemy(1, 'chaser', { x: 515, y: 450 });
		world.enemies.push(chaser);

		step(world, [ZERO, ZERO, ZERO], 1 / 60, seededRandom(1));
		expect(world.over).toBe(false);
		expect(world.kills).toBe(1);
		expect(world.enemies).toHaveLength(0);
	});

	it('consumes a shield when an enemy touches a janitor away from any laser', () => {
		const world = createWorld();
		world.shields = 1;
		const p0 = world.players[0]!;
		const chaser = createEnemy(1, 'chaser', {
			x: p0.position.x - 18,
			y: p0.position.y + 10,
		});
		world.enemies.push(chaser);

		step(world, [ZERO, ZERO, ZERO], 1 / 60, seededRandom(2));
		expect(world.over).toBe(false);
		expect(world.shields).toBe(0);
		expect(world.kills).toBe(1);
	});

	it('transitions cleanly through title -> playing -> paused -> death freeze -> gameOver -> restart', () => {
		const game = new Game(seededRandom(12));
		expect(game.phase).toBe('title');

		expect(game.start()).toBe(true);
		expect(game.phase).toBe('playing');
		expect(game.toggleFormation()).toBe('regroup');
		expect(game.toggleFormation()).toBe('triangle');

		game.togglePause();
		expect(game.phase).toBe('paused');
		game.resume();
		expect(game.phase).toBe('playing');

		// Trigger contact on Player 1 and verify 1.4s DeathCam freeze-frame before gameOver
		const p0 = game.world.players[0]!;
		game.world.enemies.push(
			createEnemy(99, 'chaser', { x: p0.position.x - 16, y: p0.position.y + 12 }),
		);
		game.update(ZERO, -Math.PI / 6, 1 / 60);
		expect(game.world.over).toBe(true);
		expect(game.phase).toBe('playing');

		game.update(ZERO, -Math.PI / 6, config.gameOverDelaySeconds * 0.5);
		expect(game.deathProgress).toBeGreaterThan(0.4);
		expect(game.phase).toBe('playing');

		game.update(ZERO, -Math.PI / 6, config.gameOverDelaySeconds);
		expect(game.phase).toBe('gameOver');

		expect(game.start()).toBe(true);
		expect(game.phase).toBe('playing');
		expect(game.world.over).toBe(false);
	});

	it('maps 2D yaw/pitch to right-handed 3D camera pose accurately', () => {
		const cam = new THREE.PerspectiveCamera(75, 16 / 9, 0.1, 100);
		const scratch = new THREE.Vector3();
		// Looking North (yaw = -pi/2, pitch = 0) should look along -Z in 3D
		applyFirstPersonPose(cam, { x: 800, y: 450 }, 1.65, -Math.PI / 2, 0, scratch);
		cam.updateMatrixWorld(true);

		const forward = new THREE.Vector3();
		cam.getWorldDirection(forward);
		expect(forward.x).toBeCloseTo(0, 5);
		expect(forward.y).toBeCloseTo(0, 5);
		expect(forward.z).toBeCloseTo(-1, 5);
	});
});
