import { describe, it, expect } from 'vitest';
import { pathLength, pointAtDistance, advanceEnemy } from '../src/core/rules/pathing';
import type { Enemy } from '../src/core/types';

function enemy(distance = 0, speed = 60): Enemy {
  return { id: 'e1', typeId: 'grunt', pos: { x: 0, y: 0 }, hp: 40, maxHp: 40,
    speed, baseSpeed: speed, distance, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

describe('pathing', () => {
  const path = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }];

  it('pathLength sums segments', () => {
    expect(pathLength(path)).toBe(200);
  });

  it('pointAtDistance interpolates along path', () => {
    expect(pointAtDistance(path, 150)).toEqual({ x: 100, y: 50 });
  });

  it('advanceEnemy moves and leaks at the end', () => {
    const e = enemy(0, 60);
    advanceEnemy(e, path, 1); // 60px
    expect(e.distance).toBe(60);
    expect(e.pos).toEqual({ x: 60, y: 0 });
    advanceEnemy(e, path, 3); // +180 -> 240 > 200 => leaked
    expect(e.leaked).toBe(true);
    expect(e.pos).toEqual({ x: 100, y: 100 });
  });
});
