import type { ICollidable } from '../core/types';
import { Vec2 } from '../math/Vec2';

export interface PlayerInit {
  readonly index: number;
  readonly label: string;
  readonly color: string;
  readonly radius: number;
  readonly speed: number;
  readonly startPosition: Vec2;
}

export class Player implements ICollidable {
  public readonly index: number;
  public readonly label: string;
  public readonly color: string;
  public readonly radius: number;
  public readonly speed: number;
  public position: Vec2;

  public constructor(init: PlayerInit) {
    this.index = init.index;
    this.label = init.label;
    this.color = init.color;
    this.radius = init.radius;
    this.speed = init.speed;
    this.position = init.startPosition;
  }

  public reset(startPosition: Vec2): void {
    this.position = startPosition;
  }

  public update(dt: number, rawInput: Vec2, arenaWidth: number, arenaHeight: number): void {
    const dir = Vec2.normalize(rawInput);
    const nextPos = Vec2.add(this.position, Vec2.scale(dir, this.speed * dt));
    this.position = Vec2.clampToRect(
      nextPos,
      this.radius,
      arenaWidth - this.radius,
      this.radius,
      arenaHeight - this.radius,
    );
  }
}
