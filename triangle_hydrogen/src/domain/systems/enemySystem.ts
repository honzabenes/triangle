import type { GameConfig } from '../../config/gameConfig';
import { add, distanceSq, normalize, scale, sub } from '../math/vec2';
import type { Vec2 } from '../math/vec2';
import type { EnemyState } from '../model/entities';
import type { GameState, SimulationEvent } from '../model/gameState';
import type { EnemyType } from '../model/types';
import type { IEnemyBehavior } from '../ports/enemyBehavior';

function getSeparationConfig(type: EnemyType, config: GameConfig): { radius: number; weight: number } {
  const entry = config.enemies[type];
  return { radius: entry.separationRadius, weight: entry.separationWeight };
}

function computeSeparationOffsets(enemies: readonly EnemyState[], config: GameConfig): Vec2[] {
  const offsets: Vec2[] = enemies.map(() => ({ x: 0, y: 0 }));

  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    const sepA = getSeparationConfig(a.type, config);

    for (let j = i + 1; j < enemies.length; j++) {
      const b = enemies[j];
      const maxDist = Math.max(sepA.radius, getSeparationConfig(b.type, config).radius);
      const delta = sub(a.position, b.position);
      const distSq = distanceSq(a.position, b.position);

      if (distSq >= maxDist * maxDist) {
        continue;
      }

      const dist = Math.sqrt(distSq);
      const dir = dist > 1e-6 ? normalize(delta) : { x: 1, y: 0 };
      const strength = (maxDist - dist) / maxDist;
      const push = scale(dir, strength * sepA.weight);

      offsets[i] = add(offsets[i], push);
      offsets[j] = sub(offsets[j], push);
    }
  }

  return offsets;
}

/** Updates enemy AI behaviors, soft separation steering, projectiles, and particles. */
export function updateEnemiesAndProjectiles(
  state: GameState,
  dt: number,
  config: GameConfig,
  behaviors: ReadonlyMap<EnemyType, IEnemyBehavior>,
  events: SimulationEvent[],
): void {
  const spawnProjectile = (position: Vec2, velocity: Vec2): void => {
    state.projectiles.push({
      id: state.nextEntityId++,
      position,
      velocity,
      radius: config.enemies.ranger.projectileRadius,
      remainingLife: config.enemies.ranger.projectileLifetime,
    });
    events.push({ type: 'projectile_fired' });
  };

  for (const enemy of state.enemies) {
    const behavior = behaviors.get(enemy.type);
    behavior?.update(enemy, { dt, players: state.players, config, spawnProjectile });
  }

  const separationForces = computeSeparationOffsets(state.enemies, config);
  for (let i = 0; i < state.enemies.length; i++) {
    const enemy = state.enemies[i];
    const combinedVel = add(enemy.velocity, separationForces[i]);
    enemy.position = add(enemy.position, scale(combinedVel, dt));
  }

  updateProjectiles(state, dt, config);
}

function updateProjectiles(state: GameState, dt: number, config: GameConfig): void {
  const margin = 80;
  const maxX = config.arena.width + margin;
  const maxY = config.arena.height + margin;

  state.projectiles = state.projectiles.filter((proj) => {
    proj.position = add(proj.position, scale(proj.velocity, dt));
    proj.remainingLife -= dt;
    return (
      proj.remainingLife > 0 &&
      proj.position.x >= -margin &&
      proj.position.x <= maxX &&
      proj.position.y >= -margin &&
      proj.position.y <= maxY
    );
  });
}

export function updateParticles(state: GameState, dt: number): void {
  state.particles = state.particles.filter((p) => {
    p.position = add(p.position, scale(p.velocity, dt));
    p.velocity = scale(p.velocity, Math.max(0, 1 - 4 * dt));
    p.remainingLife -= dt;
    return p.remainingLife > 0;
  });
}
