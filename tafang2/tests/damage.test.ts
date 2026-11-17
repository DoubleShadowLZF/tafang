import { describe, it, expect } from 'vitest';
import { hitEnemy, applyTowerHit } from '../src/core/rules/damage';
import type { GameState, Enemy, TowerConfig } from '../src/core/types';

function enemy(id: string, hp: number, x: number, y: number, baseSpeed = 60): Enemy {
  return { id, typeId: 'grunt', pos: { x, y }, hp, maxHp: hp, speed: baseSpeed, baseSpeed,
    distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

function state(enemies: Enemy[]): GameState {
  return { levelId: 'lv1', gold: 0, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies, projectiles: [], pendingSpawns: [] };
}

describe('damage', () => {
  it('hitEnemy reduces hp and marks dead', () => {
    const e = enemy('e1', 10, 0, 0);
    hitEnemy(e, 10);
    expect(e.hp).toBe(0);
    expect(e.dead).toBe(true);
  });

  it('applyTowerHit splashes nearby enemies', () => {
    const cfg: TowerConfig = { id: 'cannon', name: '炮塔', cost: 100, damage: 25, range: 100, fireRate: 0.6, projectileSpeed: 220, targetStrategy: 'nearest', splash: 50 };
    const target = enemy('t', 100, 0, 0);
    const near = enemy('n', 100, 30, 0);
    const far = enemy('f', 100, 200, 0);
    const s = state([target, near, far]);
    applyTowerHit(s, cfg, 't');
    expect(target.hp).toBe(75);
    expect(near.hp).toBe(75);
    expect(far.hp).toBe(100); // out of splash
  });

  it('applyTowerHit slows the target', () => {
    const cfg: TowerConfig = { id: 'frost', name: '冰塔', cost: 80, damage: 5, range: 110, fireRate: 1, projectileSpeed: 260, targetStrategy: 'nearest', slow: { factor: 0.5, duration: 2 } };
    const target = enemy('t', 100, 0, 0);
    const s = state([target]);
    s.time = 10;
    applyTowerHit(s, cfg, 't');
    expect(target.speed).toBe(30);        // 60 * 0.5
    expect(target.slowUntil).toBe(12);    // 10 + 2
  });

  it('applyTowerHit chains to extra targets', () => {
    const cfg: TowerConfig = { id: 'tesla', name: '雷塔', cost: 120, damage: 18, range: 90, fireRate: 0.8, projectileSpeed: 400, targetStrategy: 'nearest', chain: 2 };
    const target = enemy('t', 100, 0, 0);
    const a = enemy('a', 100, 10, 0);
    const b = enemy('b', 100, 20, 0);
    const c = enemy('c', 100, 1000, 0);
    const s = state([target, a, b, c]);
    applyTowerHit(s, cfg, 't');
    expect(target.hp).toBe(82);
    expect(a.hp).toBe(82);
    expect(b.hp).toBe(82);
    expect(c.hp).toBe(100); // only chain 2, c untouched
  });
});
