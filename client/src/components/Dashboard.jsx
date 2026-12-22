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
import LanguageMenu from './LanguageMenu.jsx'
import { BellIcon, CalendarIcon, ChartIcon, FocusIcon, GearIcon, SoundOffIcon, SoundOnIcon, TrophyIcon } from './Icons.jsx'
import { api } from '../lib/api.js'
import { playBoop, playCelebration, playChime, playGrow, playLevelUp } from '../lib/audio.js'
import { activityText, breathPhase, pickLine, pipLines } from '../lib/pip.js'
import { askNotificationPermission, notificationPermission, scheduleAt, showNotification } from '../lib/notifications.js'
import { dayLabel, nextWorkdayAt } from '../lib/time.js'
import { isSimulated, now, useRealTime as stopPretending } from '../lib/clock.js'
import { noteOpened, openedAt } from '../lib/opened.js'
import TestPanel, { describeTime } from './TestPanel.jsx'
import { FOCUS_KEY, SNOOZE_KEY, savedUntil, snoozeDue } from '../lib/pauses.js'
import { describeReminders, reminderSchedule, scheduleReminders } from '../lib/reminders.js'
import { calendarAvailable, connectCalendar, fetchTodaysMeetings, savedToken } from '../lib/googleCalendar.js'
import { getLanguage, plural, t } from '../lib/i18n.js'
import { announceChange, desktop } from '../lib/desktop.js'

const ANIMATION_MS = 2400
const BUBBLE_MS = 3500
export const FOCUS_MINUTES = [30, 60, 120]

// A snooze or a focus pause survives a page reload, as long as it is still ahead.
function stillAhead(key) {
  const until = savedUntil(key)
  return until && until > now() ? until : null
}
const savedSnooze = () => stillAhead(SNOOZE_KEY)
const savedFocus = () => stillAhead(FOCUS_KEY)
const focusLabel = (m) => (m < 60 ? t('{n} min', { n: m }) : plural(m / 60, '{n} hour', '{n} hours'))
const clock = (d) => d.toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit' })

export default function Dashboard({ dashboard, catalog, onChange, onReset, onRestored }) {
  // testMode comes from the engine: true in development and tester builds, off in release builds.
  const { profile, habit, minion, today, history } = dashboard
  const [view, setView] = useState('home')
  const [animation, setAnimation] = useState('idle')
  const [busy, setBusy] = useState(false)
  const [nudge, setNudge] = useState(null)
  const [skipCheckIn, setSkipCheckIn] = useState(null)
  const [celebrate, setCelebrate] = useState(false)
  const [error, setError] = useState(null)
  const [snoozeUntil, setSnoozeUntilState] = useState(savedSnooze)
  const [focusUntil, setFocusUntilState] = useState(savedFocus)
  const [focusPicker, setFocusPicker] = useState(false)
  const [meetings, setMeetings] = useState([])
  const [calendarConnected, setCalendarConnected] = useState(() => Boolean(savedToken()))
  const [doingBreak, setDoingBreak] = useState(false)
  const [breathSeconds, setBreathSeconds] = useState(0)
  const [bubble, setBubble] = useState(null)
  const animTimer = useRef(null)
  const bubbleTimer = useRef(null)

  const companion = profile.companion_name
  const greeting = profile.name ? t('Hi {name}!', { name: profile.name }) : t('Hi there!')
  const firstSlot = profile.reminder_slots[0] || profile.work_start
  const reminderDay = dayLabel(nextWorkdayAt(firstSlot, profile.workdays, now()), now())
  const remindText = t('Time for {habit} ({n} min). {instruction}', { habit: habit.title.toLowerCase(), n: habit.duration_minutes, instruction: habit.instruction })
  const sounds = profile.sounds_enabled
  const dayOpen = today.workday && !today.complete && !today.skipped

  function setSnoozeUntil(until) {
    if (until) localStorage.setItem(SNOOZE_KEY, until.toISOString())
    else localStorage.removeItem(SNOOZE_KEY)
    setSnoozeUntilState(until)
    announceChange()
  }

  // Focus mode: no reminders for a while (a meeting, deep work). Breaks can still be taken.
  function setFocusUntil(until) {
    if (until) localStorage.setItem(FOCUS_KEY, until.toISOString())
    else localStorage.removeItem(FOCUS_KEY)
    setFocusUntilState(until)
    announceChange()
    setFocusPicker(false)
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

  // A new day started while the app was open: yesterday's messages go away.
  const shownDate = useRef(today.date)
  useEffect(() => {
    if (shownDate.current === today.date) return
    shownDate.current = today.date
    setNudge(null)
    setSkipCheckIn(null)
    setCelebrate(false)
  }, [today.date])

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
    // In the desktop app the corner Pip sends the system reminder and chime, so they don't come twice.
    if (desktop()) return
    if (sounds) playChime()
    showNotification(t("It's time to {habit}!", { habit: habit.title.toLowerCase() }), remindText, { silent: !sounds })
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
  const afterMeetings = profile.remind_after_meetings && calendarAvailable()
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

  // Opened after working hours, with no break yet today: reminders start from now. Only the
  // first look counts, so an app left running since the day stays quiet in the evening, and
  // so does a desktop window that is still hidden after starting with the computer.
  useEffect(() => {
    const opened = () => {
      window.removeEventListener('focus', opened)
      if (noteOpened(profile, today, now())) onChange({})
    }
    if (document.hasFocus()) opened()
    else window.addEventListener('focus', opened)
    return () => window.removeEventListener('focus', opened)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Every 45/60/90 minutes during working hours, until today's minion is fully grown (DISCO-22).
  // After an "I did it", the next reminder comes when the next break opens, not before.
  const nextBreakAt = today.next_break_at ? new Date(today.next_break_at) : null
  // While snoozed, the regular reminders wait too: the snooze brings the next one.
  const schedule = dayOpen
    ? reminderSchedule(profile, now(), meetings, nextBreakAt, openedAt()).filter(
        (t) => (!snoozeUntil || t > snoozeUntil) && (!focusUntil || t >= focusUntil),
      )
    : []
  const scheduleKey = schedule.map((d) => d.getTime()).join(',')
  useEffect(() => {
    return scheduleReminders(schedule, (when) => {
      remind()
      // The next break just opened: refresh so "I did it" unlocks.
      if (nextBreakAt && when.getTime() === nextBreakAt.getTime()) api.dashboard().then(onChange, () => {})
    })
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
      snoozeDue(snoozeUntil, focusUntil),
      () => {
        setSnoozeUntil(null)
        remind()
      },
      now().getTime(),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snoozeUntil, focusUntil, dayOpen])

  // When focus mode ends, the regular reminders come back.
  useEffect(() => {
    if (!focusUntil) return undefined
    return scheduleAt(focusUntil, () => setFocusUntil(null), now().getTime())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusUntil])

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

  // Leaves the pretend clock. A snooze or focus pause set on it would end at a pretend
  // time, so both go too, and reminders start from the real time.
  async function backToRealTime() {
    stopPretending()
    setSnoozeUntil(null)
    setFocusUntil(null)
    setNudge(null)
    const result = await run(() => api.dashboard())
    if (!result) return
    noteOpened(result.profile, result.today, now())
    onChange(result)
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
        onRestored={onRestored}
      />
    )
  }

  if (view === 'reports') return <Reports companionName={companion} onClose={() => setView('home')} />

  return (
    <main className="dashboard">
      <header className="topbar">
        <h2>{greeting}</h2>
        <nav className="topbar__actions" aria-label={t('Menu')}>
          <button
            className="icon-btn"
            onClick={toggleSounds}
            aria-pressed={!sounds}
            aria-label={sounds ? t('Mute sounds') : t('Turn sounds on')}
            title={sounds ? t('Mute sounds') : t('Turn sounds on')}
          >
            {sounds ? <SoundOnIcon /> : <SoundOffIcon />}
          </button>
          <LanguageMenu />
          <button className="icon-btn icon-btn--wide" onClick={() => setView('reports')} aria-label={t('Reports')} title={t('Reports')}>
            <ChartIcon />
            <span className="icon-btn__label" aria-hidden="true">{t('Reports')}</span>
          </button>
          <button className="icon-btn icon-btn--wide" onClick={() => setView('settings')} aria-label={t('Open settings')} title={t('Settings')}>
            <GearIcon />
            <span className="icon-btn__label" aria-hidden="true">{t('Settings')}</span>
          </button>
        </nav>
      </header>

      {isSimulated() && <p className="test-banner">Test mode: pretending it's {describeTime(now())}</p>}

      {isSimulated() && (
        <div className="test-clock">
          <span>This is not the real time. The next reminder and all other times here follow the pretend clock. It is really {describeTime(new Date())}.</span>
          <button className="btn btn--primary btn--small" disabled={busy} onClick={backToRealTime}>Go back to real time</button>
        </div>
      )}

      {nudge && (
        <div className="nudge" role="alert">
          <strong>{t('{name} holds up a note:', { name: companion })}</strong> {remindText}
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}

      {dayOpen && (
        <div className="statusbar">
          <p className="muted reminders" role="note">
            <BellIcon />
            <span>
              {t('Reminders {when}', { when: describeReminders({ ...profile, remind_after_meetings: afterMeetings }) })}
              {' · '}
              {focusUntil
                ? t('focus mode until {time}, reminders paused', { time: clock(focusUntil) })
                : snoozeUntil
                  ? t('snoozed until {time}', { time: clock(snoozeUntil) })
                  : schedule.length > 0
                    ? t('next at {time}', { time: clock(schedule[0]) })
                    : t('no more reminders today')}
            </span>
          </p>
          <div className="focus">
            {focusUntil ? (
              <button className="btn btn--ghost btn--small" onClick={() => setFocusUntil(null)}>{t('End focus mode')}</button>
            ) : focusPicker ? (
              <>
                <span className="muted">{t('Pause reminders for')}</span>
                {FOCUS_MINUTES.map((m) => (
                  <button key={m} className="chip" onClick={() => setFocusUntil(new Date(now().getTime() + m * 60_000))}>
                    {focusLabel(m)}
                  </button>
                ))}
                <button className="btn btn--ghost btn--small" onClick={() => setFocusPicker(false)}>{t('Cancel')}</button>
              </>
            ) : (
              <button className="btn btn--ghost btn--small" onClick={() => setFocusPicker(true)}>
                <FocusIcon />
                {t('In a meeting or focusing? Pause reminders')}
              </button>
            )}
          </div>
        </div>
      )}
      {afterMeetings && !calendarConnected && (
        <div className="card calendar-prompt">
          <span>{t('Connect Google Calendar so I can also remind you after your meetings.')}</span>
          <button className="btn btn--primary" onClick={handleConnectCalendar}><CalendarIcon />{t('Connect Google Calendar')}</button>
        </div>
      )}
      {afterMeetings && calendarConnected && (
        <p className="muted with-icon"><CalendarIcon />{plural(meetings.length, 'Google Calendar connected · {n} meeting today', 'Google Calendar connected · {n} meetings today')}</p>
      )}

      <div className="dashboard__today">
        <section className="card companion">
          <button className="pip-tap" onClick={tapPip} aria-label={t('Say hi to {name}', { name: companion })}>
            <Minion stage={minion.stage} animation={animation} activity={activity} mood={pipMood()} size={220} />
          </button>
          {bubble && (
            <p className="bubble pip-bubble" role="status">
              {t(bubble)}
            </p>
          )}
          {activity && (
            <p className="pip-coach" role="status">
              {activityText(activity, companion)}
              {breathing && <strong className="pip-coach__breath"> {t(breathPhase(breathSeconds))}</strong>}
            </p>
          )}
          <GrowthBar minion={minion} />
          {habit.minions_grown > 0 && <p className="muted with-icon"><TrophyIcon />{t('Fully grown days: {n}', { n: habit.minions_grown })}</p>}
          {minion.max && !celebrate && (
            <button className="btn btn--primary" onClick={() => setCelebrate(true)}>{t('Celebrate again')}</button>
          )}
        </section>

        <div className="dashboard__task">
          <TaskCard
            habit={habit}
            rotation={dashboard.rotation}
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
            <p className="muted with-icon"><BellIcon />{t('Reminder set for {time}.', { time: new Date(habit.remind_at).toLocaleString(getLanguage(), { weekday: 'long', hour: '2-digit', minute: '2-digit' }) })}</p>
          )}
        </div>
      </div>

      <div className="dashboard__progress">
        <WeekStrip history={history} />
        <Orchard orchard={dashboard.orchard} companionName={companion} />
      </div>

      {catalog.test_mode && <TestPanel profile={profile} workStart={profile.work_start} workdays={profile.workdays} onChange={onChange} onRealTime={backToRealTime} />}

      {celebrate && (
        <Celebration companionName={companion} minionsGrown={habit.minions_grown} onClose={() => setCelebrate(false)} />
      )}
    </main>
  )
}
