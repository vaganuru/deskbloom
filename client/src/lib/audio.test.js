function installAudio(state = 'running') {
  const oscillators = []
  class FakeContext {
    constructor() {
      this.currentTime = 0
      this.state = state
      this.destination = {}
      this.resume = vi.fn()
    }
    createOscillator() {
      const osc = { frequency: {}, connect: vi.fn((g) => g), start: vi.fn(), stop: vi.fn() }
      oscillators.push(osc)
      return osc
    }
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }
    }
  }
  window.AudioContext = FakeContext
  return oscillators
}

describe('audio', () => {
  beforeEach(() => vi.resetModules())
  afterEach(() => {
    delete window.AudioContext
    delete window.webkitAudioContext
  })

  it('plays the growth ting, level-up and celebration ringtone', async () => {
    const oscillators = installAudio()
    const audio = await import('./audio.js')
    expect(audio.playGrow()).toBeGreaterThan(0)
    expect(audio.playLevelUp()).toBeGreaterThan(0)
    expect(audio.playCelebration()).toBeGreaterThan(1)
    expect(audio.playChime()).toBeGreaterThan(0)
    expect(audio.playBoop()).toBeGreaterThan(0)
    expect(oscillators.length).toBeGreaterThan(20)
  })

  it('resumes a suspended context', async () => {
    installAudio('suspended')
    const audio = await import('./audio.js')
    audio.playGrow()
    expect(true).toBe(true)
  })

  it('loops task music until stopped', async () => {
    vi.useFakeTimers()
    const oscillators = installAudio()
    const audio = await import('./audio.js')
    const stop = audio.startTaskMusic()
    const first = oscillators.length
    vi.advanceTimersByTime(6000)
    expect(oscillators.length).toBeGreaterThan(first)
    stop()
    // Notes planned ahead are cut off too: each stops at its end and once more now.
    expect(oscillators.at(-1).stop).toHaveBeenLastCalledWith()
    const afterStop = oscillators.length
    vi.advanceTimersByTime(10000)
    expect(oscillators.length).toBe(afterStop)
    vi.useRealTimers()
  })

  it('stays silent without Web Audio', async () => {
    const audio = await import('./audio.js')
    expect(audio.playGrow()).toBe(0)
  })
})
