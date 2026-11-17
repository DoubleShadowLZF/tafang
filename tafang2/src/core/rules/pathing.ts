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
