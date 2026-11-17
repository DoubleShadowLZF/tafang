import { describe, it, expect } from 'vitest';
import { loadWave, updateSpawning } from '../src/core/rules/wave';
import type { GameState, WaveConfig } from '../src/core/types';

function state(): GameState {
  return { levelId: 'lv1', gold: 100, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [{ x: 0, y: 0 }, { x: 100, y: 0 }], buildSlots: [], towers: [], enemies: [], projectiles: [], pendingSpawns: [] };
}

const wave: WaveConfig = { id: 'w1', spawns: [{ enemyTypeId: 'grunt', count: 2, interval: 1 }] };

describe('wave', () => {
  it('loadWave fills pendingSpawns at intervals', () => {
    const s = state();
    loadWave(s, wave);
    expect(s.pendingSpawns.length).toBe(2);
    expect(s.pendingSpawns[0].at).toBe(0);
    expect(s.pendingSpawns[1].at).toBe(1);
  });

  it('loadWave offsets spawn times by current state.time (cross-wave)', () => {
    const s = state();
    s.time = 10;
    loadWave(s, wave);
    expect(s.pendingSpawns[0].at).toBe(10);
    expect(s.pendingSpawns[1].at).toBe(11);
  });

  it('updateSpawning spawns due enemies at path start', () => {
    const s = state();
    loadWave(s, wave);
    s.time = 1; // 1s into the wave: both spawns (at 0 and 1) are due
    updateSpawning(s, 1.5);
    expect(s.enemies.length).toBe(2);
    expect(s.enemies[0].pos).toEqual(s.path[0]);
    expect(s.enemies[0].maxHp).toBe(40); // from enemies.json grunt
    expect(s.pendingSpawns.length).toBe(0);
  });
});
