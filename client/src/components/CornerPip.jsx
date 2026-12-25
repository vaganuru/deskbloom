import { useEffect, useRef, useState } from 'react'
import Minion from './Minion.jsx'
import { api, getToken } from '../lib/api.js'
import { playChime } from '../lib/audio.js'
import { desktop, onChange } from '../lib/desktop.js'
import { t } from '../lib/i18n.js'
import { showNotification } from '../lib/notifications.js'
import { now } from '../lib/clock.js'
import { openedAt } from '../lib/opened.js'
import { FOCUS_KEY, SNOOZE_KEY, savedUntil, snoozeDue } from '../lib/pauses.js'
import { reminderSchedule, scheduleReminders } from '../lib/reminders.js'

const REFRESH_MS = 60_000

// Pip in the corner of the desktop: shows today's growth, waves when a break is due,
// and opens the full app when clicked. Only used by the DeskBloom desktop app.
export default function CornerPip() {
  const [dashboard, setDashboard] = useState(null)
  const [missing, setMissing] = useState(!getToken())
  const [due, setDue] = useState(false)
  const loading = useRef(false)

  async function refresh() {
    if (!getToken()) {
      setMissing(true)
      setDashboard(null)
      return
    }
    if (loading.current) return
    loading.current = true
    try {
      setDashboard(await api.dashboard())
      setMissing(false)
    } catch (e) {
      if (e.status === 401) {
        setMissing(true)
        setDashboard(null)
      }
    } finally {
      loading.current = false
    }
  }

  // Load now, every minute, and whenever the main window changes something.
  useEffect(() => {
    refresh()
    const id = setInterval(refresh, REFRESH_MS)
    const stop = onChange(refresh)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(id)
      stop()
      window.removeEventListener('focus', refresh)
    }
  }, [])

  const profile = dashboard?.profile
  const today = dashboard?.today
  const habit = dashboard?.habit
  const dayOpen = Boolean(today && today.workday && !today.complete && !today.skipped)
  const nextBreakAt = today?.next_break_at ? new Date(today.next_break_at) : null
  const snooze = savedUntil(SNOOZE_KEY)
  const focus = savedUntil(FOCUS_KEY)
  // Pip stops waving once the reminder is answered: a break, "Not today", a snooze or focus mode.
  // Other changes in the main window, such as a reminder shown there too, are no answer.
  useEffect(() => setDue(false), [today?.date, today?.done_count, today?.skipped])
  const paused = snooze > now() || focus > now()
  useEffect(() => {
    if (paused) setDue(false)
  }, [paused])
  const schedule = dayOpen
    ? reminderSchedule(profile, now(), [], nextBreakAt, openedAt()).filter((w) => (!snooze || w > snooze) && (!focus || w >= focus))
    : []
  // The main window leaves the system reminder at the end of a snooze to Pip as well.
  const snoozeEnds = snoozeDue(snooze, focus)
  if (dayOpen && snoozeEnds > now() && !schedule.some((w) => w.getTime() === snoozeEnds.getTime())) schedule.push(snoozeEnds)
  const key = schedule.map((d) => d.getTime()).join(',')

  // The desktop's reminders: a wave from Pip, a system notification and (if on) a soft chime.
  useEffect(() => {
    return scheduleReminders(schedule, () => {
      setDue(true)
      if (profile.sounds_enabled) playChime()
      showNotification(
        t("It's time to {habit}!", { habit: habit.title.toLowerCase() }),
        t('Time for {habit} ({n} min). {instruction}', { habit: habit.title.toLowerCase(), n: habit.duration_minutes, instruction: habit.instruction }),
        { silent: !profile.sounds_enabled },
      )
      refresh()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const openMain = () => {
    setDue(false)
    desktop()?.openMain()
  }
  const showMenu = (e) => {
    e.preventDefault()
    desktop()?.showMenu()
  }

  let bubble = null
  if (missing) bubble = t('Open DeskBloom to plant your seed 🌱')
  else if (due && habit) bubble = t("It's time to {habit}!", { habit: habit.title.toLowerCase() })

  const minion = dashboard?.minion
  return (
    <main className="corner" onContextMenu={showMenu}>
      <div className="corner__grip" title={t('Drag to move')} aria-hidden="true" />
      {bubble && (
        <p className="bubble corner__bubble" role="status">
          {bubble}
        </p>
      )}
      {/* Small Pip fills the drawing, so the button starts below the grip and never covers it. */}
      <button className="corner__pip" style={{ marginTop: 0 }} onClick={openMain} aria-label={t('Open DeskBloom')}>
        <Minion stage={minion?.stage || 'seed'} animation={due ? 'nudge' : 'idle'} mood={due ? 'surprised' : undefined} size={110} />
      </button>
      {minion && today?.workday && (
        <p className="corner__count">
          {minion.max ? '👑' : '🌱'} {minion.done}/{minion.goal}
        </p>
      )}
    </main>
  )
}
