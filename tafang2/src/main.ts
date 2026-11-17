import { App } from './app';
import { createMainCanvas } from './platform/canvas';
import { loadUnlocked, saveUnlocked } from './platform/storage';
import { initLifecycle } from './platform/lifecycle';

const { ctx, scaleX, scaleY } = createMainCanvas();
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
  (wx as unknown as { onTouchStart(cb: (e: { touches: { clientX: number; clientY: number }[] }) => void): void }).onTouchStart((e: { touches: { clientX: number; clientY: number }[] }) => {
    const t = e.touches[0];
    if (!t) return;
    const r = app.onTap(t.clientX / scaleX, t.clientY / scaleY);
    if (r) saveUnlocked(r.unlocked);
  });
} else {
  document.addEventListener('pointerdown', (e) => {
    const r = app.onTap(e.clientX / scaleX, e.clientY / scaleY);
    if (r) saveUnlocked(r.unlocked);
  });
}

requestAnimationFrame(frame);
