import * as THREE from 'three';
import { config, type PowerupKind } from '../config';
import { palette } from '../config/palette';
import type { World } from '../world/World';
import { toWorldLen, toWorldX, toWorldZ } from './coord';

const MAX_SLOTS = 4;

const LABELS: Record<PowerupKind, string> = {
	coffee: '☕ COFFEE',
	longHose: '↔ HOSE+',
	pressure: '⚡ JET×4',
	wetFloor: '💧 SLOW',
	shield: '🛡 BUBBLE',
	foamBomb: '💥 FOAM',
};

interface TokenSlot {
	readonly root: THREE.Group;
	readonly discMat: THREE.MeshStandardMaterial;
	readonly beamMat: THREE.MeshBasicMaterial;
	readonly badge: THREE.Sprite;
	currentKind: PowerupKind | null;
}

export class PowerupMeshes {
	readonly group = new THREE.Group();
	private readonly slots: TokenSlot[] = [];
	private readonly badgeTextures: Record<PowerupKind, THREE.CanvasTexture>;

	constructor() {
		this.group.name = 'Powerups';
		this.badgeTextures = {
			coffee: createBadgeTexture('coffee'),
			longHose: createBadgeTexture('longHose'),
			pressure: createBadgeTexture('pressure'),
			wetFloor: createBadgeTexture('wetFloor'),
			shield: createBadgeTexture('shield'),
			foamBomb: createBadgeTexture('foamBomb'),
		};

		const rM = toWorldLen(config.powerups.radius);
		const discGeo = new THREE.CylinderGeometry(rM, rM, 0.14, 20);
		const beamGeo = new THREE.CylinderGeometry(rM * 0.45, rM * 0.72, 2.2, 14, 1, true);

		for (let i = 0; i < MAX_SLOTS; i++) {
			const root = new THREE.Group();
			const discMat = new THREE.MeshStandardMaterial({
				color: 0xffffff,
				emissive: 0xffffff,
				emissiveIntensity: 0.45,
				roughness: 0.3,
			});
			const disc = new THREE.Mesh(discGeo, discMat);
			disc.position.y = 0.22;

			const beamMat = new THREE.MeshBasicMaterial({
				color: 0xffffff,
				transparent: true,
				opacity: 0.18,
				blending: THREE.AdditiveBlending,
				depthWrite: false,
				side: THREE.DoubleSide,
			});
			const beam = new THREE.Mesh(beamGeo, beamMat);
			beam.position.y = 1.15;

			const badge = new THREE.Sprite(
				new THREE.SpriteMaterial({ transparent: true, depthWrite: false }),
			);
			badge.scale.set(1.5, 0.5, 1);
			badge.position.y = 1.15;

			root.add(disc, beam, badge);
			root.visible = false;
			this.group.add(root);
			this.slots.push({ root, discMat, beamMat, badge, currentKind: null });
		}
	}

	sync(world: World, clockSeconds: number): void {
		const { lifeSeconds, blinkLastSeconds } = config.powerups;

		for (let i = 0; i < MAX_SLOTS; i++) {
			const slot = this.slots[i];
			const item = world.powerups[i];
			if (!slot) continue;
			if (!item) {
				slot.root.visible = false;
				continue;
			}

			const age = world.time - item.spawnedAt;
			const remaining = lifeSeconds - age;
			const blinkingHidden =
				remaining <= blinkLastSeconds && Math.sin(clockSeconds * 22) < 0;
			slot.root.visible = !blinkingHidden;
			if (!slot.root.visible) continue;

			if (slot.currentKind !== item.kind) {
				slot.currentKind = item.kind;
				const col = palette.powerups[item.kind];
				slot.discMat.color.set(col);
				slot.discMat.emissive.set(col);
				slot.beamMat.color.set(col);
				slot.badge.material.map = this.badgeTextures[item.kind];
				slot.badge.material.needsUpdate = true;
			}

			slot.root.position.set(
				toWorldX(item.position.x),
				Math.sin(clockSeconds * 3.5 + item.id) * 0.08,
				toWorldZ(item.position.y),
			);
			slot.root.rotation.y = clockSeconds * 1.6;
		}
	}
}

function createBadgeTexture(kind: PowerupKind): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = 256;
	canvas.height = 84;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = 'rgba(13, 13, 15, 0.88)';
		ctx.fillRect(4, 4, 248, 76);
		ctx.strokeStyle = palette.powerups[kind];
		ctx.lineWidth = 5;
		ctx.strokeRect(4, 4, 248, 76);
		ctx.fillStyle = '#ffffff';
		ctx.font = 'bold 30px monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(LABELS[kind], 128, 44);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return tex;
}
