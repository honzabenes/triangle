import { SoundEngine } from './audio/SoundEngine';
import { config } from './config';
import { Game, INITIAL_PLAYER_YAW } from './Game';
import { GameLoop } from './GameLoop';
import { HudController } from './hud/HudController';
import { FpsInput } from './input/FpsInput';
import { SceneManager } from './render3d/SceneManager';

function main(): void {
	const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
	const hudRoot = document.querySelector<HTMLElement>('#hud-root');
	if (!canvas || !hudRoot) throw new Error('Missing #game-canvas or #hud-root');

	const game = new Game(Math.random);
	const sceneManager = new SceneManager(canvas);
	const sound = new SoundEngine();
	const debug = { visible: false };

	if (import.meta.env.DEV) {
		Object.assign(window, { game });
	}

	const beginNewShift = (forceRestart: boolean): void => {
		sound.unlock();
		if (forceRestart) {
			game.restart();
		} else if (!game.start()) {
			return;
		}
		input.resetView(INITIAL_PLAYER_YAW);
		sceneManager.resetForNewShift();
		sound.resetTracking(game.world);
		input.requestLock();
	};

	const input = new FpsInput(canvas, {
		onStartOrConfirm: () => beginNewShift(false),
		onTogglePause: () => {
			sound.unlock();
			game.togglePause();
			if (game.phase === 'paused') input.exitLock();
			else if (game.phase === 'playing') input.requestLock();
		},
		onUnexpectedUnlock: () => {
			if (game.phase === 'playing' && !game.world.over) {
				game.pause();
			}
		},
		onToggleFormation: () => {
			if (game.phase !== 'playing' || game.world.over) return;
			sound.unlock();
			const nextMode = game.toggleFormation();
			sound.playFormationPing(nextMode === 'regroup');
		},
		onToggleMute: () => {
			sound.unlock();
			sound.toggleMute();
		},
		onToggleDebug: () => {
			debug.visible = !debug.visible;
		},
	});

	const hud = new HudController(hudRoot, {
		onStart: () => beginNewShift(false),
		onResume: () => {
			sound.unlock();
			game.resume();
			input.requestLock();
		},
		onRestart: () => beginNewShift(true),
		onToggleMute: () => {
			sound.unlock();
			return sound.toggleMute();
		},
		onSensitivityChange: (val) => input.setSensitivity(val),
	});

	const update = (dt: number): void => {
		if (game.phase === 'playing' && !game.world.over) {
			input.updateKeyboardLook(dt);
		}
		const moveDir = input.readMoveDirection();
		const prevPhase = game.phase;
		game.update(moveDir, input.yaw, dt);

		if (prevPhase === 'playing' && game.phase === 'gameOver') {
			input.exitLock();
		}
		sound.sync(game.world, game.phase);
	};

	const render = (dt: number, clockSeconds: number): void => {
		sceneManager.render(game, input.yaw, input.pitch, dt, clockSeconds);
		hud.sync(game, sceneManager.camera, input.yaw, clockSeconds, {
			visible: debug.visible,
			fps: loop.fps,
			drawCalls: sceneManager.drawCalls,
			heldKeys: input.heldCodes(),
			muted: sound.isMuted,
		});
	};

	const loop = new GameLoop(1 / config.stepsPerSecond, update, render);
	loop.start();
}

main();
