import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Minion from './Minion.jsx'
import GrowthBar from './GrowthBar.jsx'
import WeekStrip from './WeekStrip.jsx'
import Celebration from './Celebration.jsx'
import SkipPanel from './SkipPanel.jsx'
import { days, minion } from '../test/fixtures.js'

describe('Minion', () => {
  it.each(['seed', 'sprout', 'sapling', 'blossom', 'baby_apple', 'minion'])('draws the %s stage', (stage) => {
    render(<Minion stage={stage} animation="dance" />)
    const svg = screen.getByRole('img')
    expect(svg).toHaveAttribute('data-stage', stage)
    expect(svg).toHaveClass('minion--dance')
  })

  it('falls back to the seed for an unknown stage', () => {
    render(<Minion stage="unknown" label="custom" />)
    expect(screen.getByRole('img', { name: 'custom' })).toBeInTheDocument()
  })
})

describe('GrowthBar', () => {
  it('shows progress to the next stage', () => {
    render(<GrowthBar minion={minion({ done: 3, progress_percent: 43, points_to_next: 2, next_stage_name: 'Blossom' })} />)
    expect(screen.getByText('Level 1: Apple Seed')).toBeInTheDocument()
    expect(screen.getByText('2 more breaks to Blossom')).toBeInTheDocument()
    expect(screen.getByText('3 of 7 breaks today')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '43')
  })

  it('says break in singular', () => {
    render(<GrowthBar minion={minion({ points_to_next: 1 })} />)
    expect(screen.getByText('1 more break to Sprout')).toBeInTheDocument()
  })

  it('shows fully grown', () => {
    render(<GrowthBar minion={minion({ max: true, progress_percent: 100 })} />)
    expect(screen.getByText('Fully grown today!')).toBeInTheDocument()
  })
})

describe('WeekStrip', () => {
  it('shows each day without blame', () => {
    render(<WeekStrip history={{ days, days_done: 1, total_done: 12 }} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
    expect(screen.getByText(/fully grew on 1 of the last 7 days · 12 breaks/)).toBeInTheDocument()
    expect(screen.getByText('Some breaks')).toBeInTheDocument()
    expect(screen.queryByText(/fail/i)).not.toBeInTheDocument()
  })
})

describe('Celebration', () => {
  it('celebrates the full day and promises a new seed tomorrow', async () => {
    const onClose = vi.fn()
    render(<Celebration companionName="Pip" minionsGrown={2} onClose={onClose} />)
    expect(screen.getByText(/Pip is fully grown/)).toBeInTheDocument()
    expect(screen.getByText(/Tomorrow I start again as a little seed/)).toBeInTheDocument()
    expect(screen.getByText('Fully grown minions so far: 2')).toBeInTheDocument()
    await userEvent.click(screen.getByText('Yay! 🎉'))
    expect(onClose).toHaveBeenCalled()
  })

  it('hides the count for the first minion', () => {
    render(<Celebration companionName="Pip" minionsGrown={0} onClose={vi.fn()} />)
    expect(screen.queryByText(/minions so far/)).not.toBeInTheDocument()
  })
})

describe('SkipPanel', () => {
  const props = () => ({ reminderTime: '10:00', onSaveNote: vi.fn(), onRemindTomorrow: vi.fn(), onClose: vi.fn(), reminderSet: false, permission: 'granted' })

  it('saves a reflection note', async () => {
    const p = props()
    render(<SkipPanel {...p} />)
    await userEvent.click(screen.getByText('Add a note'))
    const save = screen.getByText('Save note')
    expect(save).toBeDisabled()
    await userEvent.type(screen.getByLabelText('What got in the way?'), 'Too many meetings')
    await userEvent.click(save)
    expect(p.onSaveNote).toHaveBeenCalledWith('Too many meetings')
    expect(screen.getByText(/Note saved/)).toBeInTheDocument()
  })

  it('asks to remind tomorrow, then confirms', async () => {
    const p = props()
    const { rerender } = render(<SkipPanel {...p} />)
    await userEvent.click(screen.getByText(/Remind me tomorrow at 10:00/))
    expect(p.onRemindTomorrow).toHaveBeenCalled()
    rerender(<SkipPanel {...p} reminderSet />)
    expect(screen.getByText(/remind you tomorrow at 10:00/)).toBeInTheDocument()
    expect(screen.queryByText(/notifications are off/)).not.toBeInTheDocument()
  })

  it('explains when notifications are blocked', () => {
    render(<SkipPanel {...props()} reminderSet permission="denied" />)
    expect(screen.getByText(/notifications are off/)).toBeInTheDocument()
  })

  it('closes', async () => {
    const p = props()
    render(<SkipPanel {...p} />)
    await userEvent.click(screen.getByText('Close'))
    expect(p.onClose).toHaveBeenCalled()
  })
})
