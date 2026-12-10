import { fireEvent, render, screen } from '@testing-library/react'
import LanguageMenu from './LanguageMenu.jsx'
import { getLanguage, setLanguage } from '../lib/i18n.js'

afterEach(() => setLanguage('en'))

describe('LanguageMenu', () => {
  it('shows the current language and lists all seven', () => {
    render(<LanguageMenu onChange={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Language' })
    expect(button).toHaveTextContent('EN')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(button)
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(7)
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  })

  it('switches the language and reloads in it', () => {
    const onChange = vi.fn()
    render(<LanguageMenu onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Language' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Deutsch (German)' }))
    expect(getLanguage()).toBe('de')
    expect(onChange).toHaveBeenCalledWith('de')
    expect(screen.queryByRole('menu')).toBeNull()
  })

  it('does nothing when the same language is picked', () => {
    const onChange = vi.fn()
    render(<LanguageMenu onChange={onChange} />)
    fireEvent.click(screen.getByRole('button', { name: 'Language' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'English' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('closes on Escape or a click outside, but not on a click inside', () => {
    render(<LanguageMenu onChange={vi.fn()} />)
    const button = screen.getByRole('button', { name: 'Language' })
    fireEvent.click(button)
    fireEvent.keyDown(document, { key: 'a' })
    fireEvent.mouseDown(screen.getByRole('menu'))
    expect(screen.getByRole('menu')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('menu')).toBeNull()
    fireEvent.click(button)
    fireEvent.mouseDown(document.body)
    expect(screen.queryByRole('menu')).toBeNull()
  })
})
