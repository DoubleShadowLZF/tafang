import type { GameState } from '../core/types';
import { getTowerConfig, getEnemyConfig } from '../core/config/config';
import { makeSprite, type Palette } from './pixelart';

const PAL: Palette = {
  g: '#3a5f3a', r: '#8a6f4d', p: '#c9a05a', w: '#ffffff',
  e: '#c0392b', y: '#f1c40f', b: '#2c3e50', c: '#7fb3d5',
  k: '#111111', s: '#bdc3c7',
};

export class Renderer {
  constructor(readonly ctx: CanvasRenderingContext2D) {
    this.ctx.imageSmoothingEnabled = false;
  }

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
