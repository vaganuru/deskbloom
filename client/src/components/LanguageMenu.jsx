import { useEffect, useRef, useState } from 'react'
import { GlobeIcon } from './Icons.jsx'
import { LANGUAGES, getLanguage, setLanguage, t } from '../lib/i18n.js'

const reloadPage = () => window.location.reload()

// The 🌐 button in the top bar: pick a language, and the whole app switches to it.
export default function LanguageMenu({ onChange = reloadPage }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)
  const current = getLanguage()

  // Close on a click outside or on Escape.
  useEffect(() => {
    if (!open) return undefined
    const outside = (e) => !box.current?.contains(e.target) && setOpen(false)
    const escape = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('mousedown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [open])

  function pick(code) {
    setOpen(false)
    if (code === current) return
    setLanguage(code)
    onChange(code)
  }

  return (
    <div className="lang" ref={box}>
      <button
        className="icon-btn icon-btn--wide"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('Language')}
        title={t('Language')}
      >
        <GlobeIcon />
        <span className="lang__code">{current.toUpperCase()}</span>
      </button>
      {open && (
        <ul className="lang__menu" role="menu" aria-label={t('Language')}>
          {LANGUAGES.map((l) => (
            <li key={l.code} role="none">
              <button
                role="menuitemradio"
                aria-checked={l.code === current}
                className={`lang__item ${l.code === current ? 'lang__item--on' : ''}`}
                onClick={() => pick(l.code)}
              >
                {l.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
