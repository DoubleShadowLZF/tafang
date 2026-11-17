import type { GameState } from '../types';

export function addGold(state: GameState, amount: number): void {
  state.gold += amount;
}

export function spendGold(state: GameState, amount: number): boolean {
  if (state.gold < amount) return false;
  state.gold -= amount;
  return true;
}
