# 塔防游戏(微信小游戏)设计文档

- 日期:2026-11-18
- 状态:待评审
- 工作目录:`D:\project\tafang2`

## 1. 目标

一款**单机俯视角路径塔防**游戏,像素复古风,部署到**微信小游戏**(原生 Canvas,无引擎)。
第一版做「精简完整版」:4 关 + 4 塔 + 5 怪 + 选关/进度存档,可直接上线微信。

## 2. 需求与决策

| 维度 | 决定 |
|---|---|
| 引擎/平台 | 微信小游戏原生 Canvas(无引擎) |
| 玩法 | 俯视角路径塔防(敌人沿路径,路旁建塔) |
| 主题/美术 | 像素复古,程序化代码绘制(零外部图片) |
| 核心机制 | 经典纯塔防(无 gimmick,靠手感与像素魅力) |
| 规模 | 精简完整版:4 关 / 4 塔 / 5 怪 / 选关 + 存档 |
| 微信特性 | 纯单机最简(本地存档 + onShow/onHide 暂停;不做分享/广告/排行榜) |
| 架构 | 纯逻辑核心 + 薄渲染层,配置驱动 |
| 屏幕方向 | 横屏(854×480,逻辑分辨率)——**默认值,可改** |

## 3. 技术栈与工具链

- **语言**:TypeScript(strict)。
- **构建**:esbuild 把 `src/` 打成单文件 `game.js`(微信小游戏入口)。
- **测试**:vitest,只测 `core/` 纯逻辑(可脱离微信、在 Node 跑)。
- **命令**:
  - `npm run build` —— 产出 `game.js`
  - `npm test` —— 跑单测
  - `npm run typecheck` —— `tsc --noEmit`
- **依赖约束**:游戏运行时代码(进 `game.js` 的部分)**零运行时依赖**,不依赖 Canvas/wx;测试与构建工具仅作 devDependency。

## 4. 项目结构

```
tafang2/
├── game.json            # 微信小游戏配置(deviceOrientation: landscape, showStatusBar: false)
├── project.config.json  # 微信开发者工具配置(appid 等)
├── game.js              # esbuild 打包产物(不入 git)
├── src/
│   ├── core/            # 纯逻辑层(零依赖 Canvas/wx)
│   │   ├── types.ts     # 领域类型
│   │   ├── config/      # 配置加载/校验 + 配置 JSON(towers/enemies/levels/waves)
│   │   ├── rules/       # 纯函数规则
│   │   └── game.ts      # GameState + tick(state, dt)
│   ├── render/          # 薄渲染层(只读 state 画像素)
│   │   ├── pixelart.ts  # 程序化像素精灵
│   │   ├── renderer.ts  # 主循环
│   │   └── screens/     # 主菜单/选关/战斗/结算/暂停
│   ├── platform/        # 微信适配(存储/生命周期)
│   └── main.ts          # 入口
├── tests/               # vitest 单测
├── package.json
└── tsconfig.json
```

## 5. 核心逻辑层(纯 TS)

核心原则:**逻辑层不碰 Canvas 和 wx**,全部状态由一个纯数据对象 `GameState` 承载,`tick(state, dt)` 每帧推进;渲染层只读 `state` 画图。

### 5.1 领域类型(types.ts)

```ts
interface Vec2 { x: number; y: number }

interface GameState {
  gold: number;
  lives: number;
  waveIndex: number;                 // 当前波次下标
  phase: 'build' | 'combat' | 'won' | 'lost' | 'paused';
  time: number;
  path: Vec2[];                      // waypoints
  buildSlots: BuildSlot[];
  towers: Tower[];
  enemies: Enemy[];
  projectiles: Projectile[];
  pendingSpawns: Spawn[];            // 本波尚未生成的怪
}

interface BuildSlot { pos: Vec2; towerId: string | null }
interface Tower    { id: string; typeId: string; pos: Vec2; level: number; cooldown: number }
interface Enemy    { id: string; typeId: string; pos: Vec2; hp: number; maxHp: number;
                     pathIndex: number; distAlong: number; slowUntil: number }
interface Projectile { id: string; typeId: string; pos: Vec2; targetId: string; damage: number }
interface Spawn    { enemyId: string; at: number }   // at = 相对本波开始的时间
```

### 5.2 规则模块(纯函数,全部单测)

| 模块 | 职责 |
|---|---|
| `targeting` | 塔索敌:最近 / 最远 / 最低血(按塔配置的 `targetStrategy`) |
| `damage` | 命中结算:单体伤害、溅射(AoE)、减速(slow)、连锁(chain) |
| `economy` | 金币收支:初始/击杀奖励/波次奖励/建塔花费 |
| `wave` | 波次推进与 `pendingSpawns` 生成 |
| `pathing` | 敌人沿 waypoint 匀速/减速前进(`distAlong` 累积) |
| `winlose` | 胜负:漏怪扣命 → 命归零判负;清完全部波次且场上无怪判胜 |

`tick(state, dt)` 的每帧顺序:生成 → 索敌/开火 → 子弹移动与命中 → 敌人移动 → 漏怪判定 → 胜负判定。

### 5.3 配置驱动

逻辑层只读配置 JSON 实例化实体,不硬编码数值。四份配置:

- `towers.json`:塔类型(id、名称、cost、damage、range、fireRate、projectileSpeed、targetStrategy、effect?)
- `enemies.json`:怪类型(id、名称、hp、speed、reward、flying?、armor?)
- `levels.json`:关卡(id、名称、path 的 waypoints、buildSlots、waves 列表、startGold、lives)
- `waves.json`:波次(id、spawns:由 enemyId + count + interval 组成)

## 6. 渲染层(Canvas 2D + 程序化像素)

- 固定逻辑分辨率 **854×480(横屏)**,整数放大到设备尺寸,`imageSmoothingEnabled = false`。
- `pixelart.ts`:每个塔/怪/子弹用「像素矩阵 → 小离屏 canvas → `drawImage` 整数放大」绘制,零外部图片。
- 主循环:`requestAnimationFrame` → `tick(state, dt)` → `render(state)`;用状态机切画面。
- 画面(状态机):主菜单 → 选关 → 战斗(地图/路径/塔位/塔/怪/子弹/HUD)→ 结算(胜/负)→ 暂停。

## 7. 微信接入(纯单机最简)

- `platform/storage.ts`:封装 `wx.setStorageSync/getStorageSync` 存关卡解锁进度;非微信环境(浏览器/Node)降级 `localStorage`,便于本地调试。
- `platform/lifecycle.ts`:监听 `wx.onShow/onHide`,切后台把 `phase` 置为 `paused`,回前台恢复。
- `game.json`:`deviceOrientation: landscape`,`showStatusBar: false`。
- 不做:分享、激励视频广告、好友排行榜。

## 8. 内容设定(默认值,可在实现阶段微调)

**塔(4 种)**

| id | 名称 | 角色 | 关键机制 |
|---|---|---|---|
| arrow | 箭塔 | 快/单体 | 基础输出 |
| cannon | 炮塔 | 慢/AoE | 溅射伤害 |
| frost | 冰塔 | 减速 | 命中附加 slow |
| tesla | 雷塔 | 连锁 | 伤害在多个怪间弹射 |

**怪(5 种)**

| id | 名称 | 角色 | 关键属性 |
|---|---|---|---|
| grunt | 小怪 | 普通 | 中速中血 |
| runner | 快速怪 | 快低血 | 高速 |
| tank | 重甲 | 慢高血 | 高血、可能带 armor |
| flyer | 飞行怪 | 高速 | `flying: true`(命中规则见 §11.2) |
| boss | Boss | 高血 | 极高血、慢速、高 reward |

**关卡(4 个,各独立 waypoint + 波次)**

| id | 名称 | 地形/特色 |
|---|---|---|
| lv1 | 草原 | 单路径,教学 |
| lv2 | 森林 | 多弯道 |
| lv3 | 沙漠 | 分叉路 |
| lv4 | 火山 | Boss 关,长路径 |

**经济与胜负**:初始金币 100、总命 20、漏怪扣命、清完全部波次判胜。具体数值在配置 JSON 中定,实现阶段调平衡。

## 9. 测试

vitest 覆盖 `rules/` 全部纯函数,重点:

- 索敌策略(最近/最远/最低血)
- 伤害:单体 / 溅射 / 减速 / 连锁
- 经济:击杀奖励 / 建塔扣费 / 波次奖励
- 波次生成与推进
- 寻路:敌人沿 waypoint 前进、减速生效
- 胜负:漏怪扣命、命归零负、清波胜

## 10. 验收标准

在微信开发者工具中:

1. 4 关均可进入并通关,战斗/建造/波次/结算流程完整。
2. 关卡解锁进度存档持久化(重进仍在)。
3. 切后台自动暂停、回前台恢复。
4. `npm test` 与 `npm run typecheck` 通过。

## 11. 待确认项

1. **屏幕方向**:暂定横屏(854×480)。若要竖屏,改 `game.json` 的 `deviceOrientation` 并重排各关 waypoint 即可。
2. **飞行怪规则**:`flying` 是否无视地面塔(箭塔/炮塔/冰塔)而只被雷塔/特定塔攻击——实现阶段再定,当前倾向「所有塔都能打,飞行怪只是高速」。
3. **塔升级**:当前设计塔无升级(靠塔种类差异化)。若需要「同级塔升级」,作为 v1.1 再加。
