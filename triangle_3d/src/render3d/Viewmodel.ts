import * as THREE from 'three';
import { config } from '../config';
import { palette } from '../config/palette';
import { length } from '../math/vec2';
import type { Laser } from '../world/Laser';
import type { World } from '../world/World';
import type { PlayerNozzleAnchors } from './StreamMeshes';

export class Viewmodel {
	readonly root = new THREE.Group();
	private readonly rig = new THREE.Group();
	private readonly leftTip = new THREE.Object3D();
	private readonly rightTip = new THREE.Object3D();
	private readonly leftGlowMat: THREE.MeshBasicMaterial;
	private readonly rightGlowMat: THREE.MeshBasicMaterial;
	private readonly shieldRim: THREE.Mesh;

	private readonly anchors: PlayerNozzleAnchors = {
		left: new THREE.Vector3(),
		right: new THREE.Vector3(),
	};

	constructor() {
		this.root.name = 'FirstPersonViewmodel';

		const bodyMat = new THREE.MeshStandardMaterial({
			color: 0x1e293b,
			roughness: 0.45,
			metalness: 0.35,
		});
		const p1Mat = new THREE.MeshStandardMaterial({
			color: palette.players[0],
			roughness: 0.35,
		});
		const vestSleeveMat = new THREE.MeshStandardMaterial({
			color: palette.vest,
			roughness: 0.6,
		});

		// Central pressurized manifold in lower-center/right of view
		const chassis = new THREE.Mesh(
			new THREE.BoxGeometry(0.24, 0.14, 0.38),
			bodyMat,
		);
		chassis.position.set(0, -0.28, -0.48);
		this.rig.add(chassis);

		const canister = new THREE.Mesh(
			new THREE.CylinderGeometry(0.065, 0.065, 0.24, 12),
			p1Mat,
		);
		canister.rotation.z = Math.PI / 2;
		canister.position.set(0, -0.2, -0.44);
		this.rig.add(canister);

		// Forearm sleeves
		for (const side of [-1, 1]) {
			const arm = new THREE.Mesh(
				new THREE.CylinderGeometry(0.055, 0.07, 0.34, 10),
				vestSleeveMat,
			);
			arm.rotation.x = Math.PI / 2.3;
			arm.rotation.z = side * 0.22;
			arm.position.set(side * 0.2, -0.34, -0.32);
			this.rig.add(arm);
		}

		// Left nozzle (links to Bot #2 Yellow) & Right nozzle (links to Bot #3 Pink)
		this.leftGlowMat = new THREE.MeshBasicMaterial({ color: palette.sanitizer });
		this.rightGlowMat = new THREE.MeshBasicMaterial({ color: palette.sanitizer });

		this.buildBarrel(-0.15, palette.players[1], this.leftGlowMat, this.leftTip);
		this.buildBarrel(0.15, palette.players[2], this.rightGlowMat, this.rightTip);

		// Subtle bubble-shield indicator ring on sprayer
		this.shieldRim = new THREE.Mesh(
			new THREE.TorusGeometry(0.11, 0.014, 8, 20),
			new THREE.MeshBasicMaterial({
				color: 0x67e8f9,
				transparent: true,
				opacity: 0.8,
			}),
		);
		this.shieldRim.position.set(0, -0.2, -0.58);
		this.rig.add(this.shieldRim);

		this.root.add(this.rig);
	}

	private buildBarrel(
		offsetX: number,
		ringHex: string,
		tipMat: THREE.MeshBasicMaterial,
		tipAnchor: THREE.Object3D,
	): void {
		const barrel = new THREE.Mesh(
			new THREE.CylinderGeometry(0.032, 0.042, 0.34, 10),
			new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 }),
		);
		barrel.rotation.x = Math.PI / 2;
		barrel.position.set(offsetX, -0.25, -0.66);

		const collar = new THREE.Mesh(
			new THREE.CylinderGeometry(0.046, 0.046, 0.05, 10),
			new THREE.MeshBasicMaterial({ color: ringHex }),
		);
		collar.rotation.x = Math.PI / 2;
		collar.position.set(offsetX, -0.25, -0.56);

		const tipMesh = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), tipMat);
		tipMesh.position.set(offsetX, -0.25, -0.84);

		tipAnchor.position.set(offsetX, -0.25, -0.86);
		this.rig.add(barrel, collar, tipMesh, tipAnchor);
	}

	updateAndGetAnchors(
		world: World,
		visible: boolean,
		clockSeconds: number,
	): PlayerNozzleAnchors | null {
		this.root.visible = visible;
		if (!visible) return null;

		const p1 = world.players[0];
		const moving = p1 ? Math.min(1, length(p1.velocity) / config.player.speed) : 0;
		const stridePhase = (p1?.walked ?? 0) * 0.075;

		this.rig.position.x = Math.cos(stridePhase) * 0.018 * moving;
		this.rig.position.y =
			Math.abs(Math.sin(stridePhase)) * -0.022 * moving +
			Math.sin(clockSeconds * 2.1) * 0.004;

		this.shieldRim.visible = world.shields > 0;

		const laser01 = world.lasers.find(
			(l) => (l.fromId === 0 && l.toId === 1) || (l.fromId === 1 && l.toId === 0),
		);
		const laser02 = world.lasers.find(
			(l) => (l.fromId === 0 && l.toId === 2) || (l.fromId === 2 && l.toId === 0),
		);
		this.applyTipColor(this.leftGlowMat, laser01);
		this.applyTipColor(this.rightGlowMat, laser02);

		this.root.updateMatrixWorld(true);
		this.leftTip.getWorldPosition(this.anchors.left);
		this.rightTip.getWorldPosition(this.anchors.right);
		return this.anchors;
	}

	private applyTipColor(
		mat: THREE.MeshBasicMaterial,
		laser: Laser | undefined,
	): void {
		if (!laser || laser.snapped) {
			mat.color.set(palette.snappedGrey);
		} else if (laser.blocked) {
			mat.color.set(palette.blockedAmber);
		} else if (laser.strain > 1) {
			mat.color.set(palette.strainRed);
		} else if (laser.strain >= config.laser.strainFrom) {
			mat.color.set(palette.strainOrange);
		} else {
			mat.color.set(palette.sanitizer);
		}
	}
}
