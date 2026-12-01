import * as THREE from 'three';
import { config } from '../config';
import type { Game } from '../Game';
import { length } from '../math/vec2';
import { isRunning } from '../systems/modifiers';
import { CharacterMeshes } from './CharacterMeshes';
import { applyFirstPersonPose, HALL_DEPTH_M, HALL_WIDTH_M } from './coord';
import { DeathCam } from './DeathCam';
import { buildStationHall } from './HallBuilder';
import { ObstacleMeshes } from './ObstacleMeshes';
import { PowerupMeshes } from './PowerupMeshes';
import { SplashPool } from './SplashPool';
import { StreamMeshes } from './StreamMeshes';
import { TrainMesh } from './TrainMesh';
import { Viewmodel } from './Viewmodel';

export class SceneManager {
	private readonly renderer: THREE.WebGLRenderer;
	private readonly scene = new THREE.Scene();
	readonly camera: THREE.PerspectiveCamera;

	private readonly obstacles = new ObstacleMeshes();
	private readonly characters = new CharacterMeshes();
	private readonly streams = new StreamMeshes();
	private readonly powerups = new PowerupMeshes();
	private readonly train = new TrainMesh();
	private readonly splashes = new SplashPool();
	private readonly viewmodel = new Viewmodel();
	private readonly deathCam = new DeathCam();

	private readonly scratchLook = new THREE.Vector3();
	private currentFov: number = config.world3d.fov;

	constructor(canvas: HTMLCanvasElement) {
		this.renderer = new THREE.WebGLRenderer({
			canvas,
			antialias: true,
			powerPreference: 'high-performance',
		});
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
		this.renderer.setSize(window.innerWidth, window.innerHeight);
		this.renderer.outputColorSpace = THREE.SRGBColorSpace;

		this.camera = new THREE.PerspectiveCamera(
			config.world3d.fov,
			window.innerWidth / Math.max(1, window.innerHeight),
			0.12,
			130,
		);

		this.setupLighting();
		this.scene.add(
			buildStationHall(),
			this.obstacles.group,
			this.characters.group,
			this.streams.group,
			this.powerups.group,
			this.train.group,
			this.splashes.mesh,
			this.deathCam.ringMesh,
			this.camera,
		);
		this.camera.add(this.viewmodel.root);

		window.addEventListener('resize', this.onResize);
	}

	get drawCalls(): number {
		return this.renderer.info.render.calls;
	}

	resetForNewShift(): void {
		this.deathCam.reset();
	}

	render(game: Game, yaw: number, pitch: number, dt: number, clockSeconds: number): void {
		const { world, phase } = game;
		const inFirstPerson =
			(phase === 'playing' || phase === 'paused') && !world.over;

		// Smooth FOV kick when Coffee speed boost is running
		const targetFov =
			config.world3d.fov +
			(inFirstPerson && isRunning(world, 'coffee') ? config.world3d.coffeeFovBoost : 0);
		if (Math.abs(targetFov - this.currentFov) > 0.05) {
			this.currentFov += (targetFov - this.currentFov) * Math.min(1, dt * 8);
			this.camera.fov = this.currentFov;
			this.camera.updateProjectionMatrix();
		}

		// Position camera according to phase
		if (phase === 'title') {
			this.deathCam.applyTitleOrbit(this.camera, clockSeconds);
		} else if (world.over) {
			this.deathCam.applyDeathReveal(
				this.camera,
				world,
				game.deathProgress,
				clockSeconds,
			);
		} else {
			this.deathCam.reset();
			const p1 = world.players[0];
			if (p1) {
				const moving = Math.min(1, length(p1.velocity) / config.player.speed);
				const bobY = Math.sin(p1.walked * 0.14) * 0.032 * moving;
				applyFirstPersonPose(
					this.camera,
					p1.position,
					config.world3d.eyeHeight + bobY,
					yaw,
					pitch,
					this.scratchLook,
				);
			}
		}

		this.camera.updateMatrixWorld(true);
		const nozzleAnchors = this.viewmodel.updateAndGetAnchors(
			world,
			inFirstPerson,
			clockSeconds,
		);

		this.obstacles.sync(world.obstacles, clockSeconds);
		this.characters.sync(world, this.camera, inFirstPerson, clockSeconds);
		this.streams.sync(world, nozzleAnchors, clockSeconds);
		this.powerups.sync(world, clockSeconds);
		this.train.sync(world, clockSeconds);
		this.splashes.sync(world);

		this.renderer.render(this.scene, this.camera);
	}

	private setupLighting(): void {
		this.scene.background = new THREE.Color(0x15110e);
		this.scene.fog = new THREE.FogExp2(0x1c1917, 0.0085);

		const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x78624c, 1.15);
		hemi.position.set(HALL_WIDTH_M / 2, 16, HALL_DEPTH_M / 2);

		const sun = new THREE.DirectionalLight(0xfef3c7, 1.25);
		sun.position.set(HALL_WIDTH_M * 0.68, 22, HALL_DEPTH_M * 0.28);
		sun.target.position.set(HALL_WIDTH_M / 2, 0, HALL_DEPTH_M / 2);

		const fill = new THREE.DirectionalLight(0x93c5fd, 0.45);
		fill.position.set(HALL_WIDTH_M * 0.2, 12, HALL_DEPTH_M * 0.85);

		this.scene.add(hemi, sun, sun.target, fill);
	}

	private readonly onResize = (): void => {
		const w = window.innerWidth;
		const h = Math.max(1, window.innerHeight);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
		this.renderer.setSize(w, h);
	};
}
