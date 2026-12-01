import { config, type FormationMode } from '../config';
import { clamp, pushOutOfCircle, segmentCrossesCircle } from '../math/geometry';
import {
	add,
	directionTo,
	distance,
	dot,
	scale,
	sub,
	ZERO,
	type Vec2,
} from '../math/vec2';
import { laserMaxLength } from '../systems/modifiers';
import type { Player } from '../world/Player';
import type { World } from '../world/World';
import { trainSafeHalfWidth } from './avoidance';

export function computeAnchorPoint(
	botId: number,
	formationHeading: number,
	mode: FormationMode,
	world: World,
): Vec2 {
	const p1 = world.players[0];
	if (!p1) return { x: config.arena.width / 2, y: config.arena.height / 2 };

	const maxLen = laserMaxLength(world);
	const sideFactor =
		mode === 'regroup'
			? config.ai.regroupDistanceFactor
			: config.ai.balancedDistanceFactor;
	const side = maxLen * sideFactor;
	const flankAngle = botId === 1 ? formationHeading - Math.PI / 6 : formationHeading + Math.PI / 6;

	let anchor: Vec2 = {
		x: p1.position.x + Math.cos(flankAngle) * side,
		y: p1.position.y + Math.sin(flankAngle) * side,
	};

	const pad = config.ai.wallMargin;
	anchor = {
		x: clamp(anchor.x, pad, config.arena.width - pad),
		y: clamp(anchor.y, pad, config.arena.height - pad),
	};

	for (const obs of world.obstacles) {
		anchor = pushOutOfCircle(anchor, p1.radius + 32, obs.position, obs.radius);
	}

	if (world.train) {
		const safeHalf = trainSafeHalfWidth(p1.radius) + 12;
		const dx = anchor.x - world.train.trackX;
		if (Math.abs(dx) < safeHalf) {
			const sideSign = p1.position.x >= world.train.trackX ? 1 : -1;
			anchor = {
				x: clamp(world.train.trackX + sideSign * safeHalf, pad, config.arena.width - pad),
				y: anchor.y,
			};
		}
	}
	return anchor;
}

export function computeStrainAndLosCorrection(bot: Player, world: World): Vec2 {
	const maxLen = laserMaxLength(world);
	let force = ZERO;

	for (const laser of world.lasers) {
		if (laser.fromId !== bot.id && laser.toId !== bot.id) continue;
		const partnerId = laser.fromId === bot.id ? laser.toId : laser.fromId;
		const partner = world.players[partnerId];
		if (!partner) continue;

		const dist = distance(bot.position, partner.position);
		const ratio = dist / maxLen;
		if (laser.snapped || ratio > config.ai.strainRescueThreshold) {
			const towards = directionTo(bot.position, partner.position);
			const pull = laser.snapped
				? 3.8
				: ((ratio - config.ai.strainRescueThreshold) /
						(1 - config.ai.strainRescueThreshold)) *
					3.4;
			force = add(force, scale(towards, pull));
		}

		if (laser.blocked) {
			force = add(force, unblockStreamForce(bot, partner, world));
		}
	}
	return force;
}

function unblockStreamForce(bot: Player, partner: Player, world: World): Vec2 {
	const segDir = directionTo(bot.position, partner.position);
	const perp: Vec2 = { x: -segDir.y, y: segDir.x };

	const blocker = world.obstacles.find((obs) =>
		segmentCrossesCircle(bot.position, partner.position, obs.position, obs.radius),
	);
	if (!blocker) return ZERO;

	const fromPillar = sub(bot.position, blocker.position);
	const side = dot(fromPillar, perp) >= 0 ? 1 : -1;
	return scale(perp, side * 1.4);
}
