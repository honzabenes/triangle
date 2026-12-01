import * as THREE from 'three';
import type { EnemyKind } from '../config';
import { palette } from '../config/palette';
import { angleOf } from '../math/angles';
import type { Enemy } from '../world/Enemy';
import type { World } from '../world/World';
import { toWorldLen, toWorldX, toWorldZ } from './coord';

interface JanitorRig {
	readonly root: THREE.Group;
	readonly shieldBubble: THREE.Mesh;
	readonly leftLeg: THREE.Mesh;
	readonly rightLeg: THREE.Mesh;
	readonly bodyGroup: THREE.Group;
}

interface EnemyRig {
	readonly kind: EnemyKind;
	readonly root: THREE.Group;
	readonly bodyGroup: THREE.Group;
	readonly leftLeg: THREE.Mesh;
	readonly rightLeg: THREE.Mesh;
	readonly telegraph: THREE.Mesh | null;
	readonly hpBarGroup: THREE.Group | null;
	readonly hpFill: THREE.Mesh | null;
	inUse: boolean;
}

export class CharacterMeshes {
	readonly group = new THREE.Group();
	private readonly janitors: JanitorRig[] = [];
	private readonly pools: Record<EnemyKind, EnemyRig[]> = {
		chaser: [],
		dasher: [],
		brute: [],
	};
	private readonly activeEnemies = new Map<number, EnemyRig>();

	private readonly sharedLegGeo = new THREE.CylinderGeometry(0.11, 0.1, 0.58, 8);
	private readonly sharedHeadGeo = new THREE.SphereGeometry(0.22, 12, 10);
	private readonly sharedRingGeo = new THREE.RingGeometry(0.52, 0.68, 24);
	private readonly sharedShadowGeo = new THREE.CircleGeometry(0.55, 16);
	private readonly sharedShadowMat = new THREE.MeshBasicMaterial({
		color: 0x120f0c,
		transparent: true,
		opacity: 0.34,
		depthWrite: false,
	});
	private readonly shieldGeo = new THREE.SphereGeometry(0.98, 18, 14);
	private readonly shieldMat = new THREE.MeshStandardMaterial({
		color: 0x67e8f9,
		emissive: 0x22d3ee,
		emissiveIntensity: 0.35,
		transparent: true,
		opacity: 0.28,
		roughness: 0.1,
		depthWrite: false,
	});

	constructor() {
		this.group.name = 'Characters';
		this.sharedRingGeo.rotateX(-Math.PI / 2);
		this.sharedShadowGeo.rotateX(-Math.PI / 2);

		for (let id = 0; id < 3; id++) {
			const rig = this.createJanitorRig(id);
			this.janitors.push(rig);
			this.group.add(rig.root);
		}

		// Pre-warm enemy pools to prevent runtime shader/mesh allocation hitches
		this.warmPool('chaser', 18);
		this.warmPool('dasher', 10);
		this.warmPool('brute', 4);
	}

	sync(
		world: World,
		camera: THREE.Camera,
		hideFirstPersonPlayer: boolean,
		clockSeconds: number,
	): void {
		this.syncJanitors(world, hideFirstPersonPlayer, clockSeconds);
		this.syncEnemies(world, camera, clockSeconds);
	}

	private syncJanitors(
		world: World,
		hideFirstPersonPlayer: boolean,
		clockSeconds: number,
	): void {
		const hasShield = world.shields > 0;
		for (const player of world.players) {
			const rig = this.janitors[player.id];
			if (!rig) continue;

			rig.root.visible = !(player.id === 0 && hideFirstPersonPlayer);
			if (!rig.root.visible) continue;

			rig.root.position.set(
				toWorldX(player.position.x),
				0,
				toWorldZ(player.position.y),
			);
			rig.root.rotation.y = -player.facing;

			const stride = Math.sin(player.walked * 0.08);
			rig.leftLeg.rotation.z = stride * 0.45;
			rig.rightLeg.rotation.z = -stride * 0.45;
			rig.bodyGroup.position.y = Math.abs(stride) * 0.05;

			rig.shieldBubble.visible = hasShield;
			if (hasShield) {
				const pulse = 1 + Math.sin(clockSeconds * 4 + player.id) * 0.04;
				rig.shieldBubble.scale.setScalar(pulse);
			}
		}
	}

	private syncEnemies(
		world: World,
		camera: THREE.Camera,
		clockSeconds: number,
	): void {
		const stillAlive = new Set<number>();

		for (const enemy of world.enemies) {
			stillAlive.add(enemy.id);
			let rig = this.activeEnemies.get(enemy.id);
			if (!rig) {
				rig = this.acquireEnemyRig(enemy.kind);
				this.activeEnemies.set(enemy.id, rig);
			}
			this.updateEnemyRig(rig, enemy, camera, clockSeconds);
		}

		for (const [id, rig] of this.activeEnemies) {
			if (!stillAlive.has(id)) {
				rig.inUse = false;
				rig.root.visible = false;
				this.activeEnemies.delete(id);
			}
		}
	}

	private updateEnemyRig(
		rig: EnemyRig,
		enemy: Enemy,
		camera: THREE.Camera,
		clockSeconds: number,
	): void {
		let wx = toWorldX(enemy.position.x);
		let wz = toWorldZ(enemy.position.y);

		// Violent jitter shake when Dasher is winding up
		if (enemy.aim) {
			wx += Math.sin(clockSeconds * 55 + enemy.id) * 0.09;
			wz += Math.cos(clockSeconds * 62 + enemy.id) * 0.09;
		}

		rig.root.position.set(wx, 0, wz);
		rig.root.rotation.y = -enemy.facing;

		const stride = Math.sin(enemy.walked * 0.09);
		rig.leftLeg.rotation.z = stride * 0.5;
		rig.rightLeg.rotation.z = -stride * 0.5;
		rig.bodyGroup.position.y = Math.abs(stride) * 0.05;

		if (rig.telegraph) {
			if (enemy.aim) {
				rig.telegraph.visible = true;
				const aimAngle = angleOf(enemy.aim);
				rig.telegraph.rotation.y = -(aimAngle - enemy.facing);
				const mat = rig.telegraph.material as THREE.MeshBasicMaterial;
				mat.opacity = 0.55 + Math.sin(clockSeconds * 28) * 0.25;
			} else {
				rig.telegraph.visible = false;
			}
		}

		if (rig.hpBarGroup && rig.hpFill) {
			rig.hpBarGroup.quaternion.copy(camera.quaternion);
			const ratio = Math.max(0.02, enemy.hp / enemy.maxHp);
			rig.hpFill.scale.x = ratio;
			rig.hpFill.position.x = -(1 - ratio) * 0.55;
		}
	}

	private warmPool(kind: EnemyKind, count: number): void {
		for (let i = 0; i < count; i++) {
			const rig = this.createEnemyRig(kind);
			rig.root.visible = false;
			this.pools[kind].push(rig);
			this.group.add(rig.root);
		}
	}

	private acquireEnemyRig(kind: EnemyKind): EnemyRig {
		const pool = this.pools[kind];
		const free = pool.find((item) => !item.inUse);
		if (free) {
			free.inUse = true;
			free.root.visible = true;
			return free;
		}
		const created = this.createEnemyRig(kind);
		created.inUse = true;
		created.root.visible = true;
		pool.push(created);
		this.group.add(created.root);
		return created;
	}

	private createJanitorRig(id: number): JanitorRig {
		const root = new THREE.Group();
		const colorHex = palette.players[id] ?? '#38bdf8';
		const accentMat = new THREE.MeshStandardMaterial({
			color: colorHex,
			roughness: 0.4,
		});
		const vestMat = new THREE.MeshStandardMaterial({
			color: palette.vest,
			roughness: 0.55,
		});
		const darkMat = new THREE.MeshStandardMaterial({
			color: 0x1f2937,
			roughness: 0.8,
		});
		const skinMat = new THREE.MeshStandardMaterial({
			color: palette.skin,
			roughness: 0.65,
		});

		const ring = new THREE.Mesh(
			this.sharedRingGeo,
			new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide }),
		);
		ring.position.y = 0.02;
		root.add(ring);

		const leftLeg = new THREE.Mesh(this.sharedLegGeo, darkMat);
		leftLeg.position.set(0, 0.29, -0.15);
		const rightLeg = new THREE.Mesh(this.sharedLegGeo, darkMat);
		rightLeg.position.set(0, 0.29, 0.15);
		root.add(leftLeg, rightLeg);

		const bodyGroup = new THREE.Group();
		const torso = new THREE.Mesh(
			new THREE.CylinderGeometry(0.28, 0.31, 0.72, 12),
			vestMat,
		);
		torso.position.y = 0.92;
		bodyGroup.add(torso);

		// Backpack sanitizer tank (along -X local back)
		const tank = new THREE.Mesh(
			new THREE.CylinderGeometry(0.16, 0.16, 0.56, 12),
			accentMat,
		);
		tank.position.set(-0.28, 0.96, 0);
		bodyGroup.add(tank);

		// Sprayer nozzle facing +X forward
		const nozzle = new THREE.Mesh(
			new THREE.CylinderGeometry(0.06, 0.08, 0.5, 8),
			accentMat,
		);
		nozzle.rotation.z = -Math.PI / 2;
		nozzle.position.set(0.35, 0.98, 0.14);
		bodyGroup.add(nozzle);

		const head = new THREE.Mesh(this.sharedHeadGeo, skinMat);
		head.position.y = 1.48;
		bodyGroup.add(head);

		const cap = new THREE.Mesh(
			new THREE.CylinderGeometry(0.23, 0.24, 0.15, 12),
			accentMat,
		);
		cap.position.y = 1.62;
		const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.3), accentMat);
		visor.position.set(0.16, 1.56, 0);
		bodyGroup.add(cap, visor);

		root.add(bodyGroup);

		const shieldBubble = new THREE.Mesh(this.shieldGeo, this.shieldMat);
		shieldBubble.position.y = 0.95;
		shieldBubble.visible = false;
		root.add(shieldBubble);

		return { root, shieldBubble, leftLeg, rightLeg, bodyGroup };
	}

	private createEnemyRig(kind: EnemyKind): EnemyRig {
		const root = new THREE.Group();
		const shadow = new THREE.Mesh(this.sharedShadowGeo, this.sharedShadowMat);
		shadow.position.y = 0.015;
		if (kind === 'brute') shadow.scale.setScalar(1.85);
		root.add(shadow);

		const pantsMat = new THREE.MeshStandardMaterial({
			color: 0x27272a,
			roughness: 0.85,
		});
		const leftLeg = new THREE.Mesh(this.sharedLegGeo, pantsMat);
		const rightLeg = new THREE.Mesh(this.sharedLegGeo, pantsMat);
		const legSpread = kind === 'brute' ? 0.24 : 0.14;
		leftLeg.position.set(0, 0.29, -legSpread);
		rightLeg.position.set(0, 0.29, legSpread);
		if (kind === 'brute') {
			leftLeg.scale.set(1.5, 1.2, 1.5);
			rightLeg.scale.set(1.5, 1.2, 1.5);
		}
		root.add(leftLeg, rightLeg);

		const bodyGroup = new THREE.Group();
		let telegraph: THREE.Mesh | null = null;
		let hpBarGroup: THREE.Group | null = null;
		let hpFill: THREE.Mesh | null = null;

		if (kind === 'chaser') {
			this.populateChaserBody(bodyGroup);
		} else if (kind === 'dasher') {
			this.populateDasherBody(bodyGroup);
			telegraph = this.createDasherTelegraph();
			root.add(telegraph);
		} else {
			this.populateBruteBody(bodyGroup);
			const bars = this.createBruteHpBar();
			hpBarGroup = bars.barGroup;
			hpFill = bars.fill;
			root.add(hpBarGroup);
		}

		root.add(bodyGroup);
		return {
			kind,
			root,
			bodyGroup,
			leftLeg,
			rightLeg,
			telegraph,
			hpBarGroup,
			hpFill,
			inUse: false,
		};
	}

	private populateChaserBody(bodyGroup: THREE.Group): void {
		const coat = new THREE.Mesh(
			new THREE.CylinderGeometry(0.26, 0.36, 0.78, 10),
			new THREE.MeshStandardMaterial({ color: palette.chaserCoat, roughness: 0.9 }),
		);
		coat.position.y = 0.92;
		const head = new THREE.Mesh(
			this.sharedHeadGeo,
			new THREE.MeshStandardMaterial({ color: palette.skin, roughness: 0.7 }),
		);
		head.position.y = 1.48;
		const beanie = new THREE.Mesh(
			new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2),
			new THREE.MeshStandardMaterial({ color: palette.chaserBeanie, roughness: 0.9 }),
		);
		beanie.position.y = 1.52;
		// Plastic shopping bag in right hand
		const bag = new THREE.Mesh(
			new THREE.BoxGeometry(0.24, 0.34, 0.16),
			new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }),
		);
		bag.position.set(0.12, 0.62, 0.36);
		bodyGroup.add(coat, head, beanie, bag);
	}

	private populateDasherBody(bodyGroup: THREE.Group): void {
		const hoodieMat = new THREE.MeshStandardMaterial({
			color: palette.dasherHoodie,
			emissive: 0x581c87,
			emissiveIntensity: 0.25,
			roughness: 0.6,
		});
		const torso = new THREE.Mesh(
			new THREE.CylinderGeometry(0.24, 0.28, 0.72, 10),
			hoodieMat,
		);
		torso.position.y = 0.9;
		torso.rotation.z = -0.18; // Hunched forward sprint posture
		const hood = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 10), hoodieMat);
		hood.position.set(0.08, 1.44, 0);
		bodyGroup.add(torso, hood);
	}

	private populateBruteBody(bodyGroup: THREE.Group): void {
		const armorMat = new THREE.MeshStandardMaterial({
			color: palette.bruteArmor,
			roughness: 0.45,
			metalness: 0.3,
		});
		const torso = new THREE.Mesh(
			new THREE.BoxGeometry(0.72, 0.96, 0.92),
			armorMat,
		);
		torso.position.y = 1.12;
		const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), armorMat);
		helmet.position.y = 1.84;

		// Large translucent riot shield held in front (+X)
		const shield = new THREE.Mesh(
			new THREE.BoxGeometry(0.1, 1.45, 1.15),
			new THREE.MeshStandardMaterial({
				color: palette.bruteShield,
				transparent: true,
				opacity: 0.72,
				roughness: 0.2,
			}),
		);
		shield.position.set(0.54, 1.05, 0);

		const stripe = new THREE.Mesh(
			new THREE.BoxGeometry(0.12, 0.22, 1.1),
			new THREE.MeshBasicMaterial({ color: 0x1d4ed8 }),
		);
		stripe.position.set(0.55, 1.42, 0);

		bodyGroup.add(torso, helmet, shield, stripe);
	}

	private createDasherTelegraph(): THREE.Mesh {
		const dashLenM = toWorldLen(340);
		const geo = new THREE.PlaneGeometry(dashLenM, 0.42);
		geo.rotateX(-Math.PI / 2);
		geo.translate(dashLenM / 2, 0.04, 0);
		const mat = new THREE.MeshBasicMaterial({
			color: palette.dasherTelegraph,
			transparent: true,
			opacity: 0.7,
			side: THREE.DoubleSide,
			depthWrite: false,
		});
		const mesh = new THREE.Mesh(geo, mat);
		mesh.visible = false;
		return mesh;
	}

	private createBruteHpBar(): { barGroup: THREE.Group; fill: THREE.Mesh } {
		const barGroup = new THREE.Group();
		barGroup.position.y = 2.48;

		const bg = new THREE.Mesh(
			new THREE.PlaneGeometry(1.16, 0.18),
			new THREE.MeshBasicMaterial({ color: 0x09090b, side: THREE.DoubleSide }),
		);
		const fill = new THREE.Mesh(
			new THREE.PlaneGeometry(1.1, 0.12),
			new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }),
		);
		fill.position.z = 0.01;
		barGroup.add(bg, fill);
		return { barGroup, fill };
	}
}
