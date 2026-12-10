// DeskBloom in English (the default), German, French, Italian, Spanish, Hindi and Telugu.
// The English text is the key: t('Next') shows "Next" in English and its translation
// in other languages, and falls back to English when a translation is missing.
import hi from '../locales/hi.json'
import te from '../locales/te.json'
import es from '../locales/es.json'
import de from '../locales/de.json'
import fr from '../locales/fr.json'
import it from '../locales/it.json'

const KEY = 'deskbloom-language'
const DICTS = { de, fr, it, es, hi, te }

export const LANGUAGES = [
  { code: 'en', name: 'English' },
  { code: 'de', name: 'Deutsch (German)' },
  { code: 'fr', name: 'Français (French)' },
  { code: 'it', name: 'Italiano (Italian)' },
  { code: 'es', name: 'Español (Spanish)' },
  { code: 'hi', name: 'हिन्दी (Hindi)' },
  { code: 'te', name: 'తెలుగు (Telugu)' },
]
const known = (code) => LANGUAGES.some((l) => l.code === code)

// English by default; the language picked in Settings is remembered on this device.
export function detectLanguage() {
  const saved = localStorage.getItem(KEY)
  return known(saved) ? saved : 'en'
}

let current = detectLanguage()
document.documentElement.lang = current

export const getLanguage = () => current

export function setLanguage(code) {
  current = known(code) ? code : 'en'
  localStorage.setItem(KEY, current)
  document.documentElement.lang = current
  return current
}

// t('Hi {name}!', { name: 'Asha' })
export function t(text, vars = {}) {
  const template = DICTS[current]?.[text] || text
  return template.replace(/\{(\w+)\}/g, (match, key) => (key in vars ? String(vars[key]) : match))
}

// plural(3, '{n} break', '{n} breaks') -> "3 breaks"
export const plural = (n, one, many, vars = {}) => t(n === 1 ? one : many, { n, ...vars })

// Marks text that is translated later, where it is shown (for the word lists).
export const mark = (text) => text
