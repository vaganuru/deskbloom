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
    fireEvent.click(screen.getByText('I did it'))
    fireEvent.click(screen.getByText('Snooze'))
    fireEvent.click(screen.getByText('Not today'))
    expect(p.onDone).toHaveBeenCalled()
    expect(p.onSnooze).toHaveBeenCalled()
    expect(p.onSkip).toHaveBeenCalled()
  })

  it('keeps "I did it" visible but locked until the next break opens', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 11, 9, 10, 0, 0))
    const d = dashboard()
    const p = setup({ today: { ...d.today, done_count: 1, next_break_at: new Date(2026, 11, 9, 10, 1, 0).toISOString() } })
    expect(screen.getByText('I did it')).toBeDisabled()
    expect(screen.getByText('Snooze')).toBeDisabled()
    expect(screen.getByText('Not today')).toBeEnabled()
    expect(screen.getByRole('status')).toHaveTextContent(/next break opens at 10:01.*\(in 1:00\)/)

    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('status')).toHaveTextContent('(in 0:59)')
    fireEvent.click(screen.getByText('I did it'))
    expect(p.onDone).not.toHaveBeenCalled()

    for (let i = 0; i < 59; i++) act(() => vi.advanceTimersByTime(1000))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByText('I did it')).toBeEnabled()
    vi.useRealTimers()
  })

  it('is open when the next break time has already passed', () => {
    const d = dashboard()
    setup({ today: { ...d.today, done_count: 1, next_break_at: new Date(Date.now() - 1000).toISOString() } })
    expect(screen.getByText('I did it')).toBeEnabled()
  })

  it('tells the dashboard while the timer runs', () => {
    vi.useFakeTimers()
    const p = setup({ onTimerChange: vi.fn() })
    expect(p.onTimerChange).toHaveBeenLastCalledWith(false)
    fireEvent.click(screen.getByText(/Start 1-min timer/))
    expect(p.onTimerChange).toHaveBeenLastCalledWith(true)
    for (let i = 0; i < 60; i++) act(() => vi.advanceTimersByTime(1000))
    expect(p.onTimerChange).toHaveBeenLastCalledWith(false)
    vi.useRealTimers()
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

  it('keeps the right time when the browser slows a hidden tab', () => {
    vi.useFakeTimers()
    const d = dashboard()
    setup({ habit: { ...d.habit, duration_minutes: 5 } })
    fireEvent.click(screen.getByText(/Start 5-min timer/))
    vi.setSystemTime(Date.now() + 4 * 60_000)
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByRole('timer')).toHaveTextContent('0:59')
    vi.useRealTimers()
  })

  it('stops the music and the timer on "Not today"', () => {
    const stop = vi.fn()
    startTaskMusic.mockReturnValue(stop)
    setup()
    fireEvent.click(screen.getByText('Music on'))
    fireEvent.click(screen.getByText(/Start 1-min timer/))
    fireEvent.click(screen.getByText('Not today'))
    expect(stop).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('timer')).not.toBeInTheDocument()
  })

  it('turns music on and off, and stops it on "I did it"', () => {
    const stop = vi.fn()
    startTaskMusic.mockReturnValue(stop)
    setup()
    fireEvent.click(screen.getByText('Music on'))
    expect(startTaskMusic).toHaveBeenCalled()
    fireEvent.click(screen.getByText('Music off'))
    expect(stop).toHaveBeenCalledTimes(1)
    fireEvent.click(screen.getByText('Music on'))
    fireEvent.click(screen.getByText('I did it'))
    expect(stop).toHaveBeenCalledTimes(2)
  })

  it('hides music when disabled', () => {
    setup({ musicEnabled: false })
    expect(screen.queryByText('Music on')).not.toBeInTheDocument()
  })

  it('shows a rest message on a skipped day', () => {
    setup({ today: { workday: true, done_count: 0, skipped: true } })
    expect(screen.getByText(/You're resting today/)).toBeInTheDocument()
    expect(screen.queryByText('I did it')).not.toBeInTheDocument()
  })

  it('keeps the buttons until every break of the day is done', () => {
    setup({ today: { workday: true, done_count: 3, goal: 7, complete: false, skipped: false, checked_in: true } })
    expect(screen.getByText(/break 4 of 7 today/)).toBeInTheDocument()
    expect(screen.getByText('I did it')).toBeInTheDocument()
  })

  it('is done for the day when the minion is fully grown', () => {
    setup({ today: { workday: true, done_count: 7, goal: 7, complete: true, skipped: false, checked_in: true } })
    expect(screen.getByText(/All 7 breaks done/)).toBeInTheDocument()
    expect(screen.queryByText('I did it')).not.toBeInTheDocument()
  })

  it('rests on days off', () => {
    setup({ today: { workday: false, done_count: 0, skipped: false, checked_in: false } })
    expect(screen.getByText(/Today is your day off/)).toBeInTheDocument()
    expect(screen.getByText('1 minute · day off')).toBeInTheDocument()
    expect(screen.queryByText('I did it')).not.toBeInTheDocument()
  })

  it('shows step-by-step instructions with a safety tip', () => {
    const habit = { ...dashboard().habit, kind: 'stretch', title: 'Stretch', duration_minutes: 3,
      steps: ['Roll your shoulders backwards 10 times', 'Bend forward slowly and let your arms hang for a few breaths', 'Rise up on your tiptoes 10 times'],
      tip: 'Move gently, never into pain.' }
    setup({ habit })
    expect(screen.getByText('Stretch for 3 minutes:')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText('Move gently, never into pain.')).toBeInTheDocument()
    expect(screen.getByText('I did it')).toBeInTheDocument()
    expect(screen.getByText('Snooze')).toBeInTheDocument()
    expect(screen.getByText('Not today')).toBeInTheDocument()
  })

  it('shows steps without a tip, and 1 minute in singular', () => {
    setup({ habit: { ...dashboard().habit, steps: ['Sip slowly'], tip: null } })
    expect(screen.getByText('Drink water for 1 minute:')).toBeInTheDocument()
    expect(screen.getByText('1 minute · break 1 of 7 today')).toBeInTheDocument()
  })

  it("shows today's mix and whose turn it is", () => {
    const rotation = [
      { kind: 'water', title: 'Drink water', emoji: '💧' },
      { kind: 'seated_stretch', title: 'Seated stretch', emoji: '🪑' },
    ]
    const d = dashboard()
    setup({ rotation, today: { ...d.today, done_count: 3 } })
    const list = screen.getByRole('list', { name: "Today's mix" })
    expect(list).toHaveTextContent('Drink water')
    expect(screen.getByText(/Seated stretch/).closest('li')).toHaveAttribute('aria-current', 'step')
  })

  it('hides the mix for a single habit', () => {
    setup()
    expect(screen.queryByRole('list', { name: "Today's mix" })).toBeNull()
  })
})
