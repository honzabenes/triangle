import * as THREE from 'three';
import { config } from '../config';
import { palette } from '../config/palette';
import { distance } from '../math/vec2';
import { toWorldLen, toWorldX, toWorldZ } from '../render3d/coord';
import type { World } from '../world/World';

const MAX_THREAT_CHEVRONS = 8;

export class ThreatIndicators {
	readonly root = document.createElement('div');
	private readonly badge2: HTMLDivElement;
	private readonly badge3: HTMLDivElement;
	private readonly chevrons: HTMLDivElement[] = [];
	private readonly scratchVec = new THREE.Vector3();

	constructor() {
		this.root.className = 'spatial-layer';
		this.badge2 = this.createBotBadge(2, palette.players[1]);
		this.badge3 = this.createBotBadge(3, palette.players[2]);
		this.root.append(this.badge2, this.badge3);

		for (let i = 0; i < MAX_THREAT_CHEVRONS; i++) {
			const chev = document.createElement('div');
			chev.className = 'threat-chevron';
			chev.style.display = 'none';
			this.chevrons.push(chev);
			this.root.appendChild(chev);
		}
	}

	sync(
		world: World,
		camera: THREE.PerspectiveCamera,
		playerYaw: number,
		visible: boolean,
	): void {
		this.root.style.display = visible ? 'block' : 'none';
		if (!visible) return;

		this.updateBotBadge(this.badge2, world, 1, camera, playerYaw);
		this.updateBotBadge(this.badge3, world, 2, camera, playerYaw);
		this.updateThreatChevrons(world, playerYaw);
	}

	private createBotBadge(num: number, color: string): HTMLDivElement {
		const el = document.createElement('div');
		el.className = 'bot-badge';
		el.style.borderColor = color;
		el.style.color = color;
		el.textContent = `#${num}`;
		return el;
	}

	private updateBotBadge(
		badge: HTMLDivElement,
		world: World,
		botIndex: number,
		camera: THREE.PerspectiveCamera,
		playerYaw: number,
	): void {
		const p1 = world.players[0];
		const bot = world.players[botIndex];
		if (!p1 || !bot) {
			badge.style.display = 'none';
			return;
		}

		badge.style.display = 'flex';
		const distM = Math.round(toWorldLen(distance(p1.position, bot.position)));

		this.scratchVec.set(toWorldX(bot.position.x), 2.15, toWorldZ(bot.position.y));
		this.scratchVec.project(camera);

		const w = window.innerWidth;
		const h = window.innerHeight;
		const inFront = this.scratchVec.z < 1;
		const rawX = (this.scratchVec.x * 0.5 + 0.5) * w;
		const rawY = (-this.scratchVec.y * 0.5 + 0.5) * h;

		const pad = 54;
		if (
			inFront &&
			rawX >= pad &&
			rawX <= w - pad &&
			rawY >= pad &&
			rawY <= h - pad
		) {
			badge.style.left = `${rawX}px`;
			badge.style.top = `${rawY}px`;
			badge.textContent = `#${botIndex + 1} · ${distM}m`;
			badge.classList.remove('offscreen');
			return;
		}

		// Clamp to perimeter ellipse in relative horizontal bearing
		const dx = bot.position.x - p1.position.x;
		const dy = bot.position.y - p1.position.y;
		const localRight = -dx * Math.sin(playerYaw) + dy * Math.cos(playerYaw);
		const localForward = dx * Math.cos(playerYaw) + dy * Math.sin(playerYaw);
		const bearing = Math.atan2(localRight, localForward);

		const rx = w * 0.42;
		const ry = h * 0.38;
		const edgeX = w / 2 + Math.sin(bearing) * rx;
		const edgeY = h / 2 - Math.cos(bearing) * ry;

		badge.style.left = `${edgeX}px`;
		badge.style.top = `${edgeY}px`;
		const arrow = bearing > 0 ? '→' : '←';
		badge.textContent = `#${botIndex + 1} ${distM}m ${arrow}`;
		badge.classList.add('offscreen');
	}

	private updateThreatChevrons(world: World, playerYaw: number): void {
		const p1 = world.players[0];
		if (!p1) return;

		let used = 0;
		const cos = Math.cos(playerYaw);
		const sin = Math.sin(playerYaw);

		for (const enemy of world.enemies) {
			if (used >= MAX_THREAT_CHEVRONS) break;
			const dist = distance(p1.position, enemy.position);
			const isUrgentDasher = enemy.aim !== null && dist < 430;
			if (dist > config.threatIndicatorRange && !isUrgentDasher) continue;

			const dx = enemy.position.x - p1.position.x;
			const dy = enemy.position.y - p1.position.y;
			const localRight = -dx * sin + dy * cos;
			const localForward = dx * cos + dy * sin;
			const bearing = Math.atan2(localRight, localForward);

			// Only show off-screen / peripheral threats outside central cone
			if (Math.abs(bearing) < 0.52 && !isUrgentDasher) continue;

			const chev = this.chevrons[used++];
			if (!chev) continue;
			const ringR = 148;
			const cx = window.innerWidth / 2 + Math.sin(bearing) * ringR;
			const cy = window.innerHeight / 2 - Math.cos(bearing) * ringR;

			chev.style.display = 'block';
			chev.style.left = `${cx}px`;
			chev.style.top = `${cy}px`;
			chev.style.transform = `translate(-50%, -50%) rotate(${bearing}rad)`;
			chev.classList.toggle('dasher-alert', isUrgentDasher);
		}

		for (let i = used; i < MAX_THREAT_CHEVRONS; i++) {
			const chev = this.chevrons[i];
			if (chev) chev.style.display = 'none';
		}
	}
}
