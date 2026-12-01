import { config, type FormationMode } from '../config';
import { nearestPlayer } from '../enemies/nearestPlayer';
import { steerAround } from '../enemies/steerAround';
import { angleDifference, angleOf } from '../math/angles';
import { clamp, segmentCrossesCircle } from '../math/geometry';
import {
	directionTo,
	distance,
	scale,
	sub,
	ZERO,
	type Vec2,
} from '../math/vec2';
import { laserMaxLength } from '../systems/modifiers';
import type { Enemy } from '../world/Enemy';
import type { Obstacle } from '../world/Obstacle';
import type { Player } from '../world/Player';
import type { World } from '../world/World';
import { isPointNearActiveTrack } from './avoidance';

export interface SweepTracker {
	enemyId: number | null;
	spin: 1 | -1;
	leadBotId: 1 | 2;
}

export function computeTacticalHeading(
	playerHeading: number,
	mode: FormationMode,
	world: World,
): number {
	if (mode === 'regroup' || world.enemies.length === 0) return playerHeading;
	const p1 = world.players[0];
	if (!p1) return playerHeading;

	const urgent = findMostUrgentPair(world);
	if (!urgent) return playerHeading;

	const toThreat = angleOf(sub(urgent.enemy.position, p1.position));
	const diff = angleDifference(playerHeading, toThreat);
	return playerHeading + diff * 0.85;
}

/**
 * Coordinated Rotor-Blade Orbit Sweep around Player 1:
 * When any enemy closes within 350 units of a janitor, Bot 1 and Bot 2 form a wide ~90°
 * triangle sector at radius [200..315] around Player 1 and rotate in unison across the
 * threat's bearing, slicing threats with both radial (P1<->Bot) and chord (Bot1<->Bot2)
 * streams while keeping all three streams unsnapped and safe from contact.
 */
export function computeSweepManeuver(
	bot: Player,
	mode: FormationMode,
	world: World,
	tracker: SweepTracker,
): Vec2 {
	if (mode === 'regroup' || world.enemies.length === 0) {
		tracker.enemyId = null;
		return ZERO;
	}
	const p1 = world.players[0];
	const b1 = world.players[1];
	const b2 = world.players[2];
	if (!p1 || !b1 || !b2) return ZERO;

	const urgent = findMostUrgentPair(world);
	if (!urgent || urgent.enemy.dashing || urgent.dist > 480) {
		tracker.enemyId = null;
		return ZERO;
	}

	const { enemy } = urgent;
	const thetaE = angleOf(sub(enemy.position, p1.position));
	const theta1 = angleOf(sub(b1.position, p1.position));
	const theta2 = angleOf(sub(b2.position, p1.position));

	if (tracker.enemyId !== enemy.id) {
		const diff1 = angleDifference(theta1, thetaE);
		const diff2 = angleDifference(theta2, thetaE);
		const leadBotId: 1 | 2 = Math.abs(diff1) <= Math.abs(diff2) ? 1 : 2;
		const leadDiff = leadBotId === 1 ? diff1 : diff2;
		tracker.enemyId = enemy.id;
		tracker.leadBotId = leadBotId;
		tracker.spin = leadDiff >= 0 ? 1 : -1;
	}

	const myTheta = bot.id === 1 ? theta1 : theta2;
	const sectorGap = 1.48;

	let desiredAngle: number;
	if (bot.id === tracker.leadBotId) {
		desiredAngle = myTheta + tracker.spin * 0.95;
	} else {
		const leadTheta = tracker.leadBotId === 1 ? theta1 : theta2;
		desiredAngle = leadTheta - tracker.spin * sectorGap;
	}

	const distEnemyFromP1 = distance(p1.position, enemy.position);
	const orbitRadius = clamp(distEnemyFromP1 + 125, 205, 315);

	const pad = config.ai.wallMargin;
	const targetSpot: Vec2 = {
		x: clamp(
			p1.position.x + Math.cos(desiredAngle) * orbitRadius,
			pad,
			config.arena.width - pad,
		),
		y: clamp(
			p1.position.y + Math.sin(desiredAngle) * orbitRadius,
			pad,
			config.arena.height - pad,
		),
	};

	const blockers: Obstacle[] = [
		...world.obstacles,
		...world.enemies.map((e) => ({
			id: -e.id,
			position: e.position,
			radius: e.radius + (e.kind === 'brute' ? 95 : 72),
		})),
	];
	const heading = steerAround(bot.position, bot.radius, targetSpot, blockers);
	return scale(heading, 3.8);
}

export function computePowerupSeek(
	bot: Player,
	mode: FormationMode,
	world: World,
): Vec2 {
	if (mode === 'regroup' || world.powerups.length === 0) return ZERO;
	const maxAllowed = laserMaxLength(world) * config.ai.powerupMaxStretchFactor;
	const otherBot = world.players.find((p) => p.id !== 0 && p.id !== bot.id);

	for (const powerup of world.powerups) {
		const myDist = distance(bot.position, powerup.position);
		if (myDist > config.ai.powerupSeekRadius) continue;
		if (otherBot && distance(otherBot.position, powerup.position) + 20 < myDist) continue;
		if (isPointNearActiveTrack(powerup.position, bot.radius, world)) continue;

		const safeFromEnemies = world.enemies.every(
			(enemy) =>
				distance(enemy.position, powerup.position) > 135 &&
				!segmentCrossesCircle(bot.position, powerup.position, enemy.position, 95),
		);
		if (!safeFromEnemies) continue;

		const withinStretch = world.players.every(
			(teammate) =>
				teammate.id === bot.id ||
				distance(powerup.position, teammate.position) <= maxAllowed,
		);
		if (!withinStretch) continue;

		return scale(directionTo(bot.position, powerup.position), 1.35);
	}
	return ZERO;
}

function findMostUrgentPair(
	world: World,
): { enemy: Enemy; victim: Player; dist: number } | null {
	let best: { enemy: Enemy; victim: Player; dist: number } | null = null;
	let bestScore = Infinity;

	for (const enemy of world.enemies) {
		const victim = nearestPlayer(enemy.position, world.players);
		const dist = distance(enemy.position, victim.position);
		if (dist > 680) continue;
		const humanBonus = victim.id === 0 ? (dist < 280 ? 0.4 : 0.7) : 1.0;
		const score = dist * humanBonus;
		if (score < bestScore) {
			bestScore = score;
			best = { enemy, victim, dist };
		}
	}
	return best;
}
