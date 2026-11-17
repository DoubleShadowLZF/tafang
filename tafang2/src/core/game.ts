import type { GameState, TowerConfig } from './types';
import { getLevelConfig, getWaveConfig, getTowerConfig, getEnemyConfig } from './config/config';
import { loadWave, updateSpawning } from './rules/wave';
import { advanceEnemy } from './rules/pathing';
import { selectTarget } from './rules/targeting';
import { applyTowerHit } from './rules/damage';
import { addGold, spendGold } from './rules/economy';
import { checkWinLose } from './rules/winlose';

let seq = 0;
function nextId(prefix: string): string { return `${prefix}_${++seq}`; }

export function createGame(levelId: string): GameState {
  const lv = getLevelConfig(levelId);
  return {
    levelId, gold: lv.startGold, lives: lv.lives, waveIndex: 0,
    phase: 'build', time: 0, path: lv.path,
    buildSlots: lv.buildSlots.map((pos, i) => ({ id: `slot_${i}`, pos, towerId: null })),
    towers: [], enemies: [], projectiles: [], pendingSpawns: [],
  };
}

export function tryBuildTower(state: GameState, slotId: string, towerTypeId: string): boolean {
  if (state.phase === 'won' || state.phase === 'lost') return false;
  const slot = state.buildSlots.find(s => s.id === slotId);
  if (!slot || slot.towerId) return false;
  const cfg = getTowerConfig(towerTypeId);
  if (!spendGold(state, cfg.cost)) return false;
  slot.towerId = nextId('tower');
  state.towers.push({ id: slot.towerId, typeId: towerTypeId, pos: { ...slot.pos }, cooldown: 0 });
  return true;
}

export function startCombat(state: GameState): void {
  if (state.phase !== 'build') return;
  state.phase = 'combat';
  const lv = getLevelConfig(state.levelId);
  loadWave(state, getWaveConfig(lv.waves[0]));
}

export function isWaveDone(state: GameState): boolean {
  return state.pendingSpawns.length === 0 && state.enemies.length === 0;
}

export function tick(state: GameState, dt: number): void {
  if (state.phase !== 'combat') return;
  state.time += dt;

  updateSpawning(state, dt);

  // 塔:冷却 + 索敌 + 开火
  for (const t of state.towers) {
    t.cooldown -= dt;
    if (t.cooldown > 0) continue;
    const cfg = getTowerConfig(t.typeId);
    const target = selectTarget(t.pos, cfg.range, cfg.targetStrategy, state.enemies);
    if (!target) continue;
    state.projectiles.push({
      id: nextId('proj'), towerTypeId: t.typeId, pos: { ...t.pos },
      targetId: target.id, damage: cfg.damage, speed: cfg.projectileSpeed,
    });
    t.cooldown = 1 / cfg.fireRate;
  }

  // 子弹:追踪目标,命中结算
  const remaining: typeof state.projectiles = [];
  for (const p of state.projectiles) {
    const target = state.enemies.find(e => e.id === p.targetId && !e.dead && !e.leaked);
    if (!target) continue; // 目标已消失,子弹作废
    const step = p.speed * dt;
    const dx = target.pos.x - p.pos.x, dy = target.pos.y - p.pos.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d <= step) {
      applyTowerHit(state, getTowerConfig(p.towerTypeId), target.id);
    } else {
      p.pos.x += (dx / d) * step;
      p.pos.y += (dy / d) * step;
      remaining.push(p);
    }
  }
  state.projectiles = remaining;

  // 敌人前进 + 减速恢复
  for (const e of state.enemies) {
    if (e.slowUntil > 0 && state.time >= e.slowUntil) e.speed = e.baseSpeed;
    advanceEnemy(e, state.path, dt);
  }

  // 结算击杀奖励、漏怪扣命、清理
  for (const e of state.enemies) {
    if (e.dead && !e.rewarded) { addGold(state, getEnemyConfig(e.typeId).reward); e.rewarded = true; }
  }
  const leaked = state.enemies.filter(e => e.leaked);
  state.lives -= leaked.length;
  state.enemies = state.enemies.filter(e => !e.dead && !e.leaked);

  // 波次推进
  const lv = getLevelConfig(state.levelId);
  if (isWaveDone(state)) {
    if (state.waveIndex < lv.waves.length - 1) {
      state.waveIndex += 1;
      loadWave(state, getWaveConfig(lv.waves[state.waveIndex]));
    } else if (state.waveIndex === lv.waves.length - 1) {
      state.waveIndex += 1; // 最后波清完,越过末尾,触发判胜
    }
  }
  checkWinLose(state, lv.waves.length);
}
