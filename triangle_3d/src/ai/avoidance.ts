import { config } from '../config';
import { closestPointOnSegment } from '../math/geometry';
import {
	add,
	directionTo,
	distance,
	dot,
	length,
	normalize,
	scale,
	sub,
	ZERO,
	type Vec2,
} from '../math/vec2';
import type { Enemy } from '../world/Enemy';
import type { Player } from '../world/Player';
import type { World } from '../world/World';

export function trainSafeHalfWidth(playerRadius: number): number {
	return config.train.laneHalfWidth + playerRadius + config.ai.trainSafePadding;
}

export function isPointNearActiveTrack(point: Vec2, playerRadius: number, world: World): boolean {
	if (!world.train) return false;
	return Math.abs(point.x - world.train.trackX) < trainSafeHalfWidth(playerRadius);
}

/** Urgent horizontal escape vector if a bot is inside a warning or moving train lane. */
export function computeTrainEvasion(bot: Player, world: World): Vec2 {
	const train = world.train;
	if (!train) return ZERO;

	const safeHalf = trainSafeHalfWidth(bot.radius);
	const dx = bot.position.x - train.trackX;
	if (Math.abs(dx) >= safeHalf) return ZERO;

	let side = Math.sign(dx);
	if (Math.abs(dx) < 10) {
		const p1 = world.players[0];
		const preferX =
			p1 && Math.abs(p1.position.x - train.trackX) > safeHalf
				? p1.position.x
				: config.arena.width / 2;
		side = preferX >= train.trackX ? 1 : -1;
	}
	// Avoid escaping into an arena wall if track were ever close to one
	if (train.trackX + side * (safeHalf + 30) < bot.radius + 20) side = 1;
	if (train.trackX + side * (safeHalf + 30) > config.arena.width - bot.radius - 20) side = -1;

	return { x: side * 8, y: 0 };
}

/** Prevents any steering vector from pushing a safe bot into an active/warning train lane. */
export function blockTrackCrossing(bot: Player, desired: Vec2, world: World): Vec2 {
	const train = world.train;
	if (!train) return desired;

	const safeHalf = trainSafeHalfWidth(bot.radius);
	const currentDx = bot.position.x - train.trackX;
	if (Math.abs(currentDx) < safeHalf) return desired;

	const movingTowardsTrack = currentDx * desired.x < 0;
	const nextDx = currentDx + desired.x * 28;
	if (movingTowardsTrack && Math.abs(nextDx) < safeHalf + 8) {
		return { x: 0, y: desired.y };
	}
	return desired;
}

export function computeThreatAvoidance(
	bot: Player,
	world: World,
	tightSweeperClearance = false,
): Vec2 {
	let force = ZERO;
	for (const enemy of world.enemies) {
		force = add(force, dasherCorridorDodge(bot, enemy));
		force = add(force, enemyRepulsion(bot, enemy, tightSweeperClearance));
	}
	force = add(force, wallAndPillarRepulsion(bot, world));
	return force;
}

function dasherCorridorDodge(bot: Player, enemy: Enemy): Vec2 {
	const dashDir = enemy.aim ?? (enemy.dashing ? normalize(enemy.velocity) : null);
	if (!dashDir || length(dashDir) === 0) return ZERO;

	const reach = config.dash.dashSpeed * config.dash.dashSeconds + 80;
	const end = add(enemy.position, scale(dashDir, reach));
	const closest = closestPointOnSegment(bot.position, enemy.position, end);
	const corridor = bot.radius + enemy.radius + config.ai.dasherDodgePadding;
	const dist = distance(bot.position, closest);
	if (dist >= corridor) return ZERO;

	const perpA: Vec2 = { x: -dashDir.y, y: dashDir.x };
	const offset = sub(bot.position, closest);
	const side = dot(offset, perpA) >= 0 ? 1 : -1;
	const sidestep = scale(perpA, side);
	const urgency = 4.5 + ((corridor - dist) / corridor) * 4;
	return scale(sidestep, urgency);
}

function enemyRepulsion(
	bot: Player,
	enemy: Enemy,
	tightClearance: boolean,
): Vec2 {
	const baseRadius =
		enemy.kind === 'brute' ? config.ai.bruteDangerRadius : config.ai.chaserDangerRadius;
	const dangerRadius = tightClearance ? baseRadius * 0.74 : baseRadius;
	const dist = distance(bot.position, enemy.position);
	if (dist >= dangerRadius) return ZERO;

	const away = dist === 0 ? { x: 1, y: 0 } : directionTo(enemy.position, bot.position);
	const minSafe = bot.radius + enemy.radius + 10;
	const ratio = Math.max(0, (dangerRadius - dist) / Math.max(1, dangerRadius - minSafe));
	const strength = ratio * ratio * 4.2 + ratio * 0.8;

	// Add tangential component toward arena center so bots circle around enemies instead of cornering
	const toCenter = sub(
		{ x: config.arena.width / 2, y: config.arena.height / 2 },
		bot.position,
	);
	const tangentA: Vec2 = { x: -away.y, y: away.x };
	const tangent = dot(tangentA, toCenter) >= 0 ? tangentA : scale(tangentA, -1);

	return add(scale(away, strength), scale(tangent, ratio * 1.15));
}

function wallAndPillarRepulsion(bot: Player, world: World): Vec2 {
	const margin = config.ai.wallMargin;
	let fx = 0;
	let fy = 0;

	if (bot.position.x < margin) fx += ((margin - bot.position.x) / margin) * 1.8;
	if (bot.position.x > config.arena.width - margin) {
		fx -= ((bot.position.x - (config.arena.width - margin)) / margin) * 1.8;
	}
	if (bot.position.y < margin) fy += ((margin - bot.position.y) / margin) * 1.8;
	if (bot.position.y > config.arena.height - margin) {
		fy -= ((bot.position.y - (config.arena.height - margin)) / margin) * 1.8;
	}

	let push: Vec2 = { x: fx, y: fy };
	for (const obs of world.obstacles) {
		const safe = obs.radius + bot.radius + config.ai.pillarMargin;
		const dist = distance(bot.position, obs.position);
		if (dist < safe) {
			const away = dist === 0 ? { x: 1, y: 0 } : directionTo(obs.position, bot.position);
			push = add(push, scale(away, ((safe - dist) / config.ai.pillarMargin) * 1.6));
		}
	}
	return push;
}
