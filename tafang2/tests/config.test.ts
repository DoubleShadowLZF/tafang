import { describe, it, expect } from 'vitest';
import { getTowerConfig, getEnemyConfig, getLevelConfig, getWaveConfig, getAllLevels, validateConfigs } from '../src/core/config/config';

describe('config', () => {
  it('loads all towers/enemies/levels/waves', () => {
    expect(getTowerConfig('arrow').cost).toBe(50);
    expect(getEnemyConfig('boss').hp).toBe(600);
    expect(getLevelConfig('lv1').path.length).toBeGreaterThan(1);
    expect(getWaveConfig('lv4w9').spawns[0].enemyTypeId).toBe('boss');
    expect(getAllLevels().length).toBe(4);
  });

  it('throws on unknown id', () => {
    expect(() => getTowerConfig('nope')).toThrow();
  });

  it('validateConfigs passes for the shipped data', () => {
    expect(() => validateConfigs()).not.toThrow();
  });
});
