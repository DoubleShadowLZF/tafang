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
