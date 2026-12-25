import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import '@fontsource-variable/figtree'
import './styles.css'
import { leaveTestMode } from './engine/leaveTestMode.js'
import { applyPrefs } from './lib/prefs.js'

applyPrefs()
leaveTestMode()
if (new URLSearchParams(window.location.search).get('view') === 'corner') document.documentElement.classList.add('corner-mode')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Installable app: a home-screen icon on phones and computers (production websites only;
// the desktop app carries its own files).
if (import.meta.env.PROD && 'serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {}))
}
