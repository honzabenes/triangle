import { describe, expect, it } from 'vitest';
import { createEnemy } from '../src/enemies/createEnemy';
import { steerAround } from '../src/enemies/steerAround';
import { turnTowards } from '../src/math/angles';
import {
	circlesOverlap,
	distancePointToSegment,
	pushOutOfCircle,
	segmentCrossesCircle,
} from '../src/math/geometry';
import { seededRandom } from '../src/math/random';
import { approach, distance } from '../src/math/vec2';
import { movePlayers } from '../src/systems/movePlayers';
import { generateObstacles } from '../src/world/generateObstacles';
import { createWorld } from '../src/world/World';

describe('geometry and movement', () => {
	it('computes point-to-segment distance accurately', () => {
		expect(distancePointToSegment({ x: 5, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(4);
		expect(distancePointToSegment({ x: -3, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5);
	});

	it('detects circle overlap and segment-circle intersection', () => {
		expect(circlesOverlap({ x: 0, y: 0 }, 10, { x: 18, y: 0 }, 10)).toBe(true);
		expect(circlesOverlap({ x: 0, y: 0 }, 10, { x: 25, y: 0 }, 10)).toBe(false);
		expect(segmentCrossesCircle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 15 }, 20)).toBe(
			true,
		);
		expect(segmentCrossesCircle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 25 }, 20)).toBe(
			false,
		);
	});

	it('pushes overlapping circles straight out without overshoot', () => {
		const pushed = pushOutOfCircle({ x: 110, y: 100 }, 14, { x: 100, y: 100 }, 30);
		expect(distance(pushed, { x: 100, y: 100 })).toBeCloseTo(44, 5);
	});

	it('turns the shortest way round across pi boundary', () => {
		const next = turnTowards(Math.PI - 0.1, -Math.PI + 0.1, 0.5);
		expect(Math.abs(Math.sin(next - (-Math.PI + 0.1)))).toBeLessThan(1e-6);
	});

	it('eases player velocity smoothly and clamps inside arena', () => {
		const world = createWorld();
		const p0 = world.players[0]!;
		p0.position = { x: 20, y: 20 };
		movePlayers(world, [{ x: -1, y: -1 }, { x: 0, y: 0 }, { x: 0, y: 0 }], 0.1);
		expect(p0.position.x).toBeGreaterThanOrEqual(p0.radius);
		expect(p0.position.y).toBeGreaterThanOrEqual(p0.radius);
	});

	it('steers walkers around pillars without hitting them', () => {
		const obstacle = { id: 1, position: { x: 500, y: 450 }, radius: 40 };
		const heading = steerAround({ x: 350, y: 445 }, 12, { x: 650, y: 450 }, [obstacle]);
		expect(Math.abs(heading.y)).toBeGreaterThan(0.15);
	});

	it('generates fair obstacle layouts clear of center and tracks', () => {
		const obstacles = generateObstacles(seededRandom(42));
		expect(obstacles.length).toBeGreaterThan(0);
		for (const obs of obstacles) {
			expect(distance(obs.position, { x: 800, y: 450 }) - obs.radius).toBeGreaterThanOrEqual(
				240,
			);
			expect(Math.abs(obs.position.x - 480)).toBeGreaterThanOrEqual(46 + 12 + obs.radius);
			expect(Math.abs(obs.position.x - 1120)).toBeGreaterThanOrEqual(46 + 12 + obs.radius);
		}
	});

	it('approaches target vector without overshooting', () => {
		const v = approach({ x: 0, y: 0 }, { x: 3, y: 4 }, 10);
		expect(v).toEqual({ x: 3, y: 4 });
		const enemy = createEnemy(1, 'dasher', { x: 100, y: 100 });
		expect(enemy.kind).toBe('dasher');
	});
});
