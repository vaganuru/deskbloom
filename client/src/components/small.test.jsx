import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Minion from './Minion.jsx'
import GrowthBar from './GrowthBar.jsx'
import WeekStrip from './WeekStrip.jsx'
import Celebration from './Celebration.jsx'
import SkipPanel from './SkipPanel.jsx'
import Orchard from './Orchard.jsx'
import { days, minion } from '../test/fixtures.js'

describe('Minion', () => {
  it.each(['seed', 'sprout', 'sapling', 'blossom', 'baby_apple', 'minion'])('draws the %s stage', (stage) => {
    render(<Minion stage={stage} animation="dance" />)
    const svg = screen.getByRole('img')
    expect(svg).toHaveAttribute('data-stage', stage)
    expect(svg).toHaveClass('minion--dance')
  })

  it.each([
    ['water', '.minion-cup'],
    ['walk', '.minion-steps'],
    ['rest_eyes', '.minion-eyes--closed'],
  ])('acts out the %s break', (kind, prop) => {
    const { container } = render(<Minion stage="sapling" activity={kind} />)
    expect(screen.getByRole('img')).toHaveClass(`minion--act-${kind}`)
    expect(container.querySelector(prop)).not.toBeNull()
  })

  it('closes its eyes at every stage for an eye break', () => {
    for (const stage of ['seed', 'sprout', 'blossom', 'baby_apple', 'minion']) {
      const { container, unmount } = render(<Minion stage={stage} activity="rest_eyes" />)
      expect(container.querySelector('.minion-eyes--closed')).not.toBeNull()
      unmount()
    }
  })

  it.each([
    ['proud', ['.minion-eyes--proud', '.minion-mouth--grin']],
    ['surprised', ['.minion-eyes', '.minion-mouth--o']],
    ['sleepy', ['.minion-eyes--sleepy', '.minion-mouth--small']],
    ['rest', ['.minion-eyes--closed', '.minion-mouth--small']],
  ])('shows a %s face', (mood, parts) => {
    const { container } = render(<Minion stage="baby_apple" mood={mood} />)
    expect(container.querySelector('.minion-face')).toHaveAttribute('data-mood', mood)
    for (const part of parts) expect(container.querySelector(part)).not.toBeNull()
  })

  it('keeps the eyes closed for an eye break, whatever the mood', () => {
    const { container } = render(<Minion stage="sapling" activity="rest_eyes" mood="surprised" />)
    expect(container.querySelector('.minion-face')).toHaveAttribute('data-mood', 'rest')
  })

  it('lets a growth animation play over the break activity', () => {
    const { container } = render(<Minion stage="sapling" animation="dance" activity="water" />)
    expect(screen.getByRole('img')).toHaveClass('minion--dance')
    expect(container.querySelector('.minion-cup')).toBeNull()
  })

  it.each(['seed', 'sprout', 'sapling', 'blossom', 'baby_apple', 'minion'])('leaves out the soil when the %s is small', (stage) => {
    const { container, rerender } = render(<Minion stage={stage} size={220} />)
    expect(container.querySelector('.pip-soil')).not.toBeNull()
    rerender(<Minion stage={stage} size={110} />)
    expect(container.querySelector('.pip-soil')).toBeNull()
  })

  it('gives every Pip on the page its own shading', () => {
    const { container } = render(<><Minion stage="minion" /><Minion stage="seed" /></>)
    const ids = [...container.querySelectorAll('clipPath')].map((c) => c.id)
    expect(new Set(ids).size).toBe(2)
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
    expect(screen.getByText('Fully grown days so far: 2')).toBeInTheDocument()
    await userEvent.click(screen.getByText('Yay! 🎉'))
    expect(onClose).toHaveBeenCalled()
  })

  it('hides the count for the first minion', () => {
    render(<Celebration companionName="Pip" minionsGrown={0} onClose={vi.fn()} />)
    expect(screen.queryByText(/days so far/)).not.toBeInTheDocument()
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

describe('Orchard', () => {
  it('invites the first tree when empty', () => {
    render(<Orchard orchard={{ total: 0, trees: [] }} companionName="Pip" />)
    expect(screen.getByText(/Your first one is waiting/)).toBeInTheDocument()
  })

  it('shows a little Pip for each fully grown day', () => {
    const trees = [
      { date: '2026-12-09', kind: 'water', emoji: '💧', breaks: 7 },
      { date: '2026-12-08', kind: 'walk', emoji: '🚶', breaks: 8 },
    ]
    render(<Orchard orchard={{ total: 2, trees }} companionName="Pip" />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(screen.getByText(/2 fully grown days so far\./)).toBeInTheDocument()
  })

  it('says one day, and notes when only the latest are shown', () => {
    const tree = { date: '2026-12-09', kind: 'water', emoji: '💧', breaks: 7 }
    const { unmount } = render(<Orchard orchard={{ total: 1, trees: [tree] }} />)
    expect(screen.getByText(/1 fully grown day so far/)).toBeInTheDocument()
    unmount()
    const many = Array.from({ length: 31 }, (_, i) => ({ ...tree, date: `2026-11-${String(i + 1).padStart(2, '0')}` }))
    render(<Orchard orchard={{ total: 40, trees: many }} />)
    expect(screen.getAllByRole('img')).toHaveLength(30)
    expect(screen.getByText(/showing the latest 30/)).toBeInTheDocument()
  })

  it('shows nothing without orchard data', () => {
    const { container } = render(<Orchard />)
    expect(container).toBeEmptyDOMElement()
  })
})
