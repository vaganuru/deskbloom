import { activityText, breathPhase, pickLine, pipLines } from './pip.js'

describe('Pip', () => {
  it('describes doing each break together', () => {
    expect(activityText('water', 'Pip')).toBe('Pip is sipping water with you 💧')
    expect(activityText('stretch')).toMatch(/^Pip is stretching/)
    expect(activityText('unknown')).toBeNull()
  })

  it('counts breaths in for 4, hold for 4, out for 6', () => {
    expect(breathPhase(0)).toBe('Breathe in…')
    expect(breathPhase(3)).toBe('Breathe in…')
    expect(breathPhase(4)).toBe('Hold…')
    expect(breathPhase(8)).toBe('Breathe out slowly…')
    expect(breathPhase(13)).toBe('Breathe out slowly…')
    expect(breathPhase(14)).toBe('Breathe in…')
  })

  it('has lines for the stage, the habit and the time of day', () => {
    const morning = pipLines({ stage: 'seed', kind: 'water', hour: 9 })
    expect(morning).toContain("I'm just a tiny seed. One break and I'll sprout!")
    expect(morning).toContain('Have you had a sip of water lately? 💧')
    expect(morning.some((l) => l.startsWith('Good morning'))).toBe(true)
    expect(pipLines({ stage: 'minion', kind: 'walk', hour: 14 }).some((l) => l.startsWith('Afternoon'))).toBe(true)
    expect(pipLines({ stage: 'x', kind: 'y', hour: 18 }).some((l) => l.includes('nearly done'))).toBe(true)
  })

  it('never says the same line twice in a row', () => {
    expect(pickLine(['a', 'b'], 'a', () => 0)).toBe('b')
    expect(pickLine(['a', 'b'], null, () => 0.99)).toBe('b')
    expect(pickLine(['only'], 'only')).toBe('only')
  })
})
