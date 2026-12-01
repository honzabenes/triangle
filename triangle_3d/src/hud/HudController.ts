import type * as THREE from 'three';
import { config, newsForWave, type EffectKind } from '../config';
import { palette } from '../config/palette';
import type { Game } from '../Game';
import type { Laser } from '../world/Laser';
import { MinimapRenderer } from './MinimapRenderer';
import { ThreatIndicators } from './ThreatIndicators';

export interface HudActions {
	onStart: () => void;
	onResume: () => void;
	onRestart: () => void;
	onToggleMute: () => boolean;
	onSensitivityChange: (value: number) => void;
}

const EFFECT_LABELS: Record<EffectKind, string> = {
	coffee: 'COFFEE ×1.4',
	longHose: 'LONG HOSE ×1.5',
	pressure: 'PRESSURE ×4',
	wetFloor: 'WET FLOOR ×0.5',
};

export class HudController {
	private readonly minimap = new MinimapRenderer();
	private readonly spatial = new ThreatIndicators();

	private readonly playingLayer = document.createElement('div');
	private readonly shieldVignette = document.createElement('div');
	private readonly timeVal = document.createElement('span');
	private readonly killsVal = document.createElement('span');
	private readonly waveVal = document.createElement('span');
	private readonly shieldsEl = document.createElement('div');
	private readonly effectsEl = document.createElement('div');
	private readonly waveBanner = document.createElement('div');
	private readonly trainBanner = document.createElement('div');
	private readonly pickupToast = document.createElement('div');
	private readonly formationEl = document.createElement('div');
	private readonly streamEls: HTMLSpanElement[] = [];

	private readonly titleModal = document.createElement('div');
	private readonly pauseModal = document.createElement('div');
	private readonly overModal = document.createElement('div');
	private readonly overSummary = document.createElement('p');
	private readonly muteBtn = document.createElement('button');
	private readonly debugEl = document.createElement('div');

	constructor(
		root: HTMLElement,
		private readonly actions: HudActions,
	) {
		this.buildPlayingHud();
		this.buildTitleModal();
		this.buildPauseModal();
		this.buildGameOverModal();

		this.debugEl.className = 'debug-panel';
		this.debugEl.style.display = 'none';

		root.append(
			this.spatial.root,
			this.playingLayer,
			this.titleModal,
			this.pauseModal,
			this.overModal,
			this.debugEl,
		);
	}

	sync(
		game: Game,
		camera: THREE.PerspectiveCamera,
		playerYaw: number,
		clockSeconds: number,
		debugInfo: {
			visible: boolean;
			fps: number;
			drawCalls: number;
			heldKeys: string[];
			muted: boolean;
		},
	): void {
		const { phase, world } = game;
		const showHud = phase === 'playing' || phase === 'paused';

		this.playingLayer.style.display = showHud ? 'block' : 'none';
		this.titleModal.style.display = phase === 'title' ? 'flex' : 'none';
		this.pauseModal.style.display = phase === 'paused' ? 'flex' : 'none';
		this.overModal.style.display = phase === 'gameOver' ? 'flex' : 'none';

		this.muteBtn.textContent = debugInfo.muted ? 'SOUND: OFF [M]' : 'SOUND: ON [M]';

		if (showHud) {
			this.updatePlayingHud(game, camera, playerYaw, clockSeconds);
		} else {
			this.spatial.sync(world, camera, playerYaw, false);
		}

		if (phase === 'gameOver') {
			const who = world.caught !== null ? `Janitor #${world.caught + 1}` : 'Crew';
			const cause = world.caughtBy === 'train' ? 'an express train' : 'a station visitor';
			this.overSummary.textContent = `${who} was caught by ${cause}. Survived ${formatTime(world.time)} • Washed away ${world.kills} • Reached Wave ${world.wave.number}.`;
		}

		this.debugEl.style.display = debugInfo.visible ? 'block' : 'none';
		if (debugInfo.visible) {
			const w = world.wave;
			this.debugEl.innerHTML = [
				`FPS: ${Math.round(debugInfo.fps)} | Draw calls: ${debugInfo.drawCalls}`,
				`Wave: ${w.number} (${w.phase}, ${w.queue.length} queued) | Enemies: ${world.enemies.length}`,
				`Bot #2: ${game.bots.getIntent(1)} | Bot #3: ${game.bots.getIntent(2)}`,
				`Keys: [${debugInfo.heldKeys.join(', ')}]`,
			].join('<br/>');
		}
	}

	private updatePlayingHud(
		game: Game,
		camera: THREE.PerspectiveCamera,
		playerYaw: number,
		clockSeconds: number,
	): void {
		const { world, formation } = game;
		this.timeVal.textContent = formatTime(world.time);
		this.killsVal.textContent = String(world.kills);
		this.waveVal.textContent =
			world.wave.phase === 'break'
				? `W${world.wave.number} IN ${Math.ceil(world.wave.breakLeft)}s`
				: `WAVE ${world.wave.number}`;

		this.shieldVignette.style.display = world.shields > 0 ? 'block' : 'none';
		this.shieldsEl.textContent =
			world.shields > 0 ? `🫧 BUBBLE SHIELDS: ${'● '.repeat(world.shields)}` : '';

		// Active timed effects
		this.effectsEl.innerHTML = '';
		for (const kind of Object.keys(world.effects) as EffectKind[]) {
			const left = world.effects[kind];
			if (left <= 0) continue;
			const max = config.powerups.effectSeconds[kind];
			const pct = Math.min(100, (left / max) * 100);
			const row = document.createElement('div');
			row.className = 'effect-bar-row';
			row.innerHTML = `<span>${EFFECT_LABELS[kind]}</span><div class="effect-bar-track"><div class="effect-bar-fill" style="width:${pct.toFixed(0)}%;background:${palette.powerups[kind]}"></div></div>`;
			this.effectsEl.appendChild(row);
		}

		// Wave news announcement during break
		if (world.wave.phase === 'break') {
			this.waveBanner.style.display = 'block';
			this.waveBanner.innerHTML = `<div class="board-header"><span>NEXT: WAVE ${world.wave.number}</span><span>${Math.ceil(world.wave.breakLeft)}s</span></div><div class="board-body" style="color:#fef3c7;font-size:13px">${newsForWave(world.wave.number)}</div>`;
		} else {
			this.waveBanner.style.display = 'none';
		}

		// Train warning
		if (world.train && world.train.warningLeft > 0) {
			const trackNum = world.train.trackX === config.train.trackXs[0] ? 1 : 2;
			this.trainBanner.style.display = 'block';
			this.trainBanner.textContent = `⚠ POZOR, VLAK! — TRACK ${trackNum} (${world.train.warningLeft.toFixed(1)}s)`;
		} else {
			this.trainBanner.style.display = 'none';
		}

		// Recent power-up pickup toast
		if (world.lastPickup && world.time - world.lastPickup.time < 2.6) {
			this.pickupToast.style.display = 'block';
			this.pickupToast.textContent = `JANITOR #${world.lastPickup.pickerId + 1} PICKED UP ${world.lastPickup.kind.toUpperCase()}!`;
		} else {
			this.pickupToast.style.display = 'none';
		}

		// Formation & stream health pills
		const isRegroup = formation === 'regroup';
		this.formationEl.className = isRegroup ? 'formation-pill regroup' : 'formation-pill';
		this.formationEl.textContent = isRegroup
			? 'MODE: TIGHT REGROUP [SPACE / RMB]'
			: 'MODE: TRIANGLE [SPACE / RMB]';

		const labels = ['1↔2', '1↔3', '2↔3'];
		for (let i = 0; i < 3; i++) {
			const el = this.streamEls[i];
			const laser = world.lasers[i];
			if (el) this.applyStreamPill(el, labels[i] ?? '', laser);
		}

		this.minimap.draw(world, playerYaw, clockSeconds);
		this.spatial.sync(
			world,
			camera,
			playerYaw,
			game.phase === 'playing' && !world.over,
		);
	}

	private applyStreamPill(
		el: HTMLSpanElement,
		label: string,
		laser: Laser | undefined,
	): void {
		if (!laser || laser.snapped) {
			el.style.color = palette.snappedGrey;
			el.style.borderColor = palette.snappedGrey;
			el.textContent = `${label} SNAP`;
		} else if (laser.blocked) {
			el.style.color = palette.blockedAmber;
			el.style.borderColor = palette.blockedAmber;
			el.textContent = `${label} CUT`;
		} else if (laser.strain > 1) {
			el.style.color = palette.strainRed;
			el.style.borderColor = palette.strainRed;
			el.textContent = `${label} MAX!`;
		} else if (laser.strain >= config.laser.strainFrom) {
			el.style.color = palette.strainOrange;
			el.style.borderColor = palette.strainOrange;
			el.textContent = `${label} STRAIN`;
		} else {
			el.style.color = palette.sanitizer;
			el.style.borderColor = palette.sanitizer;
			el.textContent = `${label} OK`;
		}
	}

	private buildPlayingHud(): void {
		this.shieldVignette.className = 'shield-vignette';
		this.shieldVignette.style.display = 'none';

		const crosshair = document.createElement('div');
		crosshair.className = 'crosshair';

		const topLeft = document.createElement('div');
		topLeft.className = 'board-panel hud-top-left';
		topLeft.innerHTML = `<div class="board-header"><span>PRAHA HL. N.</span><span>SANITATION</span></div>`;
		const body = document.createElement('div');
		body.className = 'board-body';

		const statsRow = document.createElement('div');
		statsRow.className = 'hud-stats-row';
		statsRow.append(
			this.makeStatCol('SHIFT', this.timeVal),
			this.makeStatCol('WASHED', this.killsVal),
			this.makeStatCol('STATUS', this.waveVal),
		);
		this.shieldsEl.className = 'hud-shields';
		this.effectsEl.className = 'hud-effects';
		body.append(statsRow, this.shieldsEl, this.effectsEl);
		topLeft.appendChild(body);

		const minimapWrap = document.createElement('div');
		minimapWrap.className = 'hud-minimap-wrap';
		const mapCap = document.createElement('div');
		mapCap.className = 'minimap-caption';
		mapCap.textContent = 'HALL RADAR (YOU = ▲)';
		minimapWrap.append(this.minimap.canvas, mapCap);

		const centerTop = document.createElement('div');
		centerTop.className = 'hud-center-top';
		this.waveBanner.className = 'board-panel';
		this.trainBanner.className = 'train-alert';
		this.pickupToast.className = 'pickup-toast';
		centerTop.append(this.trainBanner, this.waveBanner, this.pickupToast);

		const bottomBar = document.createElement('div');
		bottomBar.className = 'board-panel hud-bottom-bar';
		const streamRow = document.createElement('div');
		streamRow.className = 'stream-pills';
		for (let i = 0; i < 3; i++) {
			const pill = document.createElement('span');
			pill.className = 'stream-pill';
			this.streamEls.push(pill);
			streamRow.appendChild(pill);
		}
		bottomBar.append(this.formationEl, streamRow);

		this.playingLayer.append(
			this.shieldVignette,
			crosshair,
			topLeft,
			minimapWrap,
			centerTop,
			bottomBar,
		);
	}

	private makeStatCol(label: string, valueSpan: HTMLSpanElement): HTMLDivElement {
		const col = document.createElement('div');
		const lbl = document.createElement('span');
		lbl.className = 'hud-label';
		lbl.textContent = label;
		col.append(lbl, valueSpan);
		return col;
	}

	private buildTitleModal(): void {
		this.titleModal.className = 'screen-backdrop';
		const card = document.createElement('div');
		card.className = 'board-panel modal-board';
		card.innerHTML = `
			<div class="board-header"><span>PRAHA HLAVNÍ NÁDRAŽÍ</span><span>SINGLEPLAYER 3D SHIFT</span></div>
			<div class="board-body">
				<div class="modal-title">HLAVÁK: SANITATION SQUAD 3D</div>
				<p class="modal-sub">You are <strong>Janitor #1</strong> in first-person view. Allied bots <strong>#2 (Yellow)</strong> and <strong>#3 (Pink)</strong> hold the other two corners of your sanitizer triangle. Sweep streams through visitors — one touch on any janitor ends the shift!</p>
				<div class="grid-cards">
					<div class="info-card"><strong>CONTROLS</strong>WASD: Move • Mouse / QE: Look<br/>Space / Right-Click: Regroup Bots<br/>P / Esc: Pause • M: Mute</div>
					<div class="info-card"><strong>STREAMS & FURNITURE</strong>Overstretched streams turn orange/red and snap after 1s. Pillars cut streams (amber dashes).</div>
					<div class="info-card"><strong>VISITORS & TRAINS</strong>Homeless walk straight; Addicts shake & sprint; Riot Cops need a long soak. Watch for flashing tracks!</div>
				</div>
				<div class="btn-row">
					<span style="font-size:12px;color:#a8780c">Click or press Enter to lock mouse & begin shift</span>
					<button class="board-btn" id="start-shift-btn">Start Shift [Enter]</button>
				</div>
			</div>
		`;
		card.querySelector('#start-shift-btn')?.addEventListener('click', () => {
			this.actions.onStart();
		});
		this.titleModal.appendChild(card);
	}

	private buildPauseModal(): void {
		this.pauseModal.className = 'screen-backdrop';
		const card = document.createElement('div');
		card.className = 'board-panel modal-board';
		card.style.maxWidth = '460px';

		const header = document.createElement('div');
		header.className = 'board-header';
		header.innerHTML = '<span>PRAHA HLAVNÍ NÁDRAŽÍ</span><span>PAUSED</span>';

		const body = document.createElement('div');
		body.className = 'board-body';
		body.innerHTML = '<div class="modal-title">SHIFT PAUSED</div>';

		const sensRow = document.createElement('div');
		sensRow.className = 'setting-row';
		const sensLabel = document.createElement('span');
		sensLabel.textContent = 'Mouse Sensitivity: 1.0×';
		const slider = document.createElement('input');
		slider.type = 'range';
		slider.min = '0.4';
		slider.max = '2.2';
		slider.step = '0.1';
		slider.value = '1.0';
		slider.addEventListener('input', () => {
			const val = Number(slider.value);
			sensLabel.textContent = `Mouse Sensitivity: ${val.toFixed(1)}×`;
			this.actions.onSensitivityChange(val);
		});
		sensRow.append(sensLabel, slider);

		const btnRow = document.createElement('div');
		btnRow.className = 'btn-row';

		this.muteBtn.className = 'board-btn secondary';
		this.muteBtn.textContent = 'SOUND: ON [M]';
		this.muteBtn.addEventListener('click', () => {
			this.actions.onToggleMute();
		});

		const restartBtn = document.createElement('button');
		restartBtn.className = 'board-btn secondary';
		restartBtn.textContent = 'Restart';
		restartBtn.addEventListener('click', () => this.actions.onRestart());

		const resumeBtn = document.createElement('button');
		resumeBtn.className = 'board-btn';
		resumeBtn.textContent = 'Resume [P]';
		resumeBtn.addEventListener('click', () => this.actions.onResume());

		btnRow.append(this.muteBtn, restartBtn, resumeBtn);
		body.append(sensRow, btnRow);
		card.append(header, body);
		this.pauseModal.appendChild(card);
	}

	private buildGameOverModal(): void {
		this.overModal.className = 'screen-backdrop';
		const card = document.createElement('div');
		card.className = 'board-panel modal-board';
		card.style.maxWidth = '520px';

		const header = document.createElement('div');
		header.className = 'board-header';
		header.innerHTML = '<span>PRAHA HLAVNÍ NÁDRAŽÍ</span><span>END OF SHIFT</span>';

		const body = document.createElement('div');
		body.className = 'board-body';
		const title = document.createElement('div');
		title.className = 'modal-title';
		title.textContent = 'SHIFT OVER';
		this.overSummary.className = 'modal-sub';

		const btnRow = document.createElement('div');
		btnRow.className = 'btn-row';
		const againBtn = document.createElement('button');
		againBtn.className = 'board-btn';
		againBtn.textContent = 'New Shift [Enter]';
		againBtn.addEventListener('click', () => this.actions.onStart());
		btnRow.append(document.createElement('span'), againBtn);

		body.append(title, this.overSummary, btnRow);
		card.append(header, body);
		this.overModal.appendChild(card);
	}
}

function formatTime(totalSeconds: number): string {
	const secs = Math.floor(totalSeconds);
	const m = Math.floor(secs / 60);
	const s = secs % 60;
	return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
