// The DeskBloom desktop app (Electron) adds a small bridge as window.deskbloom.
// In a normal browser it is missing, and everything works as before.
export const desktop = () => (typeof window !== 'undefined' && window.deskbloom) || null

// The corner Pip is its own little window on the desktop: /?view=corner
export const isCornerView = () => new URLSearchParams(window.location.search).get('view') === 'corner'

// Tells other DeskBloom windows (the corner Pip) that the data changed, so they refresh.
const CHANNEL = 'deskbloom'
export function announceChange() {
  if (typeof BroadcastChannel === 'undefined') return
  const channel = new BroadcastChannel(CHANNEL)
  channel.postMessage('changed')
  channel.close()
}

export function onChange(fn) {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const channel = new BroadcastChannel(CHANNEL)
  channel.onmessage = () => fn()
  return () => channel.close()
}
