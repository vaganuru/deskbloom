import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'
import { applyPrefs } from './lib/prefs.js'

applyPrefs()
if (new URLSearchParams(window.location.search).get('view') === 'corner') document.documentElement.classList.add('corner-mode')

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Installable app: a home-screen icon on phones and computers (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}
