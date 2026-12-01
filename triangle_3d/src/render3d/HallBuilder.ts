import * as THREE from 'three';
import { config } from '../config';
import { palette } from '../config/palette';
import { seededRandom } from '../math/random';
import { HALL_DEPTH_M, HALL_WIDTH_M, toWorldLen, toWorldX } from './coord';

export function buildStationHall(): THREE.Group {
	const group = new THREE.Group();
	group.name = 'StationHall';

	group.add(createFloorMesh());
	group.add(createWallsAndEntrances());
	group.add(createVaultedRoofAndLights());

	return group;
}

function createFloorMesh(): THREE.Mesh {
	const canvas = document.createElement('canvas');
	canvas.width = 2048;
	canvas.height = 1152;
	const ctx = canvas.getContext('2d');
	if (ctx) paintStationFloor(ctx, canvas.width, canvas.height);

	const texture = new THREE.CanvasTexture(canvas);
	texture.colorSpace = THREE.SRGBColorSpace;
	texture.anisotropy = 8;

	const geo = new THREE.PlaneGeometry(HALL_WIDTH_M, HALL_DEPTH_M);
	geo.rotateX(-Math.PI / 2);
	const mat = new THREE.MeshStandardMaterial({
		map: texture,
		roughness: 0.82,
		metalness: 0.06,
	});
	const floor = new THREE.Mesh(geo, mat);
	floor.position.set(HALL_WIDTH_M / 2, 0, HALL_DEPTH_M / 2);
	floor.receiveShadow = true;
	return floor;
}

function paintStationFloor(
	ctx: CanvasRenderingContext2D,
	w: number,
	h: number,
): void {
	const sx = w / config.arena.width;
	const rng = seededRandom(1909);

	// 1. Stone tiles
	const tileSize = 48;
	for (let y = 0; y < h; y += tileSize) {
		for (let x = 0; x < w; x += tileSize) {
			const odd = ((x / tileSize + y / tileSize) | 0) % 2 === 0;
			const jitter = (rng() - 0.5) * 10;
			const base = odd ? 196 + jitter : 182 + jitter;
			ctx.fillStyle = `rgb(${base | 0}, ${(base - 6) | 0}, ${(base - 15) | 0})`;
			ctx.fillRect(x, y, tileSize, tileSize);
			ctx.strokeStyle = 'rgba(70, 60, 50, 0.22)';
			ctx.lineWidth = 2;
			ctx.strokeRect(x, y, tileSize, tileSize);
		}
	}

	// 2. Subtle grime & gum specks
	for (let i = 0; i < 240; i++) {
		ctx.fillStyle =
			rng() < 0.5 ? 'rgba(60, 52, 44, 0.12)' : 'rgba(40, 36, 34, 0.22)';
		ctx.beginPath();
		ctx.arc(rng() * w, rng() * h, 2 + rng() * 9, 0, Math.PI * 2);
		ctx.fill();
	}

	// 3. Yellow tactile guide strips from all 4 doors to center mosaic
	const cx = w / 2;
	const cy = h / 2;
	ctx.strokeStyle = '#eab308';
	ctx.lineWidth = 14;
	ctx.setLineDash([18, 8]);
	ctx.beginPath();
	ctx.moveTo(cx, 0);
	ctx.lineTo(cx, h);
	ctx.moveTo(0, cy);
	ctx.lineTo(w, cy);
	ctx.stroke();
	ctx.setLineDash([]);

	// 4. Compass mosaic in center
	const mosaicR = 165 * sx;
	ctx.save();
	ctx.translate(cx, cy);
	ctx.fillStyle = '#fef3c7';
	ctx.beginPath();
	ctx.arc(0, 0, mosaicR, 0, Math.PI * 2);
	ctx.fill();
	ctx.lineWidth = 10;
	ctx.strokeStyle = '#991b1b';
	ctx.stroke();

	ctx.fillStyle = '#b91c1c';
	for (let i = 0; i < 8; i++) {
		ctx.rotate(Math.PI / 4);
		ctx.beginPath();
		ctx.moveTo(0, -mosaicR * 0.92);
		ctx.lineTo(mosaicR * 0.18, -mosaicR * 0.28);
		ctx.lineTo(-mosaicR * 0.18, -mosaicR * 0.28);
		ctx.closePath();
		ctx.fill();
	}
	ctx.fillStyle = '#d97706';
	ctx.beginPath();
	ctx.arc(0, 0, mosaicR * 0.28, 0, Math.PI * 2);
	ctx.fill();
	ctx.restore();

	// 5. Recessed train tracks with yellow safety lines
	for (const trackSimX of config.train.trackXs) {
		const tx = trackSimX * sx;
		const halfW = config.train.laneHalfWidth * sx;
		ctx.fillStyle = '#292524';
		ctx.fillRect(tx - halfW, 0, halfW * 2, h);

		// Sleepers
		ctx.fillStyle = '#44403c';
		for (let y = 8; y < h; y += 26) {
			ctx.fillRect(tx - halfW * 0.82, y, halfW * 1.64, 10);
		}
		// Twin steel rails
		ctx.fillStyle = '#a8a29e';
		ctx.fillRect(tx - halfW * 0.48, 0, 6, h);
		ctx.fillRect(tx + halfW * 0.48 - 6, 0, 6, h);

		// Yellow safety stripes marking exact train width
		ctx.fillStyle = '#facc15';
		ctx.fillRect(tx - halfW - 5, 0, 7, h);
		ctx.fillRect(tx + halfW - 2, 0, 7, h);
	}
}

function createWallsAndEntrances(): THREE.Group {
	const group = new THREE.Group();
	const h = config.world3d.hallHeight;
	const wallMat = new THREE.MeshStandardMaterial({
		color: 0xd6cab8,
		roughness: 0.88,
	});
	const trimMat = new THREE.MeshStandardMaterial({
		color: 0x4b443c,
		roughness: 0.7,
	});

	// Perimeter walls just outside [0..HALL_WIDTH_M] x [0..HALL_DEPTH_M]
	const thickness = 0.8;
	const northWall = new THREE.Mesh(
		new THREE.BoxGeometry(HALL_WIDTH_M + thickness * 2, h, thickness),
		wallMat,
	);
	northWall.position.set(HALL_WIDTH_M / 2, h / 2, -thickness / 2);

	const southWall = northWall.clone();
	southWall.position.set(HALL_WIDTH_M / 2, h / 2, HALL_DEPTH_M + thickness / 2);

	const westWall = new THREE.Mesh(
		new THREE.BoxGeometry(thickness, h, HALL_DEPTH_M),
		wallMat,
	);
	westWall.position.set(-thickness / 2, h / 2, HALL_DEPTH_M / 2);

	const eastWall = westWall.clone();
	eastWall.position.set(HALL_WIDTH_M + thickness / 2, h / 2, HALL_DEPTH_M / 2);

	group.add(northWall, southWall, westWall, eastWall);

	// Dark stone wainscoting strip along walls
	const wainscotH = 2.1;
	const northBase = new THREE.Mesh(
		new THREE.BoxGeometry(HALL_WIDTH_M, wainscotH, 0.16),
		trimMat,
	);
	northBase.position.set(HALL_WIDTH_M / 2, wainscotH / 2, 0.08);
	const southBase = northBase.clone();
	southBase.position.set(HALL_WIDTH_M / 2, wainscotH / 2, HALL_DEPTH_M - 0.08);
	group.add(northBase, southBase);

	// Four entrance portals & authentic station signs
	group.add(
		createEntrancePortal(
			HALL_WIDTH_M / 2,
			0.12,
			0,
			'NÁSTUPIŠTĚ 1–7  ↑',
			palette.signBlue,
		),
		createEntrancePortal(
			HALL_WIDTH_M / 2,
			HALL_DEPTH_M - 0.12,
			Math.PI,
			'VRCHLICKÉHO SADY • SHERWOOD',
			'#1e3a5f',
		),
		createEntrancePortal(
			0.12,
			HALL_DEPTH_M / 2,
			Math.PI / 2,
			'[M]  METRO C',
			palette.metroRed,
		),
		createEntrancePortal(
			HALL_WIDTH_M - 0.12,
			HALL_DEPTH_M / 2,
			-Math.PI / 2,
			'TAXI • WILSONOVA  →',
			palette.signBlue,
		),
	);

	// Large decorative departure board high on North wall
	const bigBoard = createSignBanner(
		'PRAHA HLAVNÍ NÁDRAŽÍ  •  ODJEZDY / DEPARTURES',
		palette.boardPanel,
		palette.boardAmber,
		14,
		2.0,
	);
	bigBoard.position.set(HALL_WIDTH_M / 2, 8.6, 0.2);
	group.add(bigBoard);

	// Train tunnel portals on North and South walls at both tracks
	const tunnelMat = new THREE.MeshBasicMaterial({ color: 0x090807 });
	const tunnelW = toWorldLen(config.train.laneHalfWidth * 2);
	for (const trackSimX of config.train.trackXs) {
		const wx = toWorldX(trackSimX);
		const northTunnel = new THREE.Mesh(
			new THREE.PlaneGeometry(tunnelW, 4.6),
			tunnelMat,
		);
		northTunnel.position.set(wx, 2.3, 0.18);
		const southTunnel = northTunnel.clone();
		southTunnel.rotation.y = Math.PI;
		southTunnel.position.set(wx, 2.3, HALL_DEPTH_M - 0.18);
		group.add(northTunnel, southTunnel);
	}

	return group;
}

function createEntrancePortal(
	x: number,
	z: number,
	rotY: number,
	label: string,
	bannerColor: string,
): THREE.Group {
	const portal = new THREE.Group();
	portal.position.set(x, 0, z);
	portal.rotation.y = rotY;

	const recess = new THREE.Mesh(
		new THREE.PlaneGeometry(8.5, 4.4),
		new THREE.MeshBasicMaterial({ color: 0x161b22 }),
	);
	recess.position.set(0, 2.2, 0.05);
	portal.add(recess);

	const sign = createSignBanner(label, bannerColor, palette.signText, 8.8, 1.15);
	sign.position.set(0, 5.1, 0.12);
	portal.add(sign);

	return portal;
}

function createSignBanner(
	text: string,
	bgHex: string,
	fgHex: string,
	widthM: number,
	heightM: number,
): THREE.Mesh {
	const canvas = document.createElement('canvas');
	canvas.width = 1024;
	canvas.height = 160;
	const ctx = canvas.getContext('2d');
	if (ctx) {
		ctx.fillStyle = bgHex;
		ctx.fillRect(0, 0, canvas.width, canvas.height);
		ctx.strokeStyle = '#ffffff';
		ctx.lineWidth = 6;
		ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);
		ctx.fillStyle = fgHex;
		ctx.font = 'bold 54px monospace';
		ctx.textAlign = 'center';
		ctx.textBaseline = 'middle';
		ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);
	}
	const tex = new THREE.CanvasTexture(canvas);
	tex.colorSpace = THREE.SRGBColorSpace;
	return new THREE.Mesh(
		new THREE.PlaneGeometry(widthM, heightM),
		new THREE.MeshBasicMaterial({ map: tex }),
	);
}

function createVaultedRoofAndLights(): THREE.Group {
	const group = new THREE.Group();
	const h = config.world3d.hallHeight;

	const ribMat = new THREE.MeshStandardMaterial({
		color: 0x2f353b,
		roughness: 0.6,
		metalness: 0.4,
	});

	// Steel roof trusses spanning depth every 8 meters
	for (let x = 4; x <= HALL_WIDTH_M - 4; x += 8) {
		const beam = new THREE.Mesh(
			new THREE.BoxGeometry(0.45, 0.6, HALL_DEPTH_M),
			ribMat,
		);
		beam.position.set(x, h - 0.3, HALL_DEPTH_M / 2);
		group.add(beam);
	}

	// Vaulted skylight ceiling canopy
	const ceilingMat = new THREE.MeshBasicMaterial({
		color: 0x1e293b,
		side: THREE.BackSide,
	});
	const ceiling = new THREE.Mesh(
		new THREE.BoxGeometry(HALL_WIDTH_M + 1.6, 4, HALL_DEPTH_M + 1.6),
		ceilingMat,
	);
	ceiling.position.set(HALL_WIDTH_M / 2, h + 1.8, HALL_DEPTH_M / 2);
	group.add(ceiling);

	// Glowing skylight panels & angled daylight shafts
	const skylightMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd });
	const shaftMat = new THREE.MeshBasicMaterial({
		color: 0xfef3c7,
		transparent: true,
		opacity: 0.055,
		depthWrite: false,
		blending: THREE.AdditiveBlending,
		side: THREE.DoubleSide,
	});

	for (let x = 12; x <= HALL_WIDTH_M - 12; x += 13) {
		const skylight = new THREE.Mesh(
			new THREE.PlaneGeometry(5.5, HALL_DEPTH_M * 0.68),
			skylightMat,
		);
		skylight.rotation.x = Math.PI / 2;
		skylight.position.set(x, h - 0.05, HALL_DEPTH_M / 2);
		group.add(skylight);

		const shaft = new THREE.Mesh(
			new THREE.PlaneGeometry(5.2, h * 1.08),
			shaftMat,
		);
		shaft.position.set(x + 1.4, h / 2, HALL_DEPTH_M / 2);
		shaft.rotation.z = -0.2;
		group.add(shaft);
	}

	return group;
}
