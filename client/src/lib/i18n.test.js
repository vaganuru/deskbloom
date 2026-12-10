import { LANGUAGES, detectLanguage, getLanguage, mark, plural, setLanguage, t } from './i18n.js'

describe('languages', () => {
  afterEach(() => {
    setLanguage('en')
    localStorage.removeItem('deskbloom-language')
  })

  it('offers seven languages, English first', () => {
    expect(LANGUAGES.map((l) => l.code)).toEqual(['en', 'de', 'fr', 'it', 'es', 'hi', 'te'])
  })

  it('starts in English, whatever the browser says', () => {
    localStorage.removeItem('deskbloom-language')
    expect(detectLanguage()).toBe('en')
    expect(t('Next')).toBe('Next')
  })

  it('switches language, remembers it, and fills in placeholders', () => {
    setLanguage('de')
    expect(getLanguage()).toBe('de')
    expect(detectLanguage()).toBe('de')
    expect(document.documentElement.lang).toBe('de')
    expect(t('Hi {name}!', { name: 'Asha' })).toBe('Hallo Asha!')
    setLanguage('fr')
    expect(plural(2, '{n} break', '{n} breaks')).toBe('2 pauses')
    setLanguage('it')
    expect(plural(1, '{n} break', '{n} breaks')).toBe('1 pausa')
    setLanguage('te')
    expect(t('Next')).toBe('తదుపరి')
  })

  it('falls back to English for unknown languages and texts', () => {
    expect(setLanguage('xx')).toBe('en')
    setLanguage('hi')
    expect(t('Not translated yet')).toBe('Not translated yet')
    expect(t('Hi {name}!')).toBe('नमस्ते {name}!')
    expect(mark('Same')).toBe('Same')
  })
})
