import { config, type FormationMode } from '../config';
import { steerAround } from '../enemies/steerAround';
import { turnTowards } from '../math/angles';
import {
	add,
	distance,
	length,
	lerpVec2,
	normalize,
	scale,
	ZERO,
	type Vec2,
} from '../math/vec2';
import type { Player } from '../world/Player';
import type { World } from '../world/World';
import {
	blockTrackCrossing,
	computeThreatAvoidance,
	computeTrainEvasion,
} from './avoidance';
import { computeAnchorPoint, computeStrainAndLosCorrection } from './formation';
import {
	computePowerupSeek,
	computeSweepManeuver,
	computeTacticalHeading,
	type SweepTracker,
} from './tactics';

export type BotIntent = 'train-evade' | 'dodge' | 'rescue-stream' | 'sweep' | 'formation';

const FORMATION_TURN_RATE = 3.2;

export class BotController {
	private formationHeading = -Math.PI / 6;
	private smoothedDirs: Record<number, Vec2> = { 1: ZERO, 2: ZERO };
	private intents: Record<number, BotIntent> = { 1: 'formation', 2: 'formation' };
	private readonly sweepTracker: SweepTracker = {
		enemyId: null,
		spin: 1,
		leadBotId: 1,
	};

	reset(initialHeading = -Math.PI / 6): void {
		this.formationHeading = initialHeading;
		this.smoothedDirs = { 1: ZERO, 2: ZERO };
		this.intents = { 1: 'formation', 2: 'formation' };
		this.sweepTracker.enemyId = null;
	}

	getIntent(botId: number): BotIntent {
		return this.intents[botId] ?? 'formation';
	}

	computeDirections(
		world: World,
		playerDirection: Vec2,
		playerYaw: number,
		mode: FormationMode,
		dt: number,
	): readonly Vec2[] {
		const targetHeading = computeTacticalHeading(playerYaw, mode, world);
		this.formationHeading = turnTowards(
			this.formationHeading,
			targetHeading,
			FORMATION_TURN_RATE * dt,
		);

		const bot1 = world.players[1];
		const bot2 = world.players[2];
		const dir1 = bot1 ? this.computeSingleBot(bot1, world, mode) : ZERO;
		const dir2 = bot2 ? this.computeSingleBot(bot2, world, mode) : ZERO;

		return [playerDirection, dir1, dir2];
	}

	private computeSingleBot(bot: Player, world: World, mode: FormationMode): Vec2 {
		const trainEscape = computeTrainEvasion(bot, world);
		if (length(trainEscape) > 0) {
			this.intents[bot.id] = 'train-evade';
			return this.smooth(bot.id, normalize(trainEscape));
		}

		const sweepForce = computeSweepManeuver(
			bot,
			world.enemies.length > 0 ? mode : 'regroup',
			world,
			this.sweepTracker,
		);
		const isSweeping = length(sweepForce) > 0;
		const isTightFinish =
			isSweeping && world.enemies.length === 1 && world.wave.queue.length === 0;
		const threatAvoid = computeThreatAvoidance(bot, world, isTightFinish);
		const strainFix = computeStrainAndLosCorrection(bot, world);
		const anchor = computeAnchorPoint(bot.id, this.formationHeading, mode, world);
		const distToAnchor = distance(bot.position, anchor);

		let anchorSteer = ZERO;
		if (distToAnchor > 10) {
			const aroundPillar = steerAround(
				bot.position,
				bot.radius,
				anchor,
				world.obstacles,
			);
			const ramp = Math.min(1, distToAnchor / 55);
			anchorSteer = scale(aroundPillar, 1.55 * ramp);
		}

		const powerupSeek = computePowerupSeek(bot, mode, world);

		const anchorWeight = isSweeping ? 0 : 1.0;
		const sweptAroundObstacles = isSweeping
			? scale(
					steerAround(
						bot.position,
						bot.radius,
						add(bot.position, scale(sweepForce, 80)),
						world.obstacles,
					),
					length(sweepForce),
				)
			: ZERO;

		let combined = add(
			add(threatAvoid, strainFix),
			add(scale(anchorSteer, anchorWeight), add(sweptAroundObstacles, powerupSeek)),
		);
		combined = blockTrackCrossing(bot, combined, world);

		this.intents[bot.id] = classifyIntent(threatAvoid, strainFix, sweepForce);

		const mag = length(combined);
		if (mag < 0.08) {
			this.smoothedDirs[bot.id] = ZERO;
			return ZERO;
		}
		const targetDir = mag > 1 ? normalize(combined) : combined;
		return this.smooth(bot.id, targetDir);
	}

	private smooth(botId: number, target: Vec2): Vec2 {
		const prev = this.smoothedDirs[botId] ?? ZERO;
		const blended = lerpVec2(prev, target, config.ai.smoothing);
		const result = length(blended) > 1 ? normalize(blended) : blended;
		this.smoothedDirs[botId] = result;
		return result;
	}
}

function classifyIntent(
	threatAvoid: Vec2,
	strainFix: Vec2,
	sweepForce: Vec2,
): BotIntent {
	if (length(threatAvoid) > 1.6) return 'dodge';
	if (length(strainFix) > 1.2) return 'rescue-stream';
	if (length(sweepForce) > 0.5) return 'sweep';
	return 'formation';
}
