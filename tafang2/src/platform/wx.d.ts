declare const wx: {
  createCanvas(): { width: number; height: number; getContext(type: '2d'): CanvasRenderingContext2D };
  getSystemInfoSync(): { screenWidth: number; screenHeight: number; pixelRatio: number };
  setStorageSync(key: string, value: unknown): void;
  getStorageSync(key: string): unknown;
  onShow(cb: () => void): void;
  onHide(cb: () => void): void;
};
