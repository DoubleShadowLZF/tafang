export function initLifecycle(onHide: () => void, onShow: () => void): void {
  if (typeof wx !== 'undefined') { wx.onHide(onHide); wx.onShow(onShow); }
}
