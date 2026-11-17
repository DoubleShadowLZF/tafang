# 塔防游戏(微信小游戏)实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在 `D:\project\tafang2` 从零实现一款纯逻辑+薄渲染的单机俯视角路径塔防游戏,部署到微信小游戏(原生 Canvas)。

**Architecture:** 核心逻辑(`src/core`)是零依赖 Canvas/wx 的纯 TypeScript,由 `tick(state, dt)` 推进一个纯数据对象 `GameState`,vitest 全测;渲染层(`src/render`)只读 state 用 Canvas 2D 程序化画像素;`src/platform` 适配微信存储/生命周期/画布;esbuild 把 `src/main.ts` 打包成单文件 `game.js`。

**Tech Stack:** TypeScript(strict)、vitest、esbuild、微信小游戏 API(wx)、Canvas 2D。

**Spec:** `docs/superpowers/specs/2026-11-18-tower-defense-design.md`

## Global Constraints

- TypeScript `strict: true`;`resolveJsonModule: true`。
- 游戏运行时代码**零运行时依赖**;`src/core/` 绝不 import Canvas 或 `wx`(否则 Node 测试跑不起来)。
- 配置 JSON 放 `src/core/config/*.json`,构建期 import(esbuild 原生支持),不运行时 fetch。
- 逻辑分辨率 **854×480 横屏**;`imageSmoothingEnabled = false`;零外部图片(程序化像素)。
- 命令:`npm test`(vitest 跑 `tests/**/*.test.ts`)、`npm run typecheck`(`tsc --noEmit`)、`npm run build`(esbuild 产出 `game.js`)。
- 所有 commit 走 `git`(仓库根是 `D:\project`,注意别把无关文件一起 add)。

---

### Task 1: 脚手架 + 领域类型 + 工具链

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `build.mjs`
- Create: `.gitignore`
- Create: `src/core/types.ts`
- Create: `src/platform/wx.d.ts`
- Create: `src/main.ts`(临时 stub,后续接线)
- Create: `tests/smoke.test.ts`

**Interfaces:**
- Consumes: 无。
- Produces: `src/core/types.ts` 里的全部类型,后续每个任务都引用;`npm test`/`typecheck`/`build` 三条命令可用。

- [ ] **Step 1: 写 package.json / tsconfig / vitest / build 脚本**

`package.json`:
```json
{
  "name": "tafang2",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit",
    "build": "node build.mjs"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "vitest": "^1.6.0",
    "esbuild": "^0.21.0"
  }
}
```

`tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*.ts", "tests/**/*.ts"]
}
```

`vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: { include: ['tests/**/*.test.ts'], environment: 'node' },
});
```

`build.mjs`:
```js
import { build } from 'esbuild';

await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  outfile: 'game.js',
  format: 'iife',
  platform: 'browser',
  target: 'es2020',
});
console.log('built game.js');
```

`.gitignore`:
```
node_modules/
game.js
```

- [ ] **Step 2: 写领域类型 `src/core/types.ts`**

```ts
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
```

- [ ] **Step 3: 写 `src/platform/wx.d.ts`(wx 全局声明,非模块)**

```ts
declare const wx: {
  createCanvas(): { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  getSystemInfoSync(): { screenWidth: number; screenHeight: number; pixelRatio: number };
  setStorageSync(key: string, value: unknown): void;
  getStorageSync(key: string): unknown;
  onShow(cb: () => void): void;
  onHide(cb: () => void): void;
};
```

- [ ] **Step 4: 写临时 `src/main.ts` stub 与 `tests/smoke.test.ts`**

`src/main.ts`:
```ts
console.log('tafang2 boot');
```

`tests/smoke.test.ts`:
```ts
import { describe, it, expect } from 'vitest';

describe('toolchain', () => {
  it('runs', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 5: 安装依赖并验证三条命令**

Run: `npm install`
Run: `npm test` → 期望 PASS
Run: `npm run typecheck` → 期望无错误
Run: `npm run build` → 期望产出 `game.js`(内容含 `tafang2 boot`)

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json tsconfig.json vitest.config.ts build.mjs .gitignore src/core/types.ts src/platform/wx.d.ts src/main.ts tests/smoke.test.ts
git commit -m "chore: 塔防小游戏脚手架 + 领域类型 + 工具链"
```

---

### Task 2: 配置内容 + 加载校验

**Files:**
- Create: `src/core/config/towers.json`
- Create: `src/core/config/enemies.json`
- Create: `src/core/config/levels.json`
- Create: `src/core/config/waves.json`
- Create: `src/core/config/config.ts`
- Test: `tests/config.test.ts`

**Interfaces:**
- Consumes: `TowerConfig`/`EnemyConfig`/`LevelConfig`/`WaveConfig`(Task 1)。
- Produces: `getTowerConfig(id)`、`getEnemyConfig(id)`、`getLevelConfig(id)`、`getWaveConfig(id)`、`getAllLevels()`、`validateConfigs()`。后续 `game.ts` 与渲染层都从这里取配置。

- [ ] **Step 1: 写四份配置 JSON(完整内容)**

`towers.json`:
```json
[
  { "id": "arrow",  "name": "箭塔", "cost": 50,  "damage": 10, "range": 120, "fireRate": 1.5, "projectileSpeed": 300, "targetStrategy": "nearest" },
  { "id": "cannon", "name": "炮塔", "cost": 100, "damage": 25, "range": 100, "fireRate": 0.6, "projectileSpeed": 220, "targetStrategy": "nearest", "splash": 50 },
  { "id": "frost",  "name": "冰塔", "cost": 80,  "damage": 5,  "range": 110, "fireRate": 1.0, "projectileSpeed": 260, "targetStrategy": "nearest", "slow": { "factor": 0.5, "duration": 2 } },
  { "id": "tesla",  "name": "雷塔", "cost": 120, "damage": 18, "range": 90,  "fireRate": 0.8, "projectileSpeed": 400, "targetStrategy": "nearest", "chain": 2 }
]
```

`enemies.json`:
```json
[
  { "id": "grunt",  "name": "小怪",   "hp": 40,  "speed": 60,  "reward": 10,  "flying": false },
  { "id": "runner", "name": "快速怪", "hp": 25,  "speed": 110, "reward": 12,  "flying": false },
  { "id": "tank",   "name": "重甲",   "hp": 120, "speed": 35,  "reward": 25,  "flying": false },
  { "id": "flyer",  "name": "飞行怪", "hp": 50,  "speed": 90,  "reward": 18,  "flying": true },
  { "id": "boss",   "name": "Boss",  "hp": 600, "speed": 25,  "reward": 100, "flying": false }
]
```

`levels.json`:
```json
[
  {
    "id": "lv1", "name": "草原", "startGold": 100, "lives": 20,
    "path": [ { "x": -20, "y": 240 }, { "x": 180, "y": 240 }, { "x": 180, "y": 120 }, { "x": 480, "y": 120 }, { "x": 480, "y": 360 }, { "x": 700, "y": 360 }, { "x": 700, "y": 240 }, { "x": 880, "y": 240 } ],
    "buildSlots": [ { "x": 120, "y": 180 }, { "x": 260, "y": 180 }, { "x": 120, "y": 300 }, { "x": 300, "y": 210 }, { "x": 380, "y": 300 }, { "x": 600, "y": 240 }, { "x": 600, "y": 420 }, { "x": 760, "y": 180 } ],
    "waves": ["lv1w1", "lv1w2", "lv1w3", "lv1w4", "lv1w5", "lv1w6"]
  },
  {
    "id": "lv2", "name": "森林", "startGold": 120, "lives": 20,
    "path": [ { "x": -20, "y": 120 }, { "x": 200, "y": 120 }, { "x": 200, "y": 320 }, { "x": 420, "y": 320 }, { "x": 420, "y": 140 }, { "x": 640, "y": 140 }, { "x": 640, "y": 340 }, { "x": 880, "y": 340 } ],
    "buildSlots": [ { "x": 120, "y": 200 }, { "x": 300, "y": 200 }, { "x": 300, "y": 380 }, { "x": 520, "y": 200 }, { "x": 520, "y": 380 }, { "x": 760, "y": 220 }, { "x": 760, "y": 400 }, { "x": 100, "y": 380 } ],
    "waves": ["lv2w1", "lv2w2", "lv2w3", "lv2w4", "lv2w5", "lv2w6", "lv2w7"]
  },
  {
    "id": "lv3", "name": "沙漠", "startGold": 140, "lives": 20,
    "path": [ { "x": -20, "y": 400 }, { "x": 140, "y": 400 }, { "x": 140, "y": 120 }, { "x": 340, "y": 120 }, { "x": 340, "y": 360 }, { "x": 540, "y": 360 }, { "x": 540, "y": 140 }, { "x": 720, "y": 140 }, { "x": 720, "y": 400 }, { "x": 880, "y": 400 } ],
    "buildSlots": [ { "x": 80, "y": 320 }, { "x": 240, "y": 200 }, { "x": 240, "y": 420 }, { "x": 440, "y": 240 }, { "x": 440, "y": 440 }, { "x": 620, "y": 240 }, { "x": 620, "y": 440 }, { "x": 800, "y": 320 } ],
    "waves": ["lv3w1", "lv3w2", "lv3w3", "lv3w4", "lv3w5", "lv3w6", "lv3w7", "lv3w8"]
  },
  {
    "id": "lv4", "name": "火山", "startGold": 160, "lives": 20,
    "path": [ { "x": -20, "y": 240 }, { "x": 160, "y": 240 }, { "x": 160, "y": 80 }, { "x": 400, "y": 80 }, { "x": 400, "y": 400 }, { "x": 640, "y": 400 }, { "x": 640, "y": 120 }, { "x": 800, "y": 120 }, { "x": 800, "y": 300 }, { "x": 880, "y": 300 } ],
    "buildSlots": [ { "x": 100, "y": 160 }, { "x": 280, "y": 160 }, { "x": 280, "y": 460 }, { "x": 520, "y": 320 }, { "x": 520, "y": 460 }, { "x": 720, "y": 200 }, { "x": 720, "y": 460 }, { "x": 120, "y": 420 } ],
    "waves": ["lv4w1", "lv4w2", "lv4w3", "lv4w4", "lv4w5", "lv4w6", "lv4w7", "lv4w8", "lv4w9"]
  }
]
```

`waves.json`:
```json
[
  { "id": "lv1w1", "spawns": [ { "enemyTypeId": "grunt", "count": 5, "interval": 1.2 } ] },
  { "id": "lv1w2", "spawns": [ { "enemyTypeId": "grunt", "count": 8, "interval": 1.0 } ] },
  { "id": "lv1w3", "spawns": [ { "enemyTypeId": "runner", "count": 6, "interval": 0.8 } ] },
  { "id": "lv1w4", "spawns": [ { "enemyTypeId": "grunt", "count": 6, "interval": 0.9 }, { "enemyTypeId": "tank", "count": 2, "interval": 1.5 } ] },
  { "id": "lv1w5", "spawns": [ { "enemyTypeId": "runner", "count": 8, "interval": 0.6 } ] },
  { "id": "lv1w6", "spawns": [ { "enemyTypeId": "tank", "count": 4, "interval": 1.2 }, { "enemyTypeId": "flyer", "count": 3, "interval": 0.8 } ] },

  { "id": "lv2w1", "spawns": [ { "enemyTypeId": "grunt", "count": 8, "interval": 1.0 } ] },
  { "id": "lv2w2", "spawns": [ { "enemyTypeId": "runner", "count": 8, "interval": 0.7 } ] },
  { "id": "lv2w3", "spawns": [ { "enemyTypeId": "tank", "count": 3, "interval": 1.5 }, { "enemyTypeId": "grunt", "count": 5, "interval": 0.9 } ] },
  { "id": "lv2w4", "spawns": [ { "enemyTypeId": "flyer", "count": 6, "interval": 0.7 } ] },
  { "id": "lv2w5", "spawns": [ { "enemyTypeId": "tank", "count": 5, "interval": 1.0 } ] },
  { "id": "lv2w6", "spawns": [ { "enemyTypeId": "runner", "count": 10, "interval": 0.5 } ] },
  { "id": "lv2w7", "spawns": [ { "enemyTypeId": "tank", "count": 4, "interval": 1.2 }, { "enemyTypeId": "flyer", "count": 5, "interval": 0.7 } ] },

  { "id": "lv3w1", "spawns": [ { "enemyTypeId": "grunt", "count": 10, "interval": 0.9 } ] },
  { "id": "lv3w2", "spawns": [ { "enemyTypeId": "runner", "count": 10, "interval": 0.6 } ] },
  { "id": "lv3w3", "spawns": [ { "enemyTypeId": "tank", "count": 4, "interval": 1.3 } ] },
  { "id": "lv3w4", "spawns": [ { "enemyTypeId": "flyer", "count": 8, "interval": 0.6 } ] },
  { "id": "lv3w5", "spawns": [ { "enemyTypeId": "tank", "count": 6, "interval": 0.9 } ] },
  { "id": "lv3w6", "spawns": [ { "enemyTypeId": "runner", "count": 12, "interval": 0.5 }, { "enemyTypeId": "flyer", "count": 6, "interval": 0.6 } ] },
  { "id": "lv3w7", "spawns": [ { "enemyTypeId": "tank", "count": 8, "interval": 0.8 } ] },
  { "id": "lv3w8", "spawns": [ { "enemyTypeId": "flyer", "count": 10, "interval": 0.5 }, { "enemyTypeId": "tank", "count": 4, "interval": 1.0 } ] },

  { "id": "lv4w1", "spawns": [ { "enemyTypeId": "grunt", "count": 12, "interval": 0.8 } ] },
  { "id": "lv4w2", "spawns": [ { "enemyTypeId": "runner", "count": 12, "interval": 0.5 } ] },
  { "id": "lv4w3", "spawns": [ { "enemyTypeId": "tank", "count": 5, "interval": 1.2 } ] },
  { "id": "lv4w4", "spawns": [ { "enemyTypeId": "flyer", "count": 10, "interval": 0.5 } ] },
  { "id": "lv4w5", "spawns": [ { "enemyTypeId": "tank", "count": 8, "interval": 0.8 } ] },
  { "id": "lv4w6", "spawns": [ { "enemyTypeId": "runner", "count": 15, "interval": 0.4 }, { "enemyTypeId": "flyer", "count": 8, "interval": 0.5 } ] },
  { "id": "lv4w7", "spawns": [ { "enemyTypeId": "tank", "count": 10, "interval": 0.7 } ] },
  { "id": "lv4w8", "spawns": [ { "enemyTypeId": "flyer", "count": 12, "interval": 0.4 } ] },
  { "id": "lv4w9", "spawns": [ { "enemyTypeId": "boss", "count": 1, "interval": 3 }, { "enemyTypeId": "tank", "count": 6, "interval": 0.8 } ] }
]
```

- [ ] **Step 2: 写 `src/core/config/config.ts`(加载 + 校验 + 类型化访问)**

```ts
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
```

- [ ] **Step 3: 写 `tests/config.test.ts`**

```ts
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
```

- [ ] **Step 4: 跑测试通过**

Run: `npm test` → 期望 PASS;`npm run typecheck` → 无错误。

- [ ] **Step 5: Commit**

```bash
git add src/core/config/ tests/config.test.ts
git commit -m "feat: 塔/怪/关卡/波次配置 + 加载校验"
```

---

### Task 3: 几何与寻路

**Files:**
- Create: `src/core/vec.ts`
- Create: `src/core/rules/pathing.ts`
- Test: `tests/pathing.test.ts`

**Interfaces:**
- Consumes: `Vec2`、`Enemy`(Task 1)。
- Produces: `dist(a, b)`(vec.ts);`pathLength(path)`、`pointAtDistance(path, d)`、`advanceEnemy(enemy, path, dt)`(pathing.ts)。`targeting`/`damage` 复用 `dist`。

- [ ] **Step 1: 写失败测试 `tests/pathing.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { pathLength, pointAtDistance, advanceEnemy } from '../src/core/rules/pathing';
import type { Enemy } from '../src/core/types';

function enemy(distance = 0, speed = 60): Enemy {
  return { id: 'e1', typeId: 'grunt', pos: { x: 0, y: 0 }, hp: 40, maxHp: 40,
    speed, baseSpeed: speed, distance, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

describe('pathing', () => {
  const path = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 100 }];

  it('pathLength sums segments', () => {
    expect(pathLength(path)).toBe(200);
  });

  it('pointAtDistance interpolates along path', () => {
    expect(pointAtDistance(path, 150)).toEqual({ x: 100, y: 50 });
  });

  it('advanceEnemy moves and leaks at the end', () => {
    const e = enemy(0, 60);
    advanceEnemy(e, path, 1); // 60px
    expect(e.distance).toBe(60);
    expect(e.pos).toEqual({ x: 60, y: 0 });
    advanceEnemy(e, path, 3); // +180 -> 240 > 200 => leaked
    expect(e.leaked).toBe(true);
    expect(e.pos).toEqual({ x: 100, y: 100 });
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/pathing.test.ts` → 期望 FAIL(模块不存在)。

- [ ] **Step 3: 写 `src/core/vec.ts` 与 `src/core/rules/pathing.ts`**

`src/core/vec.ts`:
```ts
import type { Vec2 } from './types';
export function dist(a: Vec2, b: Vec2): number { return Math.hypot(a.x - b.x, a.y - b.y); }
```

`src/core/rules/pathing.ts`:
```ts
import type { Vec2, Enemy } from '../types';
import { dist } from '../vec';

export function pathLength(path: Vec2[]): number {
  let total = 0;
  for (let i = 0; i < path.length - 1; i++) total += dist(path[i], path[i + 1]);
  return total;
}

export function pointAtDistance(path: Vec2[], d: number): Vec2 {
  for (let i = 0; i < path.length - 1; i++) {
    const seg = dist(path[i], path[i + 1]);
    if (d <= seg) {
      const t = seg === 0 ? 0 : d / seg;
      return { x: path[i].x + (path[i + 1].x - path[i].x) * t, y: path[i].y + (path[i + 1].y - path[i].y) * t };
    }
    d -= seg;
  }
  return { ...path[path.length - 1] };
}

export function advanceEnemy(e: Enemy, path: Vec2[], dt: number): void {
  if (e.dead || e.leaked) return;
  e.distance += e.speed * dt;
  const total = pathLength(path);
  if (e.distance >= total) {
    e.distance = total;
    e.leaked = true;
    e.pos = { ...path[path.length - 1] };
  } else {
    e.pos = pointAtDistance(path, e.distance);
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/pathing.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/vec.ts src/core/rules/pathing.ts tests/pathing.test.ts
git commit -m "feat: 几何工具 + 敌人沿路径前进"
```

---

### Task 4: 索敌

**Files:**
- Create: `src/core/rules/targeting.ts`
- Test: `tests/targeting.test.ts`

**Interfaces:**
- Consumes: `Vec2`、`Enemy`、`TargetStrategy`(Task 1)、`dist`(Task 3)。
- Produces: `selectTarget(pos, range, strategy, enemies): Enemy | null`。`game.ts` 用它给每座塔选目标。

- [ ] **Step 1: 写失败测试 `tests/targeting.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { selectTarget } from '../src/core/rules/targeting';
import type { Enemy } from '../src/core/types';

function e(id: string, hp: number, x: number, y: number): Enemy {
  return { id, typeId: 'grunt', pos: { x, y }, hp, maxHp: hp, speed: 60, baseSpeed: 60,
    distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

describe('targeting', () => {
  const enemies = [e('a', 50, 100, 0), e('b', 10, 0, 0), e('c', 30, 200, 0)];

  it('nearest picks closest in range', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'nearest', enemies)?.id).toBe('b');
  });
  it('furthest picks farthest in range', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'furthest', enemies)?.id).toBe('a');
  });
  it('lowest-hp picks the wounded target', () => {
    expect(selectTarget({ x: 0, y: 0 }, 150, 'lowest-hp', enemies)?.id).toBe('b');
  });
  it('ignores out-of-range and dead/leaked', () => {
    const dead = { ...enemies[0], dead: true };
    expect(selectTarget({ x: 0, y: 0 }, 50, 'nearest', [...enemies, dead])?.id).toBe('b');
    expect(selectTarget({ x: 0, y: 0 }, 5, 'nearest', enemies)).toBe(null);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/targeting.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/rules/targeting.ts`**

```ts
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
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/targeting.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/rules/targeting.ts tests/targeting.test.ts
git commit -m "feat: 塔索敌(最近/最远/最低血)"
```

---

### Task 5: 伤害与效果

**Files:**
- Create: `src/core/rules/damage.ts`
- Test: `tests/damage.test.ts`

**Interfaces:**
- Consumes: `GameState`、`Enemy`、`TowerConfig`(Task 1)、`dist`(Task 3)。
- Produces: `hitEnemy(enemy, amount)`、`applyTowerHit(state, cfg, targetId)`。`game.ts` 的子弹命中时调用。

- [ ] **Step 1: 写失败测试 `tests/damage.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { hitEnemy, applyTowerHit } from '../src/core/rules/damage';
import type { GameState, Enemy, TowerConfig } from '../src/core/types';

function enemy(id: string, hp: number, x: number, y: number, baseSpeed = 60): Enemy {
  return { id, typeId: 'grunt', pos: { x, y }, hp, maxHp: hp, speed: baseSpeed, baseSpeed,
    distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false };
}

function state(enemies: Enemy[]): GameState {
  return { levelId: 'lv1', gold: 0, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies, projectiles: [], pendingSpawns: [] };
}

describe('damage', () => {
  it('hitEnemy reduces hp and marks dead', () => {
    const e = enemy('e1', 10, 0, 0);
    hitEnemy(e, 10);
    expect(e.hp).toBe(0);
    expect(e.dead).toBe(true);
  });

  it('applyTowerHit splashes nearby enemies', () => {
    const cfg: TowerConfig = { id: 'cannon', name: '炮塔', cost: 100, damage: 25, range: 100, fireRate: 0.6, projectileSpeed: 220, targetStrategy: 'nearest', splash: 50 };
    const target = enemy('t', 100, 0, 0);
    const near = enemy('n', 100, 30, 0);
    const far = enemy('f', 100, 200, 0);
    const s = state([target, near, far]);
    applyTowerHit(s, cfg, 't');
    expect(target.hp).toBe(75);
    expect(near.hp).toBe(75);
    expect(far.hp).toBe(100); // out of splash
  });

  it('applyTowerHit slows the target', () => {
    const cfg: TowerConfig = { id: 'frost', name: '冰塔', cost: 80, damage: 5, range: 110, fireRate: 1, projectileSpeed: 260, targetStrategy: 'nearest', slow: { factor: 0.5, duration: 2 } };
    const target = enemy('t', 100, 0, 0);
    const s = state([target]);
    s.time = 10;
    applyTowerHit(s, cfg, 't');
    expect(target.speed).toBe(30);        // 60 * 0.5
    expect(target.slowUntil).toBe(12);    // 10 + 2
  });

  it('applyTowerHit chains to extra targets', () => {
    const cfg: TowerConfig = { id: 'tesla', name: '雷塔', cost: 120, damage: 18, range: 90, fireRate: 0.8, projectileSpeed: 400, targetStrategy: 'nearest', chain: 2 };
    const target = enemy('t', 100, 0, 0);
    const a = enemy('a', 100, 10, 0);
    const b = enemy('b', 100, 20, 0);
    const c = enemy('c', 100, 1000, 0);
    const s = state([target, a, b, c]);
    applyTowerHit(s, cfg, 't');
    expect(target.hp).toBe(82);
    expect(a.hp).toBe(82);
    expect(b.hp).toBe(82);
    expect(c.hp).toBe(100); // only chain 2, c untouched
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/damage.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/rules/damage.ts`**

```ts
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
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/damage.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/rules/damage.ts tests/damage.test.ts
git commit -m "feat: 伤害/溅射/减速/连锁结算"
```

---

### Task 6: 经济

**Files:**
- Create: `src/core/rules/economy.ts`
- Test: `tests/economy.test.ts`

**Interfaces:**
- Consumes: `GameState`(Task 1)。
- Produces: `addGold(state, amount)`、`spendGold(state, amount): boolean`。`game.ts` 用。

- [ ] **Step 1: 写失败测试 `tests/economy.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { addGold, spendGold } from '../src/core/rules/economy';
import type { GameState } from '../src/core/types';

function state(gold = 100): GameState {
  return { levelId: 'lv1', gold, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies: [], projectiles: [], pendingSpawns: [] };
}

describe('economy', () => {
  it('addGold increases gold', () => {
    const s = state(100);
    addGold(s, 25);
    expect(s.gold).toBe(125);
  });
  it('spendGold deducts only when affordable', () => {
    const s = state(100);
    expect(spendGold(s, 50)).toBe(true);
    expect(s.gold).toBe(50);
    expect(spendGold(s, 999)).toBe(false);
    expect(s.gold).toBe(50);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/economy.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/rules/economy.ts`**

```ts
import type { GameState } from '../types';

export function addGold(state: GameState, amount: number): void {
  state.gold += amount;
}

export function spendGold(state: GameState, amount: number): boolean {
  if (state.gold < amount) return false;
  state.gold -= amount;
  return true;
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/economy.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/rules/economy.ts tests/economy.test.ts
git commit -m "feat: 金币收支"
```

---

### Task 7: 波次生成

**Files:**
- Create: `src/core/rules/wave.ts`
- Test: `tests/wave.test.ts`

**Interfaces:**
- Consumes: `GameState`、`WaveConfig`、`EnemyConfig`、`Spawn`(Task 1);`getEnemyConfig`(Task 2)。
- Produces: `loadWave(state, wave)`、`updateSpawning(state, dt)`。`game.ts` 用。

- [ ] **Step 1: 写失败测试 `tests/wave.test.ts`**

```ts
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

  it('updateSpawning spawns due enemies at path start', () => {
    const s = state();
    loadWave(s, wave);
    s.time = 0;
    updateSpawning(s, 1.5);
    expect(s.enemies.length).toBe(2);
    expect(s.enemies[0].pos).toEqual(s.path[0]);
    expect(s.enemies[0].maxHp).toBe(40); // from enemies.json grunt
    expect(s.pendingSpawns.length).toBe(0);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/wave.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/rules/wave.ts`**

```ts
import type { GameState, WaveConfig } from '../types';
import { getEnemyConfig } from '../config/config';

let seq = 0;
function nextId(prefix: string): string { return `${prefix}_${++seq}`; }

export function loadWave(state: GameState, wave: WaveConfig): void {
  state.pendingSpawns = [];
  for (const s of wave.spawns) {
    for (let i = 0; i < s.count; i++) {
      state.pendingSpawns.push({ id: nextId('spawn'), enemyTypeId: s.enemyTypeId, at: s.at + i * s.interval });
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
```

> 注意:`updateSpawning` 的 `dt` 参数当前未用(靠 `state.time` 判断),保留签名以便后续可能按帧结算。若 typecheck 报 unused 参数,给 `dt` 加下划线前缀 `_dt` 或删除参数并同步测试。

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/wave.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/rules/wave.ts tests/wave.test.ts
git commit -m "feat: 波次加载与生成"
```

---

### Task 8: 胜负判定

**Files:**
- Create: `src/core/rules/winlose.ts`
- Test: `tests/winlose.test.ts`

**Interfaces:**
- Consumes: `GameState`(Task 1)。
- Produces: `checkWinLose(state, totalWaves): void`。`game.ts` 每帧调用;把 `phase` 置 `won`/`lost`。

- [ ] **Step 1: 写失败测试 `tests/winlose.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { checkWinLose } from '../src/core/rules/winlose';
import type { GameState } from '../src/core/types';

function state(over: Partial<GameState> = {}): GameState {
  return { levelId: 'lv1', gold: 0, lives: 20, waveIndex: 0, phase: 'combat', time: 0,
    path: [], buildSlots: [], towers: [], enemies: [], projectiles: [], pendingSpawns: [], ...over };
}

describe('winlose', () => {
  it('loses when lives reach zero', () => {
    const s = state({ lives: 0 });
    checkWinLose(s, 6);
    expect(s.phase).toBe('lost');
  });
  it('wins after all waves cleared and field empty', () => {
    const s = state({ waveIndex: 6 }); // passed last wave
    checkWinLose(s, 6);
    expect(s.phase).toBe('won');
  });
  it('keeps combat while enemies remain', () => {
    const s = state({ waveIndex: 6, enemies: [{ id: 'e', typeId: 'grunt', pos: { x: 0, y: 0 }, hp: 1, maxHp: 1, speed: 60, baseSpeed: 60, distance: 0, slowUntil: 0, dead: false, leaked: false, rewarded: false }] });
    checkWinLose(s, 6);
    expect(s.phase).toBe('combat');
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/winlose.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/rules/winlose.ts`**

```ts
import type { GameState } from '../types';

export function checkWinLose(state: GameState, totalWaves: number): void {
  if (state.phase === 'won' || state.phase === 'lost') return;
  if (state.lives <= 0) { state.phase = 'lost'; return; }
  if (state.waveIndex >= totalWaves && state.enemies.length === 0 && state.pendingSpawns.length === 0) {
    state.phase = 'won';
  }
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test -- tests/winlose.test.ts` → 期望 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/core/rules/winlose.ts tests/winlose.test.ts
git commit -m "feat: 胜负判定"
```

---

### Task 9: 战斗编排(GameState + tick)

**Files:**
- Create: `src/core/game.ts`
- Test: `tests/game.test.ts`

**Interfaces:**
- Consumes: 所有 `rules/*`、`config`(Task 2)、`types`(Task 1)。
- Produces: `createGame(levelId): GameState`、`tick(state, dt)`、`tryBuildTower(state, slotId, towerTypeId): boolean`、`startCombat(state)`、`isWaveDone(state): boolean`。渲染层/平台只依赖这些。

- [ ] **Step 1: 写失败测试 `tests/game.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { createGame, tick, tryBuildTower, startCombat, isWaveDone } from '../src/core/game';

describe('game', () => {
  it('createGame loads level into build phase', () => {
    const g = createGame('lv1');
    expect(g.phase).toBe('build');
    expect(g.gold).toBe(100);
    expect(g.lives).toBe(20);
    expect(g.buildSlots.length).toBeGreaterThan(0);
  });

  it('tryBuildTower spends gold and fills an empty slot', () => {
    const g = createGame('lv1');
    const slot = g.buildSlots[0];
    expect(tryBuildTower(g, slot.id, 'arrow')).toBe(true);
    expect(slot.towerId).not.toBeNull();
    expect(g.gold).toBe(50); // 100 - 50
  });

  it('startCombat loads first wave', () => {
    const g = createGame('lv1');
    startCombat(g);
    expect(g.phase).toBe('combat');
    expect(g.pendingSpawns.length).toBeGreaterThan(0);
  });

  it('tick spawns and advances enemies over time', () => {
    const g = createGame('lv1');
    startCombat(g);
    tick(g, 2);
    expect(g.enemies.length).toBeGreaterThan(0);
  });

  it('isWaveDone is false mid-wave and true when cleared', () => {
    const g = createGame('lv1');
    startCombat(g);
    expect(isWaveDone(g)).toBe(false);
    g.pendingSpawns = [];
    g.enemies = [];
    expect(isWaveDone(g)).toBe(true);
  });
});
```

- [ ] **Step 2: 跑测试确认失败**

Run: `npm test -- tests/game.test.ts` → 期望 FAIL。

- [ ] **Step 3: 写 `src/core/game.ts`**

```ts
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
  if (isWaveDone(state) && state.waveIndex < lv.waves.length - 1) {
    state.waveIndex += 1;
    loadWave(state, getWaveConfig(lv.waves[state.waveIndex]));
  }

  checkWinLose(state, lv.waves.length);
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `npm test` → 期望全部 PASS(含此前的 pathing/targeting/damage/economy/wave/winlose)。`npm run typecheck` → 无错误。

- [ ] **Step 5: Commit**

```bash
git add src/core/game.ts tests/game.test.ts
git commit -m "feat: 战斗编排 GameState + tick"
```

---

### Task 10: 像素精灵 + 渲染器

> 渲染层不做 vitest(依赖 Canvas),验收 = `npm run typecheck` + 微信开发者工具预览。

**Files:**
- Create: `src/render/pixelart.ts`
- Create: `src/render/renderer.ts`

**Interfaces:**
- Consumes: `GameState`、`TowerConfig` 等类型(Task 1)、`getTowerConfig/getEnemyConfig`(Task 2)。
- Produces: `makeSprite(pixels, palette): HTMLCanvasElement`(pixelart.ts);`Renderer` 类(Task 11 的 screen 与 `main.ts` 使用)。

- [ ] **Step 1: 写 `src/render/pixelart.ts`**

```ts
export type Palette = Record<string, string>;

const cache = new Map<string, HTMLCanvasElement>();

/** 环境感知画布:微信用 wx.createCanvas(),浏览器用 document。返回类型标 HTMLCanvasElement 以便 drawImage 类型通过。 */
function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = (typeof wx !== 'undefined' ? wx.createCanvas() : document.createElement('canvas')) as HTMLCanvasElement;
  c.width = w; c.height = h;
  return c;
}

export function makeSprite(pixels: string[], palette: Palette, scale = 4): HTMLCanvasElement {
  const key = pixels.join('|') + '|' + JSON.stringify(palette) + '|' + scale;
  const hit = cache.get(key);
  if (hit) return hit;
  const h = pixels.length, w = pixels[0].length;
  const c = createCanvas(w * scale, h * scale);
  const ctx = c.getContext('2d')!;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const color = palette[pixels[y][x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  cache.set(key, c);
  return c;
}
```

> `createCanvas` 已做环境分支:微信下走 `wx.createCanvas()`(离屏精灵用小尺寸 canvas),浏览器下走 `document.createElement`。`as HTMLCanvasElement` 是为让 `drawImage` 类型通过;微信 canvas 与 DOM canvas 形状兼容。若微信里精灵渲染异常,优先检查离屏 canvas 尺寸与 `imageSmoothingEnabled`。

- [ ] **Step 2: 写 `src/render/renderer.ts`(画战斗场景)**

```ts
import type { GameState } from '../core/types';
import { getTowerConfig, getEnemyConfig } from '../core/config/config';
import { makeSprite, type Palette } from './pixelart';

const PAL: Palette = {
  g: '#3a5f3a', r: '#8a6f4d', p: '#c9a05a', w: '#ffffff',
  e: '#c0392b', y: '#f1c40f', b: '#2c3e50', c: '#7fb3d5',
  k: '#111111', s: '#bdc3c7',
};

export class Renderer {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

  clear(): void {
    this.ctx.fillStyle = '#1a2b1a';
    this.ctx.fillRect(0, 0, 854, 480);
  }

  drawPath(state: GameState): void {
    this.ctx.strokeStyle = '#c9a05a';
    this.ctx.lineWidth = 26;
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';
    this.ctx.beginPath();
    state.path.forEach((p, i) => (i === 0 ? this.ctx.moveTo(p.x, p.y) : this.ctx.lineTo(p.x, p.y)));
    this.ctx.stroke();
  }

  drawBuildSlots(state: GameState): void {
    for (const s of state.buildSlots) {
      this.ctx.fillStyle = s.towerId ? '#2c3e50' : 'rgba(255,255,255,0.25)';
      this.ctx.fillRect(s.pos.x - 14, s.pos.y - 14, 28, 28);
    }
  }

  drawTower(state: GameState): void {
    for (const t of state.towers) {
      const cfg = getTowerConfig(t.typeId);
      const spr = makeSprite(towerPixels(cfg.id), PAL);
      this.ctx.drawImage(spr, t.pos.x - 12, t.pos.y - 12, 24, 24);
    }
  }

  drawEnemies(state: GameState): void {
    for (const e of state.enemies) {
      const spr = makeSprite(enemyPixels(e.typeId), PAL);
      this.ctx.drawImage(spr, e.pos.x - 8, e.pos.y - 8, 16, 16);
      // 血条
      this.ctx.fillStyle = '#c0392b';
      this.ctx.fillRect(e.pos.x - 10, e.pos.y - 14, 20, 3);
      this.ctx.fillStyle = '#2ecc71';
      this.ctx.fillRect(e.pos.x - 10, e.pos.y - 14, 20 * (e.hp / e.maxHp), 3);
    }
  }

  drawProjectiles(state: GameState): void {
    this.ctx.fillStyle = '#f1c40f';
    for (const p of state.projectiles) this.ctx.fillRect(p.pos.x - 2, p.pos.y - 2, 4, 4);
  }
}

function towerPixels(id: string): string[] {
  const shapes: Record<string, string[]> = {
    arrow:  ['kkk', 'kpk', 'kkk'],
    cannon: ['kkkk', 'kbbk', 'kkkk'],
    frost:  ['ccc', 'cwc', 'ccc'],
    tesla:  ['yky', 'kyk', 'yky'],
  };
  return shapes[id] ?? shapes.arrow;
}
function enemyPixels(id: string): string[] {
  const shapes: Record<string, string[]> = {
    grunt:  ['ee', 'ee'],
    runner: ['e', 'e'],
    tank:   ['bbb', 'bbb'],
    flyer:  ['k', 'k'],
    boss:   ['rrr', 'rrr', 'rrr'],
  };
  return shapes[id] ?? shapes.grunt;
}
```

- [ ] **Step 3: typecheck**

Run: `npm run typecheck` → 期望无错误。(此任务不新增 vitest。)

- [ ] **Step 4: Commit**

```bash
git add src/render/pixelart.ts src/render/renderer.ts
git commit -m "feat: 程序化像素精灵 + 战斗渲染器"
```

---

### Task 11: 屏幕状态机 + 输入

> 不做 vitest,验收 = typecheck + 微信预览。

**Files:**
- Create: `src/render/screens.ts`(菜单/选关/战斗/结算/暂停的绘制与点击分发)
- Create: `src/app.ts`(顶层屏幕状态机)

**Interfaces:**
- Consumes: `Renderer`(Task 10)、`createGame/tick/tryBuildTower/startCombat`(Task 9)、`getAllLevels/getAllTowers`(Task 2)、存储(Task 12 的接口,若未建则先定义 `loadUnlocked/saveUnlocked`)。
- Produces: `App` 类,`main.ts`(Task 12)实例化并驱动。

- [ ] **Step 1: 写 `src/render/screens.ts`**

```ts
import type { GameState } from '../core/types';
import { getAllLevels, getAllTowers } from '../core/config/config';
import { Renderer } from './renderer';

export type ScreenId = 'menu' | 'select' | 'battle';

export function drawMenu(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#1a2b1a'; ctx.fillRect(0, 0, 854, 480);
  ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 48px sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('塔防：像素远征', 427, 200);
  ctx.fillStyle = '#ffffff'; ctx.font = '24px sans-serif';
  ctx.fillText('点击开始游戏', 427, 300);
}

export function drawSelect(ctx: CanvasRenderingContext2D, unlocked: number): void {
  ctx.fillStyle = '#1a2b1a'; ctx.fillRect(0, 0, 854, 480);
  ctx.textAlign = 'center';
  for (let i = 0; i < getAllLevels().length; i++) {
    const lv = getAllLevels()[i];
    const locked = i >= unlocked;
    const x = 200 + i * 130, y = 220;
    ctx.fillStyle = locked ? '#555555' : '#2ecc71';
    ctx.fillRect(x - 50, y - 30, 100, 60);
    ctx.fillStyle = '#ffffff'; ctx.font = '20px sans-serif';
    ctx.fillText(locked ? '未解锁' : lv.name, x, y + 7);
  }
  ctx.fillStyle = '#ffffff'; ctx.fillText('点击返回主菜单', 427, 400);
}

export function drawBattle(r: Renderer, state: GameState, selectedTower: string | null): void {
  r.clear();
  r.drawPath(state);
  r.drawBuildSlots(state);
  r.drawTower(state);
  r.drawEnemies(state);
  r.drawProjectiles(state);
  drawHud(r, state);
  drawTowerBar(r.ctx, selectedTower);
  if (state.phase === 'won') drawOverlay(r, '胜利！');
  if (state.phase === 'lost') drawOverlay(r, '失败！');
}

function drawHud(r: Renderer, s: GameState): void {
  const ctx = r.ctx;
  ctx.fillStyle = '#ffffff'; ctx.font = '20px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`金币 ${s.gold}  生命 ${s.lives}  波次 ${s.waveIndex + 1}`, 16, 30);
  if (s.phase === 'build') {
    ctx.fillStyle = '#2ecc71';
    ctx.fillRect(700, 16, 138, 44);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.fillText('开始战斗', 769, 45);
  }
}

export function drawTowerBar(ctx: CanvasRenderingContext2D, selected: string | null): void {
  const towers = getAllTowers();
  const w = 160, gap = 12;
  const total = towers.length * w + (towers.length - 1) * gap;
  let x = (854 - total) / 2;
  const y = 424;
  ctx.textAlign = 'center';
  for (const t of towers) {
    ctx.fillStyle = t.id === selected ? '#f1c40f' : '#2c3e50';
    ctx.fillRect(x, y, w, 44);
    ctx.fillStyle = '#ffffff'; ctx.font = '16px sans-serif';
    ctx.fillText(`${t.name} ${t.cost}`, x + w / 2, y + 27);
    x += w + gap;
  }
}

function drawOverlay(r: Renderer, text: string): void {
  const ctx = r.ctx;
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 0, 854, 480);
  ctx.fillStyle = '#f1c40f'; ctx.font = 'bold 64px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text, 427, 240);
}
```

> 塔选择栏固定在底部(y 424–468,4 个按钮)。因此各关 `buildSlots` 应保持在 y < 424 的中央区域;若个别格点与底部栏重叠,在渲染验收阶段微调坐标即可。

- [ ] **Step 2: 写 `src/app.ts`**

```ts
import { createGame, tick, tryBuildTower, startCombat } from './core/game';
import type { GameState } from './core/types';
import { getAllLevels, getAllTowers } from './core/config/config';
import { Renderer } from './render/renderer';
import { drawMenu, drawSelect, drawBattle, type ScreenId } from './render/screens';

export class App {
  screen: ScreenId = 'menu';
  private game: GameState | null = null;
  private unlocked: number; // 已解锁关卡数(含当前)
  private selectedTower: string = 'arrow';
  private r: Renderer;

  constructor(ctx: CanvasRenderingContext2D, unlocked: number) {
    this.r = new Renderer(ctx);
    this.unlocked = unlocked;
  }

  render(): void {
    if (this.screen === 'menu') drawMenu(this.r.ctx);
    else if (this.screen === 'select') drawSelect(this.r.ctx, this.unlocked);
    else if (this.screen === 'battle' && this.game) drawBattle(this.r, this.game, this.selectedTower);
  }

  update(dt: number): void {
    if (this.screen === 'battle' && this.game) tick(this.game, dt);
  }

  onTap(x: number, y: number): { unlocked: number; completed: boolean } | null {
    if (this.screen === 'menu') {
      if (y > 250 && y < 350) this.screen = 'select';
    } else if (this.screen === 'select') {
      if (y > 370 && y < 430) { this.screen = 'menu'; return null; }
      const idx = Math.floor((x - 150) / 130);
      if (idx >= 0 && idx < this.unlocked && idx < getAllLevels().length) {
        this.game = createGame(getAllLevels()[idx].id);
        this.screen = 'battle';
      }
    } else if (this.screen === 'battle' && this.game) {
      const g = this.game;
      if (g.phase === 'won') {
        const frontier = getAllLevels()[this.unlocked - 1];
        if (frontier && g.levelId === frontier.id && this.unlocked < getAllLevels().length) this.unlocked += 1;
        this.screen = 'select';
        return { unlocked: this.unlocked, completed: true };
      }
      if (g.phase === 'lost') { this.screen = 'select'; return null; }
      // 底部塔栏:选要建的塔
      if (y > 424) {
        const towers = getAllTowers();
        const w = 160, gap = 12;
        const start = (854 - (towers.length * w + (towers.length - 1) * gap)) / 2;
        const idx = Math.floor((x - start) / (w + gap));
        if (idx >= 0 && idx < towers.length) this.selectedTower = towers[idx].id;
        return null;
      }
      // build 阶段:点「开始战斗」按钮
      if (g.phase === 'build' && x > 700 && x < 838 && y > 16 && y < 60) { startCombat(g); return null; }
      // 点建塔位:建造当前选中的塔
      for (const s of g.buildSlots) {
        if (Math.hypot(x - s.pos.x, y - s.pos.y) < 20 && !s.towerId) {
          tryBuildTower(g, s.id, this.selectedTower);
          break;
        }
      }
    }
    return null;
  }
}
```

> `onTap` 的返回值用于让 `main.ts` 把最新 `unlocked` 持久化(§Task 12)。解锁判定逻辑较粗,实现时按「通关当前最右关卡 → unlocked+1」简化即可。

- [ ] **Step 3: typecheck**

Run: `npm run typecheck` → 期望无错误。

- [ ] **Step 4: Commit**

```bash
git add src/render/screens.ts src/app.ts
git commit -m "feat: 屏幕状态机与点击交互"
```

---

### Task 12: 平台适配 + 入口接线

**Files:**
- Create: `src/platform/storage.ts`
- Create: `src/platform/lifecycle.ts`
- Create: `src/platform/canvas.ts`
- Modify: `src/main.ts`(替换 stub)

**Interfaces:**
- Consumes: `App`(Task 11)、`wx` 全局声明(Task 1)。
- Produces: `loadUnlocked(): number`、`saveUnlocked(n): void`、`initLifecycle(onHide, onShow)`、`createMainCanvas()`。

- [ ] **Step 1: 写 `src/platform/storage.ts`**

```ts
const KEY = 'tafang2_unlocked';

export function loadUnlocked(): number {
  if (typeof wx !== 'undefined') {
    const v = wx.getStorageSync(KEY);
    return typeof v === 'number' ? v : 1;
  }
  const v = localStorage.getItem(KEY);
  return v ? Number(v) : 1;
}

export function saveUnlocked(n: number): void {
  if (typeof wx !== 'undefined') wx.setStorageSync(KEY, n);
  else localStorage.setItem(KEY, String(n));
}
```

- [ ] **Step 2: 写 `src/platform/lifecycle.ts`**

```ts
export function initLifecycle(onHide: () => void, onShow: () => void): void {
  if (typeof wx !== 'undefined') { wx.onHide(onHide); wx.onShow(onShow); }
}
```

- [ ] **Step 3: 写 `src/platform/canvas.ts`**

```ts
export function createMainCanvas(): { canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D }; ctx: CanvasRenderingContext2D } {
  let canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  if (typeof wx !== 'undefined') {
    canvas = wx.createCanvas();
    const info = wx.getSystemInfoSync();
    canvas.width = info.screenWidth * info.pixelRatio;
    canvas.height = info.screenHeight * info.pixelRatio;
  } else {
    canvas = document.createElement('canvas');
    canvas.width = 854; canvas.height = 480;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}
```

- [ ] **Step 4: 改写 `src/main.ts`**

```ts
import { App } from './app';
import { createMainCanvas } from './platform/canvas';
import { loadUnlocked, saveUnlocked } from './platform/storage';
import { initLifecycle } from './platform/lifecycle';

const { ctx } = createMainCanvas();
const app = new App(ctx, loadUnlocked());

let paused = false;
initLifecycle(() => { paused = true; }, () => { paused = false; });

let last = Date.now();
function frame(): void {
  const now = Date.now();
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!paused) {
    app.update(dt);
    const res = null; // onTap 持久化在事件里处理
    app.render();
  }
  requestAnimationFrame(frame);
}

// 触摸:坐标已是逻辑像素(若 canvas 缩放需换算)
if (typeof wx !== 'undefined') {
  wx.onTouchStart((e: { touches: { clientX: number; clientY: number }[] }) => {
    const t = e.touches[0];
    if (!t) return;
    const r = app.onTap(t.clientX, t.clientY);
    if (r) saveUnlocked(r.unlocked);
  });
} else {
  document.addEventListener('pointerdown', (e) => {
    const r = app.onTap(e.clientX, e.clientY);
    if (r) saveUnlocked(r.unlocked);
  });
}

requestAnimationFrame(frame);
```

> `wx.onTouchStart` 的精确签名实现时以真实 API 为准;触摸坐标与逻辑坐标(854×480)若需缩放换算,在 `createMainCanvas` 返回的元信息里补一个缩放比即可。

- [ ] **Step 5: typecheck + build**

Run: `npm run typecheck` → 无错误;`npm run build` → 产出含 `App` 的 `game.js`。

- [ ] **Step 6: Commit**

```bash
git add src/platform/storage.ts src/platform/lifecycle.ts src/platform/canvas.ts src/main.ts
git commit -m "feat: 微信存储/生命周期/画布适配 + 入口接线"
```

---

### Task 13: 微信壳 + 验收

**Files:**
- Create: `game.json`
- Create: `project.config.json`

**Interfaces:**
- Consumes: `game.js`(Task 12 build 产物)。
- Produces: 可在微信开发者工具打开的完整小游戏工程。

- [ ] **Step 1: 写 `game.json`**

```json
{
  "deviceOrientation": "landscape",
  "showStatusBar": false,
  "networkTimeout": { "request": 10000 }
}
```

- [ ] **Step 2: 写 `project.config.json`**

```json
{
  "appid": "touristappid",
  "compileType": "game",
  "libVersion": "latest",
  "projectname": "tafang2",
  "setting": { "es6": true, "minified": false },
  "condition": {}
}
```

> `appid` 用 `touristappid`(游客)即可本地预览;正式上线替换为真实 AppID。

- [ ] **Step 3: 构建并导入微信开发者工具**

Run: `npm run build`
然后:微信开发者工具「导入项目」→ 选 `D:\project\tafang2` → 编译预览。

- [ ] **Step 4: 按验收标准逐项过**

对照 spec §10:4 关可通关、存档持久化、切后台暂停、`npm test`/`typecheck` 通过。

- [ ] **Step 5: Commit**

```bash
git add game.json project.config.json
git commit -m "chore: 微信小游戏壳(game.json/project.config.json)"
```

---

## 备注:已知简化(相对 spec)

- **路径均为单条折线**(无真正分叉)。spec §8 里 lv3「分叉路」在本计划中体现为更复杂的单条折线;真正的多路径分支留到后续版本。
- **飞行怪**按 spec §11.2 的倾向处理:所有塔都能打,飞行怪只是高速(代码里 `flying` 字段已保留但暂未参与命中规则)。
- **塔无升级**(spec §11.3),靠 4 种塔差异化。
