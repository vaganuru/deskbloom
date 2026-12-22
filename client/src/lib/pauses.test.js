import { snoozeDue } from './pauses.js'

describe('snoozeDue', () => {
  const early = new Date(2026, 11, 9, 10, 0)
  const late = new Date(2026, 11, 9, 11, 0)

  it('waits for the end of focus mode', () => {
    expect(snoozeDue(early, late)).toBe(late)
    expect(snoozeDue(late, early)).toBe(late)
    expect(snoozeDue(early, null)).toBe(early)
    expect(snoozeDue(null, late)).toBeNull()
  })
})
