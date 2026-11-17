import towers from './towers.json';
import enemies from './enemies.json';
import levels from './levels.json';
import waves from './waves.json';
import type { TowerConfig, EnemyConfig, LevelConfig, WaveConfig } from '../types';

const towerMap = new Map(towers.map(t => [t.id, t as TowerConfig]));
const enemyMap = new Map(enemies.map(e => [e.id, e as EnemyConfig]));
const levelMap = new Map(levels.map(l => [l.id, l as LevelConfig]));
const waveMap = new Map(waves.map(w => [w.id, w as WaveConfig]));

export function getTowerConfig(id: string): TowerConfig {
  const c = towerMap.get(id);
  if (!c) throw new Error(`unknown tower: ${id}`);
  return c;
}
export function getEnemyConfig(id: string): EnemyConfig {
  const c = enemyMap.get(id);
  if (!c) throw new Error(`unknown enemy: ${id}`);
  return c;
}
export function getLevelConfig(id: string): LevelConfig {
  const c = levelMap.get(id);
  if (!c) throw new Error(`unknown level: ${id}`);
  return c;
}
export function getWaveConfig(id: string): WaveConfig {
  const c = waveMap.get(id);
  if (!c) throw new Error(`unknown wave: ${id}`);
  return c;
}
export function getAllLevels(): LevelConfig[] { return levels as LevelConfig[]; }
export function getAllTowers(): TowerConfig[] { return towers as TowerConfig[]; }

/** 交叉校验:关卡引用的 wave 存在、wave 引用的 enemy 存在。 */
export function validateConfigs(): void {
  for (const lv of levels as LevelConfig[]) {
    for (const wid of lv.waves) {
      if (!waveMap.has(wid)) throw new Error(`level ${lv.id} refs missing wave ${wid}`);
      for (const s of waveMap.get(wid)!.spawns) {
        if (!enemyMap.has(s.enemyTypeId)) throw new Error(`wave ${wid} refs missing enemy ${s.enemyTypeId}`);
      }
    }
  }
}
