export interface MainCanvas {
  canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  ctx: CanvasRenderingContext2D;
  scaleX: number; // 屏幕逻辑宽 / 854
  scaleY: number; // 屏幕逻辑高 / 480
}

export function createMainCanvas(): MainCanvas {
  const LOGICAL_W = 854, LOGICAL_H = 480;
  let canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  let screenW = LOGICAL_W, screenH = LOGICAL_H;
  if (typeof wx !== 'undefined') {
    canvas = wx.createCanvas();
    const info = wx.getSystemInfoSync();
    screenW = info.screenWidth;
    screenH = info.screenHeight;
  } else {
    canvas = document.createElement('canvas') as unknown as { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  }
  canvas.width = LOGICAL_W;
  canvas.height = LOGICAL_H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx, scaleX: screenW / LOGICAL_W, scaleY: screenH / LOGICAL_H };
}
