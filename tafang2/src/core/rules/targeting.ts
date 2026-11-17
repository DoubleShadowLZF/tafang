import type { Vec2, Enemy, TargetStrategy } from '../types';
import { dist } from '../vec';

export function selectTarget(pos: Vec2, range: number, strategy: TargetStrategy, enemies: Enemy[]): Enemy | null {
  const candidates = enemies.filter(e => !e.dead && !e.leaked && dist(pos, e.pos) <= range);
  if (candidates.length === 0) return null;
  switch (strategy) {
    case 'furthest':
      return candidates.reduce((a, b) => (dist(pos, a.pos) >= dist(pos, b.pos) ? a : b));
    case 'lowest-hp':
      return candidates.reduce((a, b) =>
        a.hp < b.hp ? a : a.hp > b.hp ? b : (dist(pos, a.pos) <= dist(pos, b.pos) ? a : b));
    case 'nearest':
    default:
      return candidates.reduce((a, b) => (dist(pos, a.pos) <= dist(pos, b.pos) ? a : b));
  }
}
