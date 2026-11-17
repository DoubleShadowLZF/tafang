import { describe, it, expect } from 'vitest';
import { selectTarget } from '../src/core/rules/targeting';
import type { Enemy } from '../src/core/types';

function e(id: string, hp: number, x: number, y: number): Enemy {
  return { id, typeId: 'grunt', pos: { x, y }, hp, maxHp: hp, speed: 60, baseSpeed: 60,
    distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

describe('targeting', () => {
  const enemies = [e('a', 50, 100, 0), e('b', 10, 10, 0), e('c', 30, 200, 0)];

  it('nearest picks closest in range', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'nearest', enemies)?.id).toBe('b');
  });
  it('furthest picks farthest in range', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'furthest', enemies)?.id).toBe('a');
  });
  it('lowest-hp picks the wounded target', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'lowest-hp', enemies)?.id).toBe('b');
  });
  it('ignores out-of-range and dead/leaked', () => {
    const dead = { ...enemies[0], dead: true };
    expect(selectTarget({ x: 0, y: 0 }, 50, 'nearest', [...enemies, dead])?.id).toBe('b');
    expect(selectTarget({ x: 0, y: 0 }, 5, 'nearest', enemies)).toBe(null);
  });
});
