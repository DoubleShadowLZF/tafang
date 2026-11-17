export function createMainCanvas(): { canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D }; ctx: CanvasRenderingContext2D } {
  let canvas: { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  if (typeof wx !== 'undefined') {
    canvas = wx.createCanvas();
    const info = wx.getSystemInfoSync();
    canvas.width = info.screenWidth * info.pixelRatio;
    canvas.height = info.screenHeight * info.pixelRatio;
  } else {
    canvas = document.createElement('canvas') as unknown as typeof canvas;
    canvas.width = 854; canvas.height = 480;
  }
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}
