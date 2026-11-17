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
