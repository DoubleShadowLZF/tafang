import type { GameState, Enemy, TowerConfig } from '../types';
import { dist } from '../vec';

export function hitEnemy(e: Enemy, amount: number): void {
  e.hp -= amount;
  if (e.hp <= 0) { e.hp = 0; e.dead = true; }
}

function nearestAlive(enemies: Enemy[], from: { x: number; y: number }, exclude: Set<string>): Enemy | null {
  let best: Enemy | null = null;
  let bestD = Infinity;
  for (const e of enemies) {
    if (e.dead || e.leaked || exclude.has(e.id)) continue;
    const d = dist(from, e.pos);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

export function applyTowerHit(state: GameState, cfg: TowerConfig, targetId: string): void {
  const target = state.enemies.find(e => e.id === targetId);
  if (!target || target.dead || target.leaked) return;

  hitEnemy(target, cfg.damage);

  if (cfg.splash) {
    for (const e of state.enemies) {
      if (e.id !== targetId && !e.dead && !e.leaked && dist(target.pos, e.pos) <= cfg.splash) {
        hitEnemy(e, cfg.damage);
      }
    }
  }

  if (cfg.slow) {
    target.slowUntil = state.time + cfg.slow.duration;
    target.speed = target.baseSpeed * cfg.slow.factor;
  }

  if (cfg.chain) {
    const hit = new Set<string>([targetId]);
    let from = target;
    for (let i = 0; i < cfg.chain; i++) {
      const next = nearestAlive(state.enemies, from.pos, hit);
      if (!next) break;
      hitEnemy(next, cfg.damage);
      hit.add(next.id);
      from = next;
    }
  }
}
