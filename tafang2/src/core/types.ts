export interface Vec2 { x: number; y: number }

export type Phase = 'build' | 'combat' | 'won' | 'lost' | 'paused';
export type TargetStrategy = 'nearest' | 'furthest' | 'lowest-hp';

export interface GameState {
  levelId: string;
  gold: number;
  lives: number;
  waveIndex: number;          // 当前波次下标(0 起)
  phase: Phase;
  time: number;               // 战斗已进行秒数
  path: Vec2[];
  buildSlots: BuildSlot[];
  towers: Tower[];
  enemies: Enemy[];
  projectiles: Projectile[];
  pendingSpawns: Spawn[];
}

export interface BuildSlot { id: string; pos: Vec2; towerId: string | null }

export interface Tower {
  id: string;
  typeId: string;
  pos: Vec2;
  cooldown: number;           // 距下次可开火的秒数
}

export interface Enemy {
  id: string;
  typeId: string;
  pos: Vec2;
  hp: number;
  maxHp: number;
  speed: number;              // 有效速度(受减速影响)
  baseSpeed: number;
  distance: number;           // 沿路径已走的总像素
  slowUntil: number;          // 减速失效的游戏时间
  dead: boolean;
  leaked: boolean;
  rewarded: boolean;          // 击杀奖励是否已结算
}

export interface Projectile {
  id: string;
  towerTypeId: string;        // 用于查子弹速度/效果
  pos: Vec2;
  targetId: string;
  damage: number;
  speed: number;
}

export interface Spawn { id: string; enemyTypeId: string; at: number }

export interface TowerConfig {
  id: string;
  name: string;
  cost: number;
  damage: number;
  range: number;
  fireRate: number;           // 每秒发数
  projectileSpeed: number;
  targetStrategy: TargetStrategy;
  splash?: number;            // 溅射半径
  slow?: { factor: number; duration: number };
  chain?: number;             // 连锁额外目标数
}

export interface EnemyConfig {
  id: string;
  name: string;
  hp: number;
  speed: number;              // 像素/秒
  reward: number;             // 击杀金币
  flying: boolean;
}

export interface LevelConfig {
  id: string;
  name: string;
  startGold: number;
  lives: number;
  path: Vec2[];
  buildSlots: Vec2[];
  waves: string[];            // 波次 id,按序
}

export interface WaveConfig {
  id: string;
  spawns: { enemyTypeId: string; count: number; interval: number }[];
}
