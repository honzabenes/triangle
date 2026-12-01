import { config } from '../config';
import { palette } from '../config/palette';
import { trainSpan } from '../systems/updateTrain';
import type { Laser } from '../world/Laser';
import type { World } from '../world/World';

const RADAR_SIZE = 204;
const RADAR_SCALE = 0.115;

export class MinimapRenderer {
	readonly canvas: HTMLCanvasElement;
	private readonly ctx: CanvasRenderingContext2D;

	constructor() {
		this.canvas = document.createElement('canvas');
		this.canvas.width = RADAR_SIZE;
		this.canvas.height = RADAR_SIZE;
		this.canvas.className = 'minimap-canvas';
		const ctx = this.canvas.getContext('2d');
		if (!ctx) throw new Error('2D context unavailable for minimap');
		this.ctx = ctx;
	}

	draw(world: World, playerYaw: number, clockSeconds: number): void {
		const ctx = this.ctx;
		const half = RADAR_SIZE / 2;
		const p1 = world.players[0];
		if (!p1) return;

		ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE);

		// Circular radar mask
		ctx.save();
		ctx.beginPath();
		ctx.arc(half, half, half - 3, 0, Math.PI * 2);
		ctx.fillStyle = 'rgba(13, 13, 15, 0.86)';
		ctx.fill();
		ctx.clip();

		// Transform world coordinates into Player-1-facing-up radar space
		ctx.save();
		ctx.translate(half, half);
		ctx.scale(RADAR_SCALE, RADAR_SCALE);
		ctx.rotate(-(playerYaw + Math.PI / 2));
		ctx.translate(-p1.position.x, -p1.position.y);

		// Arena floor & border
		ctx.fillStyle = '#1f1d1b';
		ctx.fillRect(0, 0, config.arena.width, config.arena.height);
		ctx.strokeStyle = '#6b7280';
		ctx.lineWidth = 14;
		ctx.strokeRect(0, 0, config.arena.width, config.arena.height);

		// Train tracks
		for (const tx of config.train.trackXs) {
			const activeWarn =
				world.train &&
				world.train.trackX === tx &&
				world.train.warningLeft > 0;
			ctx.fillStyle = activeWarn
				? Math.sin(clockSeconds * 16) > 0
					? 'rgba(239, 68, 68, 0.65)'
					: 'rgba(239, 68, 68, 0.25)'
				: 'rgba(120, 113, 108, 0.28)';
			ctx.fillRect(
				tx - config.train.laneHalfWidth,
				0,
				config.train.laneHalfWidth * 2,
				config.arena.height,
			);
		}

		// Moving train body
		if (world.train && world.train.warningLeft <= 0) {
			const span = trainSpan(world.train);
			ctx.fillStyle = '#60a5fa';
			ctx.fillRect(
				world.train.trackX - config.train.laneHalfWidth * 0.85,
				span.top,
				config.train.laneHalfWidth * 1.7,
				span.bottom - span.top,
			);
		}

		// Pillars
		ctx.fillStyle = '#78716c';
		for (const obs of world.obstacles) {
			ctx.beginPath();
			ctx.arc(obs.position.x, obs.position.y, obs.radius, 0, Math.PI * 2);
			ctx.fill();
		}

		// Floor power-ups
		for (const pu of world.powerups) {
			ctx.fillStyle = palette.powerups[pu.kind];
			ctx.beginPath();
			ctx.arc(pu.position.x, pu.position.y, 26, 0, Math.PI * 2);
			ctx.fill();
		}

		// Sanitizer streams
		for (const laser of world.lasers) {
			this.drawLaserLine(ctx, laser);
		}

		// Enemies & Dasher aim lines
		for (const enemy of world.enemies) {
			if (enemy.aim) {
				ctx.strokeStyle = palette.dasherTelegraph;
				ctx.lineWidth = 10;
				ctx.setLineDash([24, 16]);
				ctx.beginPath();
				ctx.moveTo(enemy.position.x, enemy.position.y);
				ctx.lineTo(
					enemy.position.x + enemy.aim.x * 320,
					enemy.position.y + enemy.aim.y * 320,
				);
				ctx.stroke();
				ctx.setLineDash([]);
			}

			ctx.fillStyle =
				enemy.kind === 'brute'
					? '#f97316'
					: enemy.kind === 'dasher'
						? '#c084fc'
						: '#ef4444';
			ctx.beginPath();
			ctx.arc(
				enemy.position.x,
				enemy.position.y,
				enemy.kind === 'brute' ? 38 : 22,
				0,
				Math.PI * 2,
			);
			ctx.fill();
		}

		// Allied bots (#2 & #3)
		for (const player of world.players) {
			if (player.id === 0) continue;
			ctx.fillStyle = palette.players[player.id] ?? '#facc15';
			ctx.beginPath();
			ctx.arc(player.position.x, player.position.y, 30, 0, Math.PI * 2);
			ctx.fill();
			ctx.strokeStyle = '#09090b';
			ctx.lineWidth = 8;
			ctx.stroke();
		}

		ctx.restore();

		// Subtle FOV cone from center
		ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
		ctx.beginPath();
		ctx.moveTo(half, half);
		ctx.arc(
			half,
			half,
			half - 6,
			-Math.PI / 2 - 0.66,
			-Math.PI / 2 + 0.66,
		);
		ctx.closePath();
		ctx.fill();

		// Player 1 arrow fixed at center pointing UP
		ctx.fillStyle = palette.players[0];
		ctx.beginPath();
		ctx.moveTo(half, half - 8);
		ctx.lineTo(half + 6, half + 6);
		ctx.lineTo(half, half + 3);
		ctx.lineTo(half - 6, half + 6);
		ctx.closePath();
		ctx.fill();

		ctx.restore();

		// Outer bezel ring + North indicator
		ctx.strokeStyle = palette.boardAmber;
		ctx.lineWidth = 2;
		ctx.beginPath();
		ctx.arc(half, half, half - 2, 0, Math.PI * 2);
		ctx.stroke();

		const northAngle = -Math.PI / 2 - (playerYaw + Math.PI / 2);
		const nx = half + Math.cos(northAngle) * (half - 12);
		const ny = half + Math.sin(northAngle) * (half - 12);
		ctx.fillStyle = '#93c5fd';
		ctx.font = 'bold 11px monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText('N', nx, ny);
	}

	private drawLaserLine(ctx: CanvasRenderingContext2D, laser: Laser): void {
		ctx.lineWidth = laser.active ? 14 : 9;
		if (laser.blocked) {
			ctx.strokeStyle = palette.blockedAmber;
			ctx.setLineDash([24, 18]);
		} else if (laser.snapped) {
			ctx.strokeStyle = palette.snappedGrey;
			ctx.setLineDash([12, 24]);
		} else if (laser.strain > 1) {
			ctx.strokeStyle = palette.strainRed;
		} else if (laser.strain >= config.laser.strainFrom) {
			ctx.strokeStyle = palette.strainOrange;
		} else {
			ctx.strokeStyle = palette.sanitizer;
		}

		ctx.beginPath();
		ctx.moveTo(laser.from.x, laser.from.y);
		ctx.lineTo(laser.to.x, laser.to.y);
		ctx.stroke();
		ctx.setLineDash([]);
	}
}
