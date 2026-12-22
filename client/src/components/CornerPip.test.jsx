import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import CornerPip from './CornerPip.jsx'
import { dashboard, minion } from '../test/fixtures.js'

vi.mock('../lib/api.js', () => ({ api: { dashboard: vi.fn() }, getToken: vi.fn(() => 'token') }))
vi.mock('../lib/audio.js', () => ({ playChime: vi.fn() }))
vi.mock('../lib/notifications.js', () => ({ scheduleAt: vi.fn(() => vi.fn()), showNotification: vi.fn() }))

import { announceChange } from '../lib/desktop.js'
import { api, getToken } from '../lib/api.js'
import { playChime } from '../lib/audio.js'
import { scheduleAt, showNotification } from '../lib/notifications.js'

const bridge = { openMain: vi.fn(), showMenu: vi.fn() }

beforeEach(() => {
  vi.clearAllMocks()
  getToken.mockReturnValue('token')
  scheduleAt.mockImplementation(() => vi.fn())
  window.deskbloom = bridge
  localStorage.clear()
})
afterEach(() => {
  delete window.deskbloom
  vi.useRealTimers()
})

describe('CornerPip', () => {
  it("shows today's Pip and progress, and opens the app when clicked", async () => {
    api.dashboard.mockResolvedValue(dashboard({ minion: minion({ stage: 'sprout', done: 2, goal: 7 }) }))
    render(<CornerPip />)
    await waitFor(() => expect(screen.getByText(/2\/7/)).toBeInTheDocument())
    expect(screen.getByRole('img')).toHaveAttribute('data-stage', 'sprout')
    fireEvent.click(screen.getByRole('button', { name: 'Open DeskBloom' }))
    expect(bridge.openMain).toHaveBeenCalled()
    fireEvent.contextMenu(screen.getByRole('main'))
    expect(bridge.showMenu).toHaveBeenCalled()
  })

  it('waves, chimes and sends a system reminder when a break is due', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 9, 30))
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(scheduleAt).toHaveBeenCalled())
    const [when, fire] = scheduleAt.mock.calls[0]
    expect(when.getHours()).toBe(10)
    act(() => fire())
    expect(screen.getByRole('status')).toHaveTextContent("It's time to drink water!")
    expect(screen.getByRole('img')).toHaveClass('minion--nudge')
    expect(playChime).toHaveBeenCalled()
    expect(showNotification).toHaveBeenCalledWith("It's time to drink water!", expect.stringContaining('Drink a glass of water.'), { silent: false })
    fireEvent.click(screen.getByRole('button', { name: 'Open DeskBloom' }))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('stays quiet with sounds off, and holds reminders during snooze or focus', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 9, 30))
    localStorage.setItem('deskbloom-focus-until', new Date(2026, 11, 9, 11, 30).toISOString())
    const d = dashboard()
    d.profile.sounds_enabled = false
    api.dashboard.mockResolvedValue(d)
    render(<CornerPip />)
    await waitFor(() => expect(scheduleAt).toHaveBeenCalled())
    const hours = scheduleAt.mock.calls.map(([when]) => when.getHours())
    expect(hours).not.toContain(10)
    expect(hours).not.toContain(11)
    act(() => scheduleAt.mock.calls[0][1]())
    expect(playChime).not.toHaveBeenCalled()
    expect(showNotification.mock.calls[0][2]).toEqual({ silent: true })
  })

  it('reminds in the evening when the app was opened after working hours', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 17, 41))
    localStorage.setItem('deskbloom-opened-at', new Date(2026, 11, 9, 17, 40).toISOString())
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(scheduleAt).toHaveBeenCalledTimes(1))
    expect(scheduleAt.mock.calls[0][0]).toEqual(new Date(2026, 11, 9, 18, 40))
  })

  it('sends the system reminder at the end of a snooze', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 10, 5))
    const ends = new Date(2026, 11, 9, 10, 20)
    localStorage.setItem('mindful-minion-snooze-until', ends.toISOString())
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(scheduleAt.mock.calls.map(([when]) => when)).toContainEqual(ends))
  })

  it('keeps waving until the reminder is answered', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    vi.setSystemTime(new Date(2026, 11, 9, 9, 30))
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(scheduleAt).toHaveBeenCalled())
    vi.setSystemTime(scheduleAt.mock.calls[0][0])
    await act(async () => scheduleAt.mock.calls[0][1]())
    announceChange() // the main window showed the same reminder
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(3))
    expect(screen.getByRole('status')).toHaveTextContent("It's time to drink water!")
    api.dashboard.mockResolvedValue(dashboard({ today: { ...dashboard().today, done_count: 1 } }))
    announceChange()
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
  })

  it('has no reminders on a finished day', async () => {
    api.dashboard.mockResolvedValue(dashboard({ today: { ...dashboard().today, complete: true }, minion: minion({ max: true, done: 7 }) }))
    render(<CornerPip />)
    await waitFor(() => expect(screen.getByText(/👑 7\/7/)).toBeInTheDocument())
    expect(scheduleAt).not.toHaveBeenCalled()
  })

  it('invites a new user to plant their seed', async () => {
    getToken.mockReturnValue(null)
    render(<CornerPip />)
    expect(screen.getByRole('status')).toHaveTextContent('Open DeskBloom to plant your seed')
    expect(api.dashboard).not.toHaveBeenCalled()
  })

  it('asks to plant a seed again when the device is unknown, and ignores other errors', async () => {
    api.dashboard.mockRejectedValueOnce(Object.assign(new Error('gone'), { status: 401 }))
    const { unmount } = render(<CornerPip />)
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('plant your seed'))
    unmount()
    api.dashboard.mockRejectedValueOnce(new Error('offline'))
    render(<CornerPip />)
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(2))
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('refreshes when the main window changes something, and every minute', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(1))
    const channel = new BroadcastChannel('deskbloom')
    channel.postMessage('changed')
    channel.close()
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(2))
    await act(async () => vi.advanceTimersByTime(60_000))
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(3))
    window.dispatchEvent(new Event('focus'))
    await waitFor(() => expect(api.dashboard).toHaveBeenCalledTimes(4))
  })

  it('works without the desktop bridge', async () => {
    delete window.deskbloom
    api.dashboard.mockResolvedValue(dashboard())
    render(<CornerPip />)
    await waitFor(() => expect(api.dashboard).toHaveBeenCalled())
    fireEvent.click(screen.getByRole('button', { name: 'Open DeskBloom' }))
    fireEvent.contextMenu(screen.getByRole('main'))
  })
})
