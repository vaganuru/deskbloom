import { applyPrefs, loadPrefs, savePrefs } from './prefs.js'

describe('comfort settings', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.className = ''
  })

  it('starts with normal text and motion', () => {
    expect(loadPrefs()).toEqual({ largeText: false, calmMotion: false })
  })

  it('saves and applies larger text and calmer motion', () => {
    savePrefs({ largeText: true })
    expect(document.documentElement).toHaveClass('large-text')
    expect(document.documentElement).not.toHaveClass('calm-motion')
    savePrefs({ calmMotion: true })
    expect(loadPrefs()).toEqual({ largeText: true, calmMotion: true })
    expect(document.documentElement).toHaveClass('calm-motion')
  })

  it('recovers from broken saved data', () => {
    localStorage.setItem('deskbloom-prefs', '{oops')
    expect(loadPrefs()).toEqual({ largeText: false, calmMotion: false })
    applyPrefs()
    expect(document.documentElement).not.toHaveClass('large-text')
  })
})
