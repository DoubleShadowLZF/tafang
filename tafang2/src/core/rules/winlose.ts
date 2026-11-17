import type { GameState } from '../types';

export function checkWinLose(state: GameState, totalWaves: number): void {
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (state.lives <= 0) { state.phase = 'lost'; return; }
  if (state.waveIndex >= totalWaves && state.enemies.length === 0 && state.pendingSpawns.length === 0) {
    state.phase = 'won';
  }
}
