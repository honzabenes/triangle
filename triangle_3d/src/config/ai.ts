export type FormationMode = 'triangle' | 'regroup';

export const ai = {
	/** Ideal side length as a fraction of max laser length in standard triangle mode. */
	balancedDistanceFactor: 0.56,
	/** Ideal side length as a fraction of max laser length in tight regroup mode. */
	regroupDistanceFactor: 0.34,
	/** Strain ratio above which bots urgently close distance to prevent snapping. */
	strainRescueThreshold: 0.76,
	/** Extra clearance kept outside a flashing or moving train lane. */
	trainSafePadding: 64,
	/** Extra clearance kept outside a Dasher's announced sprint corridor. */
	dasherDodgePadding: 48,
	/** Repulsion radii around enemies so bots never walk into contact. */
	chaserDangerRadius: 175,
	bruteDangerRadius: 215,
	/** Clearance from arena borders and furniture pillars. */
	wallMargin: 65,
	pillarMargin: 32,
	/** Max distance at which a bot detours for a safe floor power-up. */
	powerupSeekRadius: 250,
	powerupMaxStretchFactor: 0.82,
	/** Per-step steering smoothing factor (0..1) to prevent oscillation. */
	smoothing: 0.35,
} as const;
