import { describe, it, expect } from 'vitest';
import { checkWinLose } from '../src/core/rules/winlose';
import type { GameState } from '../src/core/types';

function state(over: Partial<GameState> = {}): GameState {
  return { levelId: 'lv1', gold: 0, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies: [], projectiles: [], pendingSpawns: [], ...over };
}

describe('winlose', () => {
  it('loses when lives reach zero', () => {
    const s = state({ lives: 0 });
    checkWinLose(s, 6);
    expect(s.phase).toBe('lost');
  });
  it('wins after all waves cleared and field empty', () => {
    const s = state({ waveIndex: 6 }); // passed last wave
    checkWinLose(s, 6);
    expect(s.phase).toBe('won');
  });
  it('keeps combat while enemies remain', () => {
    const s = state({ waveIndex: 6, enemies: [{ id: 'e', typeId: 'grunt', pos: { x: 0, y: 0 }, hp: 1, maxHp: 1, speed: 60, baseSpeed: 60, distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false }] });
    checkWinLose(s, 6);
    expect(s.phase).toBe('combat');
  });
});
