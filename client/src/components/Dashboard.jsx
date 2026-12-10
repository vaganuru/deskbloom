import { useEffect, useRef, useState } from 'react'
import Minion from './Minion.jsx'
import GrowthBar from './GrowthBar.jsx'
import TaskCard from './TaskCard.jsx'
import SkipPanel from './SkipPanel.jsx'
import Celebration from './Celebration.jsx'
import WeekStrip from './WeekStrip.jsx'
import Settings from './Settings.jsx'
import Reports from './Reports.jsx'
import Orchard from './Orchard.jsx'
import { api } from '../lib/api.js'
import { playBoop, playCelebration, playChime, playGrow, playLevelUp } from '../lib/audio.js'
import { activityText, breathPhase, pickLine, pipLines } from '../lib/pip.js'
import { askNotificationPermission, notificationPermission, scheduleAt, showNotification } from '../lib/notifications.js'
import { dayLabel, nextWorkdayAt } from '../lib/time.js'
import { isSimulated, now } from '../lib/clock.js'
import TestPanel, { describeTime } from './TestPanel.jsx'
import { describeReminders, reminderSchedule } from '../lib/reminders.js'
import { calendarConfigured, connectCalendar, fetchTodaysMeetings, savedToken } from '../lib/googleCalendar.js'

const ANIMATION_MS = 2400
const BUBBLE_MS = 3500
const SNOOZE_KEY = 'mindful-minion-snooze-until'

// A snooze survives a page reload, as long as it is still ahead.
function savedSnooze() {
  const saved = localStorage.getItem(SNOOZE_KEY)
  const until = saved ? new Date(saved) : null
  return until && until > now() ? until : null
}
const clock = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

export default function Dashboard({ dashboard, catalog, onChange, onReset }) {
  // testMode comes from the server: true in development, off in production unless enabled.
  const { profile, habit, minion, today, history } = dashboard
  const [view, setView] = useState('home')
  const [animation, setAnimation] = useState('idle')
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState(null)
  const [skipCheckIn, setSkipCheckIn] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [error, setError] = useState(null)
  const [snoozeUntil, setSnoozeUntilState] = useState(savedSnooze)
  const [meetings, setMeetings] = useState([])
  const [calendarConnected, setCalendarConnected] = useState(() => Boolean(savedToken()))
  const [doingBreak, setDoingBreak] = useState(false)
  const [breathSeconds, setBreathSeconds] = useState(0)
  const [bubble, setBubble] = useState(null)
  const animTimer = useRef(null)
  const bubbleTimer = useRef(null)

  const companion = profile.companion_name
  const greeting = profile.name ? `Hi ${profile.name}!` : 'Hi there!'
  const firstSlot = profile.reminder_slots[0] || profile.work_start
  const reminderDay = dayLabel(nextWorkdayAt(firstSlot, profile.workdays, now()), now())
  const remindText = `Time for ${habit.title.toLowerCase()} (${habit.duration_minutes} min). ${habit.instruction}`
  const sounds = profile.sounds_enabled
  const dayOpen = today.workday && !today.complete && !today.skipped

  function setSnoozeUntil(until) {
    if (until) localStorage.setItem(SNOOZE_KEY, until.toISOString())
    else localStorage.removeItem(SNOOZE_KEY)
    setSnoozeUntilState(until)
  }

  function animate(name) {
    setAnimation(name)
    clearTimeout(animTimer.current)
    animTimer.current = setTimeout(() => setAnimation('idle'), ANIMATION_MS)
  }
  useEffect(
    () => () => {
      clearTimeout(animTimer.current)
      clearTimeout(bubbleTimer.current)
    },
    [],
  )

  // Pip does the break with you while the timer runs. For deep breathing, Pip counts the breaths.
  const activity = doingBreak ? habit.kind : null
  const breathing = activity === 'breathe'
  useEffect(() => {
    if (!breathing) return undefined
    setBreathSeconds(0)
    const id = setInterval(() => setBreathSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [breathing])

  // Pip's face follows the moment: surprised when tapped, proud after a break,
  // cosy on a rest day, and a little sleepy late in the afternoon.
  function pipMood() {
    if (animation === 'wiggle') return 'surprised'
    if (['dance', 'levelup'].includes(animation)) return 'proud'
    if (animation === 'hug' || !today.workday || today.skipped) return 'rest'
    if (dayOpen && animation === 'idle' && now().getHours() >= 16) return 'sleepy'
    return undefined
  }

  // Tap Pip: a wiggle, a "boop" and a little line that fits the moment.
  function tapPip() {
    const lines = pipLines({ stage: minion.stage, kind: habit.kind, hour: now().getHours() })
    setBubble((previous) => pickLine(lines, previous))
    clearTimeout(bubbleTimer.current)
    bubbleTimer.current = setTimeout(() => setBubble(null), BUBBLE_MS)
    if (sounds) playBoop()
    if (!activity) animate('wiggle')
  }

  // A nudge in the app, a browser notification, and a soft "ding" unless sounds are muted.
  function remind() {
    setNudge(true)
    animate('nudge')
    if (sounds) playChime()
    showNotification(`It's time to ${habit.title.toLowerCase()}!`, remindText, { silent: !sounds })
  }

  // "Remind me on my next workday" after a skipped day.
  useEffect(() => {
    if (!habit.remind_at) return undefined
    return scheduleAt(
      new Date(habit.remind_at),
      async () => {
        remind()
        onChange(await api.cancelReminder())
      },
      now().getTime(),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habit.remind_at])

  // Optional: also remind after meetings, using Google Calendar (read in the browser only).
  const afterMeetings = profile.remind_after_meetings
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

  // Every 45/60/90 minutes during working hours, until today's minion is fully grown (DISCO-22).
  // After an "I did it", the next reminder comes when the next break opens, not before.
  const nextBreakAt = today.next_break_at ? new Date(today.next_break_at) : null
  // While snoozed, the regular reminders wait too: the snooze brings the next one.
  const schedule = dayOpen
    ? reminderSchedule(profile, now(), meetings, nextBreakAt).filter((t) => !snoozeUntil || t > snoozeUntil)
    : []
  const scheduleKey = schedule.map((d) => d.getTime()).join(',')
  useEffect(() => {
    const cancels = schedule.map((when) =>
      scheduleAt(
        when,
        () => {
          remind()
          // The next break just opened: refresh so "I did it" unlocks.
          if (nextBreakAt && when.getTime() === nextBreakAt.getTime()) api.dashboard().then(onChange, () => {})
        },
        now().getTime(),
      ),
    )
    return () => cancels.forEach((cancel) => cancel())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheduleKey])

  // Snooze: the reminder comes back after snooze_minutes (DISCO-30).
  useEffect(() => {
    if (!snoozeUntil) return undefined
    if (!dayOpen) {
      setSnoozeUntil(null)
      return undefined
    }
    return scheduleAt(
      snoozeUntil,
      () => {
        setSnoozeUntil(null)
        remind()
      },
      now().getTime(),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snoozeUntil, dayOpen])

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

  async function handleConnectCalendar() {
    try {
      await connectCalendar()
      setCalendarConnected(true)
    } catch (e) {
      setError(e.message)
    }
  }

  // Each "I did it" grows Pip one step with a small "ting"; a new stage gets a fanfare,
  // and the last break of the day gets the celebration ringtone. All can be muted.
  async function handleDone() {
    const result = await run(() => api.checkIn('done'))
    if (!result) return
    setNudge(null)
    setSkipCheckIn(null)
    setSnoozeUntil(null)
    if (result.reached_max) {
      if (sounds) playCelebration()
      setCelebrate(true)
      animate('dance')
    } else if (result.leveled_up) {
      if (sounds) playLevelUp()
      animate('levelup')
    } else {
      if (sounds) playGrow()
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

  // In test mode, a quick test wait (1, 2 or 5 min) also shortens the snooze.
  const snoozeMinutes = profile.test_wait_minutes || profile.snooze_minutes
  function handleSnooze() {
    setNudge(null)
    setSnoozeUntil(new Date(now().getTime() + snoozeMinutes * 60_000))
  }

  async function handleRemindTomorrow() {
    await askNotificationPermission()
    const result = await run(() => api.remindAt(nextWorkdayAt(firstSlot, profile.workdays, now()).toISOString()))
    if (result) onChange(result)
  }

  async function toggleSounds() {
    const result = await run(() => api.updateProfile({ sounds_enabled: !sounds }))
    if (result) onChange(result)
  }

  if (view === 'settings') {
    return (
      <Settings
        dashboard={dashboard}
        catalog={catalog}
        onClose={() => setView('home')}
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

  if (view === 'reports') return <Reports companionName={companion} onClose={() => setView('home')} />

  return (
    <main className="dashboard">
      <header className="topbar">
        <span>{greeting}</span>
        <span className="row">
          <button className="btn btn--ghost" onClick={toggleSounds} aria-pressed={!sounds} aria-label={sounds ? 'Mute sounds' : 'Turn sounds on'}>
            {sounds ? '🔊' : '🔇'}
          </button>
          <button className="btn btn--ghost" onClick={() => setView('reports')}>📊 Reports</button>
          <button className="btn btn--ghost" onClick={() => setView('settings')} aria-label="Open settings">⚙️ Settings</button>
        </span>
      </header>

      {isSimulated() && <p className="test-banner">🧪 Test mode: pretending it's {describeTime(now())}</p>}

      {nudge && (
        <div className="nudge" role="alert">
          <strong>{companion} holds up a note:</strong> {remindText}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {dayOpen && (
        <p className="muted reminders" role="note">
          🔔 Reminders {describeReminders(profile)}
          {snoozeUntil
            ? ` · snoozed until ${clock(snoozeUntil)}`
            : schedule.length > 0
              ? ` · next at ${clock(schedule[0])}`
              : ' · no more reminders today'}
        </p>
      )}
      {afterMeetings && !calendarConnected && (
        <div className="card calendar-prompt">
          {calendarConfigured() ? (
            <>
              <span>Connect Google Calendar so I can also remind you after your meetings.</span>
              <button className="btn btn--primary" onClick={handleConnectCalendar}>📅 Connect Google Calendar</button>
            </>
          ) : (
            <span className="muted">Google Calendar isn't set up for this app yet, so I'll stick to your regular reminders.</span>
          )}
        </div>
      )}
      {afterMeetings && calendarConnected && (
        <p className="muted">📅 Google Calendar connected · {meetings.length} {meetings.length === 1 ? 'meeting' : 'meetings'} today</p>
      )}

      <section className="card companion">
        <button className="pip-tap" onClick={tapPip} aria-label={`Say hi to ${companion}`}>
          <Minion stage={minion.stage} animation={animation} activity={activity} mood={pipMood()} size={220} />
        </button>
        {bubble && (
          <p className="bubble pip-bubble" role="status">
            {bubble}
          </p>
        )}
        {activity && (
          <p className="pip-coach" role="status">
            {activityText(activity, companion)}
            {breathing && <strong className="pip-coach__breath"> {breathPhase(breathSeconds)}</strong>}
          </p>
        )}
        <GrowthBar minion={minion} />
        {habit.minions_grown > 0 && <p className="muted">🏆 Fully grown days: {habit.minions_grown}</p>}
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
        snoozedUntil={snoozeUntil}
        onCancelSnooze={() => setSnoozeUntil(null)}
        onSkip={handleSkip}
        onTimerChange={setDoingBreak}
      />

      {skipCheckIn && (
        <SkipPanel
          reminderTime={firstSlot}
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

      <Orchard orchard={dashboard.orchard} companionName={companion} />

      {catalog.test_mode && <TestPanel profile={profile} workStart={profile.work_start} workdays={profile.workdays} onChange={onChange} />}

      {celebrate && (
        <Celebration companionName={companion} minionsGrown={habit.minions_grown} onClose={() => setCelebrate(false)} />
      )}
    </main>
  )
}
