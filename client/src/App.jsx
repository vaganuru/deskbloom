import { useCallback, useEffect, useState } from 'react'
import Onboarding from './components/Onboarding.jsx'
import Dashboard from './components/Dashboard.jsx'
import Minion from './components/Minion.jsx'
import { api, clearToken, getToken, setToken } from './lib/api.js'
import { APP_NAME } from './lib/constants.js'
import { t } from './lib/i18n.js'
import { BrandMark } from './components/Icons.jsx'
import CornerPip from './components/CornerPip.jsx'
import { announceChange, isCornerView, onChange } from './lib/desktop.js'
import { now } from './lib/clock.js'
import { forgetPauses } from './lib/pauses.js'
import { isoDate } from './engine/dates.js'
import { leaveTestMode } from './engine/leaveTestMode.js'

const NEW_DAY_CHECK_MS = 30_000

export default function App() {
  // The desktop app's little corner window shows only Pip.
  if (isCornerView()) return <CornerPip />
  return <FullApp />
}

function FullApp() {
  const [catalog, setCatalog] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setCatalog(await api.catalog())
      if (getToken()) {
        try {
          setDashboard(await api.dashboard())
        } catch (e) {
          if (e.status === 401) clearToken()
          else throw e
        }
      }
      setError(null)
    } catch (e) {
      setError(e.message || t('Pip could not wake up. Please try again.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // The saved data again, without the loading screen.
  const refresh = useCallback(async () => {
    try {
      setDashboard(getToken() ? await api.dashboard() : null)
    } catch (e) {
      if (e.status === 401) setDashboard(null)
    }
  }, [])

  // DeskBloom may also be open in another tab: follow what happens there.
  useEffect(() => onChange(refresh), [refresh])

  // Left open overnight: start the new day by itself, with a new seed and new reminders.
  const shownDate = dashboard?.today.date
  useEffect(() => {
    if (!shownDate) return undefined
    const check = () => {
      if (isoDate(now()) !== shownDate) refresh()
    }
    const id = setInterval(check, NEW_DAY_CHECK_MS)
    window.addEventListener('focus', check)
    return () => {
      clearInterval(id)
      window.removeEventListener('focus', check)
    }
  }, [shownDate, refresh])

  async function finishOnboarding(profile, habit) {
    try {
      const result = await api.createProfile(profile, habit)
      setToken(result.device_token)
      setDashboard(result)
      setError(null)
      announceChange()
    } catch (e) {
      setError(e.message)
    }
  }

  async function reset() {
    await api.deleteProfile()
    clearToken()
    forgetPauses()
    setDashboard(null)
    announceChange()
  }

  // Everything changed at once, maybe the language too: start again from the saved data.
  async function restored() {
    leaveTestMode({ restored: true })
    await load()
    announceChange()
  }

  return (
    <div className="app">
      <h1 className="brand">
        <BrandMark />
        {APP_NAME}
      </h1>
      {loading && (
        <div className="center" role="status">
          <Minion stage="seed" animation="idle" size={120} />
          <p>{t('Waking up Pip…')}</p>
        </div>
      )}
      {!loading && !catalog && (
        <div className="card center">
          <p className="error" role="alert">{error}</p>
          <button className="btn" onClick={load}>{t('Try again')}</button>
        </div>
      )}
      {!loading && catalog && !dashboard && <Onboarding catalog={catalog} onFinish={finishOnboarding} onRestored={restored} error={error} />}
      {!loading && catalog && dashboard && (
        <Dashboard dashboard={dashboard} catalog={catalog} onChange={(d) => {
            setDashboard((prev) => ({ ...prev, ...d }))
            announceChange()
          }} onReset={reset} onRestored={restored} />
      )}
    </div>
  )
}
