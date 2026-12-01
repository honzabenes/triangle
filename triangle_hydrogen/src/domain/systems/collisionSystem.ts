import type { GameConfig } from '../../config/gameConfig';
import { distancePointToSegmentSq } from '../math/geometry';
import { distanceSq } from '../math/vec2';
import type { Vec2 } from '../math/vec2';
import type { EnemyState, ParticleState } from '../model/entities';
import type { GameState, SimulationEvent } from '../model/gameState';
import type { EnemyType } from '../model/types';
import type { IRandom } from '../ports/random';

const ENEMY_PARTICLE_COLORS: Record<EnemyType, string> = {
  swarmer: '#ef4444',
  brute: '#f97316',
  ranger: '#a855f7',
};

function spawnDeathParticles(
  enemy: EnemyState,
  particles: ParticleState[],
  random: IRandom,
): void {
  const count = enemy.type === 'brute' ? 12 : 8;
  const color = ENEMY_PARTICLE_COLORS[enemy.type];
  for (let i = 0; i < count; i++) {
    const angle = random.range(0, Math.PI * 2);
    const speed = random.range(60, 210);
    const life = random.range(0.22, 0.45);
    particles.push({
      position: enemy.position,
      velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
      color,
      radius: random.range(2, 4.2),
      remainingLife: life,
      maxLife: life,
    });
  }
}

function applyLaserDamage(
  state: GameState,
  dt: number,
  config: GameConfig,
  random: IRandom,
  events: SimulationEvent[],
): void {
  const halfWidth = config.laser.hitHalfWidth;
  const tickDamage = config.laser.dps * dt;
  const survivors: EnemyState[] = [];

  for (const enemy of state.enemies) {
    enemy.burningThisTick = false;
    const hitRadiusSq = (enemy.radius + halfWidth) * (enemy.radius + halfWidth);

    for (const edge of state.lasers) {
      if (edge.status === 'broken') {
        continue;
      }
      if (distancePointToSegmentSq(enemy.position, edge.start, edge.end) <= hitRadiusSq) {
        enemy.burningThisTick = true;
        enemy.hp -= tickDamage;
      }
    }

    if (enemy.hp <= 0) {
      state.kills[enemy.type] += 1;
      state.score += config.enemies[enemy.type].score;
      spawnDeathParticles(enemy, state.particles, random);
      events.push({ type: 'enemy_killed', enemyType: enemy.type });
    } else {
      survivors.push(enemy);
    }
  }

  state.enemies = survivors;
}

function triggerDefeat(
  state: GameState,
  playerIndex: 0 | 1 | 2,
  hazardPosition: Vec2,
  hazardRadius: number,
  config: GameConfig,
  events: SimulationEvent[],
): void {
  const player = state.players[playerIndex];
  player.health.current = 0;
  state.phase = 'game_over';
  state.phaseTimer = config.flow.deathFreezeDuration;
  state.restartGuardTimer = config.flow.restartGuardDuration;
  state.deathHighlight = {
    playerId: player.id,
    playerPosition: player.position,
    hazardPosition,
    hazardRadius,
  };
  events.push({ type: 'player_hit', playerId: player.id });
}

/** Resolves laser-vs-enemy damage and one-touch player defeat against enemies and bolts. */
export function resolveCollisions(
  state: GameState,
  dt: number,
  config: GameConfig,
  random: IRandom,
  events: SimulationEvent[],
): void {
  applyLaserDamage(state, dt, config, random, events);

  for (const player of state.players) {
    for (const enemy of state.enemies) {
      const touchRadius = player.radius + enemy.radius;
      if (distanceSq(player.position, enemy.position) <= touchRadius * touchRadius) {
        triggerDefeat(state, player.id, enemy.position, enemy.radius, config, events);
        return;
      }
    }

    for (const proj of state.projectiles) {
      const touchRadius = player.radius + proj.radius;
      if (distanceSq(player.position, proj.position) <= touchRadius * touchRadius) {
        triggerDefeat(state, player.id, proj.position, proj.radius, config, events);
        return;
      }
    }
  }
}
