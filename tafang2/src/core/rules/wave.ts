import type { GameState, WaveConfig } from '../types';
import { getEnemyConfig } from '../config/config';

let seq = 0;
function nextId(prefix: string): string { return `${prefix}_${++seq}`; }

export function loadWave(state: GameState, wave: WaveConfig): void {
  state.pendingSpawns = [];
  for (const s of wave.spawns) {
    for (let i = 0; i < s.count; i++) {
      state.pendingSpawns.push({ id: nextId('spawn'), enemyTypeId: s.enemyTypeId, at: state.time + i * s.interval });
    }
  }
}

export function updateSpawning(state: GameState, dt: number): void {
  const due = state.pendingSpawns.filter(s => s.at <= state.time);
  state.pendingSpawns = state.pendingSpawns.filter(s => s.at > state.time);
  for (const s of due) {
    const cfg = getEnemyConfig(s.enemyTypeId);
    state.enemies.push({
      id: nextId('enemy'), typeId: s.enemyTypeId,
      pos: { ...state.path[0] }, hp: cfg.hp, maxHp: cfg.hp,
      speed: cfg.speed, baseSpeed: cfg.speed, distance: 0, slowUntil: 0,
      dead: false, leaked: false, rewarded: false,
    });
  }
}
