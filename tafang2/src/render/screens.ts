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
