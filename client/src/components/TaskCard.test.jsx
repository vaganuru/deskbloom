import { act, fireEvent, render, screen } from '@testing-library/react'
import TaskCard from './TaskCard.jsx'
import { dashboard } from '../test/fixtures.js'

vi.mock('../lib/audio.js', () => ({ startTaskMusic: vi.fn(() => vi.fn()) }))
import { startTaskMusic } from '../lib/audio.js'

const setup = (over = {}) => {
  const d = dashboard()
  const props = { habit: d.habit, today: d.today, musicEnabled: true, busy: false, onDone: vi.fn(), onSnooze: vi.fn(), onSkip: vi.fn(), ...over }
  render(<TaskCard {...props} />)
  return props
}

describe('TaskCard', () => {
  it('shows one clear task with three buttons', () => {
    const p = setup()
    expect(screen.getByText('Drink a glass of water.')).toBeInTheDocument()
    fireEvent.click(screen.getByText('✅ I did it'))
    fireEvent.click(screen.getByText('⏰ Snooze'))
    fireEvent.click(screen.getByText('🙅 Not today'))
    expect(p.onDone).toHaveBeenCalled()
    expect(p.onSnooze).toHaveBeenCalled()
    expect(p.onSkip).toHaveBeenCalled()
  })

  it('runs a countdown timer', () => {
    vi.useFakeTimers()
    setup()
    fireEvent.click(screen.getByText(/Start 1-min timer/))
    expect(screen.getByRole('timer')).toHaveTextContent('1:00')
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('timer')).toHaveTextContent('0:59')
    for (let i = 0; i < 60; i++) act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('timer')).toHaveTextContent('Time is up')
    vi.useRealTimers()
  })

  it('turns music on and off, and stops it on "I did it"', () => {
    const stop = vi.fn()
    startTaskMusic.mockReturnValue(stop)
    setup()
    fireEvent.click(screen.getByText('🎵 Music on'))
    expect(startTaskMusic).toHaveBeenCalled()
    fireEvent.click(screen.getByText('🔇 Music off'))
    expect(stop).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('🎵 Music on'))
    fireEvent.click(screen.getByText('✅ I did it'))
    expect(stop).toHaveBeenCalledTimes(2)
  })

  it('hides music when disabled', () => {
    setup({ musicEnabled: false })
    expect(screen.queryByText('🎵 Music on')).not.toBeInTheDocument()
  })

  it('shows a rest message on a skipped day', () => {
    setup({ today: { workday: true, done_count: 0, skipped: true } })
    expect(screen.getByText(/You're resting today/)).toBeInTheDocument()
    expect(screen.queryByText('✅ I did it')).not.toBeInTheDocument()
  })

  it('keeps the buttons until every break of the day is done', () => {
    setup({ today: { workday: true, done_count: 3, goal: 7, complete: false, skipped: false, checked_in: true } })
    expect(screen.getByText(/break 4 of 7 today/)).toBeInTheDocument()
    expect(screen.getByText('✅ I did it')).toBeInTheDocument()
  })

  it('is done for the day when the minion is fully grown', () => {
    setup({ today: { workday: true, done_count: 7, goal: 7, complete: true, skipped: false, checked_in: true } })
    expect(screen.getByText(/All 7 breaks done/)).toBeInTheDocument()
    expect(screen.queryByText('✅ I did it')).not.toBeInTheDocument()
  })

  it('rests on days off', () => {
    setup({ today: { workday: false, done_count: 0, skipped: false, checked_in: false } })
    expect(screen.getByText(/Today is your day off/)).toBeInTheDocument()
    expect(screen.getByText('1 minute · day off')).toBeInTheDocument()
    expect(screen.queryByText('✅ I did it')).not.toBeInTheDocument()
  })

  it('shows step-by-step instructions with a safety tip', () => {
    const habit = { ...dashboard().habit, kind: 'stretch', title: 'Stretch', duration_minutes: 3,
      steps: ['Roll your shoulders backwards 10 times', 'Bend forward slowly and let your arms hang for a few breaths', 'Rise up on your tiptoes 10 times'],
      tip: 'Move gently, never into pain.' }
    setup({ habit })
    expect(screen.getByText('Stretch for 3 minutes:')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Move gently, never into pain.')).toBeInTheDocument()
    expect(screen.getByText('✅ I did it')).toBeInTheDocument()
    expect(screen.getByText('⏰ Snooze')).toBeInTheDocument()
    expect(screen.getByText('🙅 Not today')).toBeInTheDocument()
  })

  it('shows steps without a tip, and 1 minute in singular', () => {
    setup({ habit: { ...dashboard().habit, steps: ['Sip slowly'], tip: null } })
    expect(screen.getByText('Drink water for 1 minute:')).toBeInTheDocument()
    expect(screen.getByText('1 minute · break 1 of 7 today')).toBeInTheDocument()
  })
})
