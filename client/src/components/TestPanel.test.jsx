import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import TestPanel from './TestPanel.jsx'
import { dashboard } from '../test/fixtures.js'
import { isSimulated, now, setSimulatedTime, useRealTime } from '../lib/clock.js'

vi.mock('../lib/api.js', () => ({ api: { dashboard: vi.fn(), sampleHistory: vi.fn(), resetToday: vi.fn(), updateProfile: vi.fn() } }))
import { api } from '../lib/api.js'

function setup(props = {}) {
  const onChange = vi.fn()
  render(<TestPanel profile={dashboard().profile} workStart="09:00" workdays={[1, 2, 3, 4, 5]} onChange={onChange} onRealTime={useRealTime} {...props} />)
  return onChange
}

beforeEach(() => {
  vi.clearAllMocks()
  api.dashboard.mockResolvedValue(dashboard())
})

describe('TestPanel', () => {
  it('starts folded and opens', () => {
    setup()
    expect(screen.queryByText('+1 hour')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText(/Test mode/))
    expect(screen.getByText('+1 hour')).toBeInTheDocument()
  })

  it('opens straight away when already pretending', () => {
    setSimulatedTime(new Date(2030, 0, 7, 9, 0))
    setup()
    expect(screen.getByText('+1 hour')).toBeInTheDocument()
  })

  it('jumps to a chosen date and time and reloads the dashboard', async () => {
    const onChange = setup()
    fireEvent.click(screen.getByText(/Test mode/))
    fireEvent.change(screen.getByLabelText('Pretend it is'), { target: { value: '2030-01-07T14:30' } })
    fireEvent.click(screen.getByText('Go'))
    expect(await screen.findByRole('status')).toHaveTextContent(/Now pretending it's Monday,? 7 Jan.*14:30/)
    expect(now().getHours()).toBe(14)
    expect(isSimulated()).toBe(true)
    expect(onChange).toHaveBeenCalled()
  })

  it('shortens the wait between breaks for quick testing, and goes back to the real wait', async () => {
    const quick = dashboard()
    quick.profile.test_wait_minutes = 1
    api.updateProfile.mockResolvedValue(quick)
    const onChange = setup()
    fireEvent.click(screen.getByText(/Test mode/))
    expect(screen.getByText('Real (60 min)')).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByText('1 min'))
    expect(await screen.findByRole('status')).toHaveTextContent('next break opens 1 minute after')
    expect(api.updateProfile).toHaveBeenCalledWith({ test_wait_minutes: 1 })
    expect(onChange).toHaveBeenCalledWith(quick)

    fireEvent.click(screen.getByText('2 min'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('2 minutes after'))

    fireEvent.click(screen.getByText('Real (60 min)'))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Back to the real wait: 60 minutes'))
    expect(api.updateProfile).toHaveBeenLastCalledWith({ test_wait_minutes: null })
  })

  it('marks the chosen quick wait', () => {
    const d = dashboard()
    d.profile.test_wait_minutes = 5
    setup({ profile: d.profile })
    fireEvent.click(screen.getByText(/Test mode/))
    expect(screen.getByText('5 min')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Real (60 min)')).toHaveAttribute('aria-pressed', 'false')
  })

  it('moves one hour on, to the next workday, to a day off, and back to real time', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 11, 15, 0)) // Friday
    setup()
    fireEvent.click(screen.getByText(/Test mode/))

    fireEvent.click(screen.getByText('+1 hour'))
    await waitFor(() => expect(now().getHours()).toBe(16))

    fireEvent.click(screen.getByText('Next day off'))
    await waitFor(() => expect(now().getDay()).toBe(6)) // Saturday

    fireEvent.click(screen.getByText('Next workday start'))
    await waitFor(() => expect(now().getDay()).toBe(1)) // Monday
    expect(now().getHours()).toBe(9)

    fireEvent.click(screen.getByText('Real time'))
    expect(await screen.findByText('Back to real time.')).toBeInTheDocument()
    expect(isSimulated()).toBe(false)
    vi.useRealTimers()
  })

  it('has no day-off button when every day is a workday', () => {
    setup({ workdays: [0, 1, 2, 3, 4, 5, 6] })
    fireEvent.click(screen.getByText(/Test mode/))
    expect(screen.queryByText('Next day off')).not.toBeInTheDocument()
  })

  it('adds sample history and resets today', async () => {
    api.sampleHistory.mockResolvedValue({ ...dashboard(), sample_days: 22 })
    api.resetToday.mockResolvedValue(dashboard())
    const onChange = setup()
    fireEvent.click(screen.getByText(/Test mode/))
    fireEvent.click(screen.getByText('Add 30 days of sample history'))
    expect(await screen.findByText(/sample history for 22 workdays/)).toBeInTheDocument()
    fireEvent.click(screen.getByText('Reset today'))
    expect(await screen.findByText(/Pip is a seed again/)).toBeInTheDocument()
    expect(onChange).toHaveBeenCalledTimes(2)
  })

  it('shows errors', async () => {
    api.resetToday.mockRejectedValue(new Error('Not found'))
    setup()
    fireEvent.click(screen.getByText(/Test mode/))
    fireEvent.click(screen.getByText('Reset today'))
    expect(await screen.findByRole('status')).toHaveTextContent('⚠️ Not found')
  })
})
