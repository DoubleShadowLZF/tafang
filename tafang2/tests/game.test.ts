import { describe, it, expect } from 'vitest';
import { createGame, tick, tryBuildTower, startCombat, isWaveDone } from '../src/core/game';

describe('game', () => {
  it('createGame loads level into build phase', () => {
    const g = createGame('lv1');
    expect(g.phase).toBe('build');
    expect(g.gold).toBe(100);
    expect(g.lives).toBe(20);
    expect(g.buildSlots.length).toBeGreaterThan(0);
  });

  it('tryBuildTower spends gold and fills an empty slot', () => {
    const g = createGame('lv1');
    const slot = g.buildSlots[0];
    expect(tryBuildTower(g, slot.id, 'arrow')).toBe(true);
    expect(slot.towerId).not.toBeNull();
    expect(g.gold).toBe(50); // 100 - 50
  });

  it('startCombat loads first wave', () => {
    const g = createGame('lv1');
    startCombat(g);
    expect(g.phase).toBe('combat');
    expect(g.pendingSpawns.length).toBeGreaterThan(0);
  });

  it('tick spawns and advances enemies over time', () => {
    const g = createGame('lv1');
    startCombat(g);
    tick(g, 2);
    expect(g.enemies.length).toBeGreaterThan(0);
  });

  it('isWaveDone is false mid-wave and true when cleared', () => {
    const g = createGame('lv1');
    startCombat(g);
    expect(isWaveDone(g)).toBe(false);
    g.pendingSpawns = [];
    g.enemies = [];
    expect(isWaveDone(g)).toBe(true);
  });

  it('wins after the last wave is cleared', () => {
    const g = createGame('lv1');
    startCombat(g);
    g.waveIndex = 5; // lv1 共 6 波,下标 0..5
    g.pendingSpawns = [];
    g.enemies = [];
    tick(g, 0.1);
    expect(g.phase).toBe('won');
  });
});
