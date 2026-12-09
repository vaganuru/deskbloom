import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import Reports from './Reports.jsx'
import { report } from '../test/fixtures.js'

vi.mock('../lib/api.js', () => ({ api: { report: vi.fn() } }))
import { api } from '../lib/api.js'

beforeEach(() => vi.clearAllMocks())

describe('Reports', () => {
  it('shows the weekly report with highlights, body & mind, and reflections', async () => {
    api.report.mockResolvedValue(report())
    render(<Reports companionName="Pip" onClose={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent('Pip is adding things up')
    expect(await screen.findByText('You took 12 healthy breaks away from your screen.')).toBeInTheDocument()
    expect(api.report).toHaveBeenCalledWith('week')
    expect(screen.getByText('healthy breaks').previousSibling).toHaveTextContent('12')
    expect(screen.getByText('80%')).toBeInTheDocument()
    expect(screen.getByText('glasses of water').previousSibling).toHaveTextContent('5')
    expect(screen.getByText('estimated steps').previousSibling).toHaveTextContent('500')
    expect(screen.getByText(/100% more breaks than the week before/)).toBeInTheDocument()
    expect(screen.getByText('Back-to-back calls')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Breaks per day' }).children).toHaveLength(7)
  })

  it('switches between today, this week and this month', async () => {
    api.report.mockResolvedValue(report())
    render(<Reports companionName="Pip" onClose={vi.fn()} />)
    await screen.findByText('🌟 Pip noticed')

    api.report.mockResolvedValue(report({ period: 'day', trend: { previous_breaks: 2, change_percent: 50 } }))
    fireEvent.click(screen.getByRole('tab', { name: 'Today' }))
    await waitFor(() => expect(api.report).toHaveBeenLastCalledWith('day'))
    expect(await screen.findByText(/50% more breaks than the day before/)).toBeInTheDocument()

    const month = Array.from({ length: 30 }, (_, i) => ({ date: `d${i}`, weekday: 'Mon', done: i % 3, goal: 0 }))
    api.report.mockResolvedValue(report({ period: 'month', series: month, reflections: [], trend: { previous_breaks: 0, change_percent: null } }))
    fireEvent.click(screen.getByRole('tab', { name: 'This month' }))
    await waitFor(() => expect(screen.getByRole('img', { name: 'Breaks per day' }).children).toHaveLength(30))
    expect(screen.getByRole('img', { name: 'Breaks per day' })).toHaveClass('bars--compact')
    expect(screen.queryByText('📝 Your reflections')).not.toBeInTheDocument()
    expect(screen.queryByText(/more breaks than/)).not.toBeInTheDocument()
  })

  it('shows errors and goes back', async () => {
    api.report.mockRejectedValue(new Error('Could not reach the server'))
    const onClose = vi.fn()
    render(<Reports companionName="Pip" onClose={onClose} />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server')
    fireEvent.click(screen.getByText('← Back'))
    expect(onClose).toHaveBeenCalled()
  })

  it('ignores a late answer after switching period', async () => {
    let resolveWeek
    api.report.mockReturnValueOnce(new Promise((r) => (resolveWeek = r)))
    api.report.mockResolvedValueOnce(report({ period: 'day', highlights: ['Day highlight'] }))
    render(<Reports companionName="Pip" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Today' }))
    expect(await screen.findByText('Day highlight')).toBeInTheDocument()
    resolveWeek(report({ highlights: ['Old week highlight'] }))
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByText('Old week highlight')).not.toBeInTheDocument()
  })

  it('ignores a late error after switching period', async () => {
    let rejectWeek
    api.report.mockReturnValueOnce(new Promise((_, reject) => (rejectWeek = reject)))
    api.report.mockResolvedValueOnce(report({ period: 'day' }))
    render(<Reports companionName="Pip" onClose={vi.fn()} />)
    fireEvent.click(screen.getByRole('tab', { name: 'Today' }))
    await screen.findByText('🌟 Pip noticed')
    rejectWeek(new Error('late'))
    await new Promise((r) => setTimeout(r, 0))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
