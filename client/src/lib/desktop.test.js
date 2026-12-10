import { announceChange, desktop, isCornerView, onChange } from './desktop.js'

describe('desktop bridge', () => {
  afterEach(() => {
    delete window.deskbloom
    window.history.replaceState(null, '', '/')
  })

  it('is missing in a normal browser and present in the desktop app', () => {
    expect(desktop()).toBeNull()
    window.deskbloom = { openMain: () => {} }
    expect(desktop()).toBe(window.deskbloom)
  })

  it('knows when it is the corner window', () => {
    expect(isCornerView()).toBe(false)
    window.history.replaceState(null, '', '/?view=corner')
    expect(isCornerView()).toBe(true)
  })

  it('tells other windows about changes', async () => {
    const heard = vi.fn()
    const stop = onChange(heard)
    announceChange()
    await vi.waitFor(() => expect(heard).toHaveBeenCalled())
    stop()
  })

  it('does nothing where BroadcastChannel is missing', () => {
    const original = globalThis.BroadcastChannel
    delete globalThis.BroadcastChannel
    expect(() => announceChange()).not.toThrow()
    const stop = onChange(() => {})
    expect(stop()).toBeUndefined()
    globalThis.BroadcastChannel = original
  })
})
