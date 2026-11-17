import { describe, it, expect } from 'vitest';
import { addGold, spendGold } from '../src/core/rules/economy';
import type { GameState } from '../src/core/types';

function state(gold = 100): GameState {
  return { levelId: 'lv1', gold, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies: [], projectiles: [], pendingSpawns: [] };
}

describe('economy', () => {
  it('addGold increases gold', () => {
    const s = state(100);
    addGold(s, 25);
    expect(s.gold).toBe(125);
  });
  it('spendGold deducts only when affordable', () => {
    const s = state(100);
    expect(spendGold(s, 50)).toBe(true);
    expect(s.gold).toBe(50);
    expect(spendGold(s, 999)).toBe(false);
    expect(s.gold).toBe(50);
  });
});
