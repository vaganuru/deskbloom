import { isSimulated, now, setSimulatedTime, useRealTime } from './clock.js'

describe('clock', () => {
  it('uses real time by default', () => {
    expect(isSimulated()).toBe(false)
    expect(Math.abs(now().getTime() - Date.now())).toBeLessThan(50)
  })

  it('ignores a pretend time without test mode', () => {
    setSimulatedTime(new Date(2030, 0, 1))
    vi.stubEnv('VITE_TEST_MODE', '0')
    expect(isSimulated()).toBe(false)
    expect(now().getFullYear()).toBe(new Date().getFullYear())
    vi.unstubAllEnvs()
  })

  it('can pretend it is another day, and keeps ticking from there', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0))
    setSimulatedTime(new Date(2026, 11, 14, 9, 0))
    expect(isSimulated()).toBe(true)
    expect(now()).toEqual(new Date(2026, 11, 14, 9, 0))
    vi.advanceTimersByTime(60_000)
    expect(now()).toEqual(new Date(2026, 11, 14, 9, 1))
    useRealTime()
    expect(isSimulated()).toBe(false)
    vi.useRealTimers()
  })
})
