import { config } from '../config';
import { clamp } from '../math/geometry';
import { normalize, ZERO, type Vec2 } from '../math/vec2';
import { INITIAL_PLAYER_YAW } from '../Game';

const KEYBOARD_TURN_SPEED = 2.1;

export interface FpsInputCallbacks {
	onStartOrConfirm: () => void;
	onTogglePause: () => void;
	onUnexpectedUnlock: () => void;
	onToggleFormation: () => void;
	onToggleMute: () => void;
	onToggleDebug: () => void;
}

export class FpsInput {
	private readonly held = new Set<string>();
	private currentYaw = INITIAL_PLAYER_YAW;
	private currentPitch = -0.06;
	private sensitivityMultiplier = 1.0;
	private draggingFallback = false;

	constructor(
		private readonly canvas: HTMLCanvasElement,
		private readonly callbacks: FpsInputCallbacks,
	) {
		this.bindEvents();
	}

	get yaw(): number {
		return this.currentYaw;
	}

	get pitch(): number {
		return this.currentPitch;
	}

	get sensitivity(): number {
		return this.sensitivityMultiplier;
	}

	get isPointerLocked(): boolean {
		return document.pointerLockElement === this.canvas;
	}

	setSensitivity(multiplier: number): void {
		this.sensitivityMultiplier = clamp(multiplier, 0.3, 2.5);
	}

	resetView(yaw = INITIAL_PLAYER_YAW, pitch = -0.06): void {
		this.currentYaw = yaw;
		this.currentPitch = pitch;
	}

	requestLock(): void {
		if (this.isPointerLocked || !this.canvas.requestPointerLock) return;
		try {
			const maybePromise = this.canvas.requestPointerLock() as unknown;
			if (maybePromise instanceof Promise) {
				maybePromise.catch(() => {
					// Browser may reject lock if user pressed Escape right before; drag fallback remains active.
				});
			}
		} catch {
			// Ignore synchronous pointer lock errors in restricted environments.
		}
	}

	exitLock(): void {
		if (this.isPointerLocked && document.exitPointerLock) {
			document.exitPointerLock();
		}
	}

	heldCodes(): string[] {
		return [...this.held];
	}

	updateKeyboardLook(dt: number): void {
		let turn = 0;
		if (this.held.has('KeyE')) turn += 1;
		if (this.held.has('KeyQ')) turn -= 1;
		if (turn !== 0) {
			this.currentYaw += turn * KEYBOARD_TURN_SPEED * dt;
		}
	}

	readMoveDirection(): Vec2 {
		const forward =
			(this.anyHeld(config.keys.forward) ? 1 : 0) -
			(this.anyHeld(config.keys.backward) ? 1 : 0);
		const strafe =
			(this.anyHeld(config.keys.right) ? 1 : 0) -
			(this.anyHeld(config.keys.left) ? 1 : 0);

		if (forward === 0 && strafe === 0) return ZERO;

		const cos = Math.cos(this.currentYaw);
		const sin = Math.sin(this.currentYaw);
		// Forward = (cos, sin), Right = (-sin, cos)
		return normalize({
			x: cos * forward - sin * strafe,
			y: sin * forward + cos * strafe,
		});
	}

	private anyHeld(codes: readonly string[]): boolean {
		return codes.some((code) => this.held.has(code));
	}

	private bindEvents(): void {
		const blockedDefaults = new Set<string>([
			...config.keys.forward,
			...config.keys.backward,
			...config.keys.left,
			...config.keys.right,
			config.keys.formation,
		]);

		window.addEventListener('keydown', (e) => {
			if (blockedDefaults.has(e.code)) e.preventDefault();
			const firstPress = !this.held.has(e.code);
			this.held.add(e.code);
			if (!firstPress) return;

			if (config.keys.start.includes(e.code)) this.callbacks.onStartOrConfirm();
			else if (e.code === config.keys.pause) this.callbacks.onTogglePause();
			else if (e.code === config.keys.formation) this.callbacks.onToggleFormation();
			else if (e.code === config.keys.mute) this.callbacks.onToggleMute();
			else if (e.code === config.keys.debug) this.callbacks.onToggleDebug();
		});

		window.addEventListener('keyup', (e) => {
			this.held.delete(e.code);
		});

		window.addEventListener('blur', () => {
			this.held.clear();
			this.draggingFallback = false;
			this.callbacks.onUnexpectedUnlock();
		});

		document.addEventListener('visibilitychange', () => {
			if (document.hidden) {
				this.held.clear();
				this.callbacks.onUnexpectedUnlock();
			}
		});

		document.addEventListener('pointerlockchange', () => {
			if (!this.isPointerLocked) {
				this.held.clear();
				this.callbacks.onUnexpectedUnlock();
			}
		});

		this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

		this.canvas.addEventListener('mousedown', (e) => {
			if (e.button === 2) {
				e.preventDefault();
				this.callbacks.onToggleFormation();
				return;
			}
			if (e.button === 0) {
				this.draggingFallback = true;
				if (!this.isPointerLocked) this.requestLock();
			}
		});

		window.addEventListener('mouseup', (e) => {
			if (e.button === 0) this.draggingFallback = false;
		});

		window.addEventListener('mousemove', (e) => {
			if (!this.isPointerLocked && !this.draggingFallback) return;
			const sens = config.world3d.mouseSensitivity * this.sensitivityMultiplier;
			this.currentYaw += e.movementX * sens;
			this.currentPitch = clamp(
				this.currentPitch - e.movementY * sens,
				config.world3d.minPitchRadians,
				config.world3d.maxPitchRadians,
			);
		});
	}
}
