const KEY = 'tafang2_unlocked';

export function loadUnlocked(): number {
  if (typeof wx !== 'undefined') {
    const v = wx.getStorageSync(KEY);
    return typeof v === 'number' ? v : 1;
  }
  const v = localStorage.getItem(KEY);
  return v ? Number(v) : 1;
}

export function saveUnlocked(n: number): void {
  if (typeof wx !== 'undefined') wx.setStorageSync(KEY, n);
  else localStorage.setItem(KEY, String(n));
}
