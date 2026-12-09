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

  it('counts completions today', () => {
    setup({ today: { workday: true, done_count: 2, skipped: false } })
    expect(screen.getByText(/Done 2 times today/)).toBeInTheDocument()
  })

  it('says "time" for one completion', () => {
    setup({ today: { workday: true, done_count: 1, skipped: false } })
    expect(screen.getByText(/Done 1 time today/)).toBeInTheDocument()
  })
})
