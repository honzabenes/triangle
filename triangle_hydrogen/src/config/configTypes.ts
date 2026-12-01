export interface ArenaConfig {
  readonly width: number;
  readonly height: number;
  readonly playerMargin: number;
}

export interface PlayerConfig {
  readonly radius: number;
  readonly speed: number;
  readonly spawnCircumradius: number;
  readonly initialHp: number;
}

export interface LaserConfig {
  readonly maxLength: number;
  readonly warningRatio: number;
  readonly hitHalfWidth: number;
  readonly dps: number;
}

export interface SwarmerConfig {
  readonly radius: number;
  readonly speed: number;
  readonly hp: number;
  readonly score: number;
  readonly separationRadius: number;
  readonly separationWeight: number;
}

export interface BruteConfig {
  readonly radius: number;
  readonly speed: number;
  readonly hp: number;
  readonly score: number;
  readonly burnSpeedMultiplier: number;
  readonly separationRadius: number;
  readonly separationWeight: number;
}

export interface RangerConfig {
  readonly radius: number;
  readonly speed: number;
  readonly hp: number;
  readonly score: number;
  readonly preferredMinDist: number;
  readonly preferredMaxDist: number;
  readonly aimDuration: number;
  readonly cooldownDuration: number;
  readonly projectileSpeed: number;
  readonly projectileRadius: number;
  readonly projectileLifetime: number;
  readonly separationRadius: number;
  readonly separationWeight: number;
}

export interface SpawningConfig {
  readonly offEdgeOffset: number;
  readonly telegraphDuration: number;
  readonly minSafePlayerDist: number;
  readonly maxSafeAttempts: number;
  readonly maxActiveEnemies: number;
  readonly baseInterval: number;
  readonly minInterval: number;
  readonly escalationRate: number;
}

export interface FlowConfig {
  readonly countdownDuration: number;
  readonly deathFreezeDuration: number;
  readonly restartGuardDuration: number;
  readonly fixedDt: number;
  readonly maxFrameDt: number;
}

export interface GameConfig {
  readonly arena: ArenaConfig;
  readonly player: PlayerConfig;
  readonly laser: LaserConfig;
  readonly enemies: {
    readonly swarmer: SwarmerConfig;
    readonly brute: BruteConfig;
    readonly ranger: RangerConfig;
  };
  readonly spawning: SpawningConfig;
  readonly survivalPointsPerSec: number;
  readonly flow: FlowConfig;
}
