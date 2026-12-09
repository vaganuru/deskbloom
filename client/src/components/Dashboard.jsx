import { useEffect, useRef, useState } from 'react'
import Minion from './Minion.jsx'
import GrowthBar from './GrowthBar.jsx'
import TaskCard from './TaskCard.jsx'
import SkipPanel from './SkipPanel.jsx'
import Celebration from './Celebration.jsx'
import WeekStrip from './WeekStrip.jsx'
import Settings from './Settings.jsx'
import { api } from '../lib/api.js'
import { playCelebration, playDone, playLevelUp } from '../lib/audio.js'
import { askNotificationPermission, notificationPermission, scheduleAt, showNotification } from '../lib/notifications.js'
import { dayLabel, nextWorkdayAt } from '../lib/time.js'
import { describeReminders, reminderSchedule } from '../lib/reminders.js'
import { calendarConfigured, connectCalendar, fetchTodaysMeetings, savedToken } from '../lib/googleCalendar.js'

const ANIMATION_MS = 2400

export default function Dashboard({ dashboard, catalog, onChange, onReset }) {
  const { profile, habit, minion, today, history } = dashboard
  const [animation, setAnimation] = useState('idle')
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState(null)
  const [skipCheckIn, setSkipCheckIn] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [error, setError] = useState(null)
  const [snoozeUntil, setSnoozeUntil] = useState(null)
  const animTimer = useRef(null)
  const [meetings, setMeetings] = useState([])
  const [calendarConnected, setCalendarConnected] = useState(() => Boolean(savedToken()))
  const afterMeetings = profile.reminder_mode === 'after_meetings'

  const companion = profile.companion_name
  const greeting = profile.name ? `Hi ${profile.name}!` : 'Hi there!'
  const reminderDay = dayLabel(nextWorkdayAt(profile.reminder_time, profile.workdays))
  const remindText = `Time for ${habit.title.toLowerCase()} (${habit.duration_minutes} min). ${habit.instruction}`

  function animate(name) {
    setAnimation(name)
    clearTimeout(animTimer.current)
    animTimer.current = setTimeout(() => setAnimation('idle'), ANIMATION_MS)
  }
  useEffect(() => () => clearTimeout(animTimer.current), [])

  function remind(source) {
    setNudge(source)
    animate('nudge')
    showNotification(`${companion} says: time for your habit!`, remindText)
  }

  // "Remind me on my next workday" after a skipped day.
  useEffect(() => {
    if (!habit.remind_at) return undefined
    return scheduleAt(new Date(habit.remind_at), async () => {
      remind('tomorrow')
      onChange(await api.cancelReminder())
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habit.remind_at])

  // After-meetings mode: read today's meetings from Google Calendar (in the browser only).
  useEffect(() => {
    if (!afterMeetings || !calendarConnected) {
      setMeetings([])
      return undefined
    }
    let cancelled = false
    fetchTodaysMeetings(savedToken())
      .then((list) => !cancelled && setMeetings(list))
      .catch((e) => {
        if (cancelled) return
        setCalendarConnected(false)
        setError(e.message)
      })
    return () => {
      cancelled = true
    }
  }, [afterMeetings, calendarConnected])

  // Today's reminders (once a day, 3 times, every N minutes, or after meetings), on workdays,
  // inside working hours, and only until the user has checked in (DISCO-22).
  const schedule = today.workday && !today.checked_in ? reminderSchedule(profile, new Date(), meetings) : []
  const scheduleKey = schedule.map((d) => d.getTime()).join(',')
  useEffect(() => {
    const cancels = schedule.map((when) => scheduleAt(when, () => remind('scheduled')))
    return () => cancels.forEach((cancel) => cancel())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey])

  async function handleConnectCalendar() {
    try {
      await connectCalendar()
      setCalendarConnected(true)
    } catch (e) {
      setError(e.message)
    }
  }

  // Snooze: the reminder comes back after snooze_minutes (DISCO-30).
  useEffect(() => {
    if (!snoozeUntil) return undefined
    return scheduleAt(snoozeUntil, () => {
      setSnoozeUntil(null)
      remind('snooze')
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snoozeUntil])

  async function run(action) {
    setBusy(true)
    setError(null)
    try {
      return await action()
    } catch (e) {
      setError(e.message)
      return null
    } finally {
      setBusy(false)
    }
  }

  async function handleDone() {
    const result = await run(() => api.checkIn('done'))
    if (!result) return
    setNudge(null)
    setSkipCheckIn(null)
    if (result.reached_max) {
      playCelebration()
      setCelebrate(true)
      animate('dance')
    } else if (result.leveled_up) {
      playLevelUp()
      animate('levelup')
    } else {
      if (profile.music_enabled) playDone()
      animate('dance')
    }
    onChange(result)
  }

  async function handleSkip() {
    const result = await run(() => api.checkIn('skipped'))
    if (!result) return
    setNudge(null)
    setSkipCheckIn(result.check_in)
    animate('hug')
    onChange(result)
  }

  function handleSnooze() {
    setNudge(null)
    setSnoozeUntil(new Date(Date.now() + profile.snooze_minutes * 60_000))
  }

  async function handleRemindTomorrow() {
    await askNotificationPermission()
    const result = await run(() => api.remindAt(nextWorkdayAt(profile.reminder_time, profile.workdays).toISOString()))
    if (result) onChange(result)
  }

  async function handleGrowAgain() {
    const result = await run(() => api.harvest())
    setCelebrate(false)
    if (result) onChange(result)
  }

  if (showSettings) {
    return (
      <Settings
        dashboard={dashboard}
        catalog={catalog}
        onClose={() => setShowSettings(false)}
        onSaveProfile={async (p) => {
          const r = await run(() => api.updateProfile(p))
          if (r) onChange(r)
        }}
        onSaveHabit={async (h) => {
          const r = await run(() => api.updateHabit(h))
          if (r) onChange(r)
        }}
        onReset={onReset}
      />
    )
  }

  return (
    <main className="dashboard">
      <header className="topbar">
        <span>{greeting}</span>
        <button className="btn btn--ghost" onClick={() => setShowSettings(true)} aria-label="Open settings">⚙️ Settings</button>
      </header>

      {nudge && (
        <div className="nudge" role="alert">
          <strong>{companion} holds up a note:</strong> {remindText}
        </div>
      )}
      {snoozeUntil && (
        <p className="muted" role="status">
          Snoozed. I'll remind you again at {snoozeUntil.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {today.workday && !today.checked_in && (
        <p className="muted reminders" role="note">
          🔔 Reminders {describeReminders(profile)}
          {schedule.length > 0
            ? ` · next at ${schedule[0].toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
            : ' · no more reminders today'}
        </p>
      )}
      {afterMeetings && !calendarConnected && (
        <div className="card calendar-prompt">
          {calendarConfigured() ? (
            <>
              <span>Connect Google Calendar so I can remind you after your meetings.</span>
              <button className="btn btn--primary" onClick={handleConnectCalendar}>📅 Connect Google Calendar</button>
            </>
          ) : (
            <span className="muted">Google Calendar isn't set up for this app yet, so I'll remind you at {profile.reminder_time} instead.</span>
          )}
        </div>
      )}
      {afterMeetings && calendarConnected && (
        <p className="muted">📅 Google Calendar connected · {meetings.length} {meetings.length === 1 ? 'meeting' : 'meetings'} today</p>
      )}

      <section className="card companion">
        <Minion stage={minion.stage} animation={animation} size={220} />
        <GrowthBar minion={minion} />
        {habit.minions_grown > 0 && <p className="muted">🏆 Minions grown: {habit.minions_grown}</p>}
        {minion.max && !celebrate && (
          <button className="btn btn--primary" onClick={() => setCelebrate(true)}>🎉 Celebrate again</button>
        )}
      </section>

      <TaskCard
        habit={habit}
        today={today}
        musicEnabled={profile.music_enabled}
        busy={busy}
        onDone={handleDone}
        onSnooze={handleSnooze}
        onSkip={handleSkip}
      />

      {skipCheckIn && (
        <SkipPanel
          reminderTime={profile.reminder_time}
          reminderDay={reminderDay}
          reminderSet={Boolean(habit.remind_at)}
          permission={notificationPermission()}
          onSaveNote={(note) => run(() => api.addNote(skipCheckIn.id, note))}
          onRemindTomorrow={handleRemindTomorrow}
          onClose={() => setSkipCheckIn(null)}
        />
      )}
      {!skipCheckIn && habit.remind_at && (
        <p className="muted">🔔 Reminder set for {new Date(habit.remind_at).toLocaleString([], { weekday: 'long', hour: '2-digit', minute: '2-digit' })}.</p>
      )}

      <WeekStrip history={history} />

      {celebrate && (
        <Celebration
          companionName={companion}
          minionsGrown={habit.minions_grown}
          onGrowAgain={handleGrowAgain}
          onClose={() => setCelebrate(false)}
        />
      )}
    </main>
  )
}
