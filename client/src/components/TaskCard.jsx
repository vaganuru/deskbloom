import { useEffect, useRef, useState } from 'react'
import { startTaskMusic } from '../lib/audio.js'
import { formatClock } from '../lib/time.js'
import { now } from '../lib/clock.js'
import { getLanguage, plural, t } from '../lib/i18n.js'
import { CheckIcon, ClockIcon, HabitIcon, MusicIcon, PlayIcon } from './Icons.jsx'

const clockTime = (d) => d.toLocaleTimeString(getLanguage(), { hour: '2-digit', minute: '2-digit' })

const minutes = (n) => plural(n, '{n} minute', '{n} minutes')

function Instructions({ habit }) {
  if (!habit.steps?.length) return <p className="task__instruction">{habit.instruction}</p>
  return (
    <div className="task__instruction">
      <p>
        <strong>
          {t('{habit} for {time}:', { habit: habit.title, time: minutes(habit.duration_minutes) })}
        </strong>
      </p>
      <ul className="task__steps">
        {habit.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ul>
      {habit.tip && <p className="task__tip">{habit.tip}</p>}
    </div>
  )
}

// One clear task at a time (DISCO-37) with the three one-click answers (DISCO-28).
// One break per reminder: each "I did it" grows today's minion until it is fully grown.
// After a break, "I did it" stays visible but locked until the next break opens.
export default function TaskCard({ habit, rotation = [], today, musicEnabled, onDone, onSnooze, onSkip, busy, snoozedUntil = null, onCancelSnooze, onTimerChange }) {
  const [timerEnds, setTimerEnds] = useState(null)
  const [musicOn, setMusicOn] = useState(false)
  const [, setTick] = useState(0)
  const stopMusic = useRef(null)

  const opensAt = today.next_break_at ? new Date(today.next_break_at) : null
  const waitMs = opensAt ? opensAt.getTime() - now().getTime() : 0
  const locked = waitMs > 0

  // Re-render every second while locked, so the countdown moves and the button unlocks on time.
  useEffect(() => {
    if (!locked) return undefined
    const id = setTimeout(() => setTick((t) => t + 1), Math.min(waitMs, 1000))
    return () => clearTimeout(id)
  })

  // Counted from the end time, so the timer stays right when the browser slows a hidden tab.
  const secondsLeft = timerEnds === null ? null : Math.max(0, Math.ceil((timerEnds - Date.now()) / 1000))
  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return undefined
    const id = setTimeout(() => setTick((t) => t + 1), 1000)
    return () => clearTimeout(id)
  })

  useEffect(() => () => stopMusic.current?.(), [])

  // Tells the dashboard while the break timer runs, so Pip can do the break with you.
  const timing = secondsLeft !== null && secondsLeft > 0
  useEffect(() => {
    onTimerChange?.(timing)
  }, [timing]) // eslint-disable-line react-hooks/exhaustive-deps

  function toggleMusic() {
    if (musicOn) {
      stopMusic.current?.()
      stopMusic.current = null
      setMusicOn(false)
    } else {
      stopMusic.current = startTaskMusic()
      setMusicOn(true)
    }
  }

  // An answer ends the break: the music and the timer stop with it.
  function answer(action) {
    stopMusic.current?.()
    stopMusic.current = null
    setMusicOn(false)
    setTimerEnds(null)
    action()
  }

  const running = secondsLeft !== null

  let state = 'open'
  if (!today.workday) state = 'day-off'
  else if (today.complete) state = 'done'
  else if (today.skipped) state = 'skipped'

  return (
    <section className="card task" aria-label={t('Your habit task')}>
      <header className="task__header">
        <span className="task__icon"><HabitIcon kind={habit.kind} /></span>
        <div>
          <h2>{habit.title}</h2>
          <p className="muted">
            {minutes(habit.duration_minutes)} ·{' '}
            {today.workday ? t('break {n} of {goal} today', { n: Math.min(today.done_count + 1, today.goal), goal: today.goal }) : t('day off')}
          </p>
        </div>
      </header>
      {rotation.length > 1 && today.workday && (
        <ol className="task__mix" aria-label={t("Today's mix")}>
          {rotation.map((h, i) => {
            const isNext = !today.complete && i === today.done_count % rotation.length
            return (
              <li key={h.kind} className={`task__mix-item ${isNext ? 'task__mix-item--now' : ''}`} aria-current={isNext ? 'step' : undefined}>
                <HabitIcon kind={h.kind} />
                {h.title}
              </li>
            )
          })}
        </ol>
      )}

      {state === 'day-off' && <p className="muted">{t('Today is your day off. Pip is resting too. See you on your next workday!')}</p>}
      {state === 'done' && <p className="success">{t('All {goal} breaks done. Pip is fully grown for today! See you on your next workday.', { goal: today.goal })}</p>}
      {state === 'skipped' && <p className="muted">{t("You're resting today. That's okay. See you on your next workday!")}</p>}

      {state === 'open' && (
        <>
          <Instructions habit={habit} />
          <div className="row">
            {!running && (
              <button className="btn" onClick={() => setTimerEnds(Date.now() + habit.duration_minutes * 60_000)}>
                <PlayIcon />
                {t('Start {n}-min timer', { n: habit.duration_minutes })}
              </button>
            )}
            {running && (
              <span className="timer" role="timer" aria-live="off">
                {secondsLeft > 0 ? formatClock(secondsLeft) : t('Time is up!')}
              </span>
            )}
            {musicEnabled && (
              <button className="btn btn--ghost" aria-pressed={musicOn} onClick={toggleMusic}>
                <MusicIcon />
                {musicOn ? t('Music off') : t('Music on')}
              </button>
            )}
          </div>

          {locked && (
            <p className="task__wait" role="status">
              {t('Nice work! Pip is growing. Your next break opens at {time}', { time: clockTime(opensAt) })}{' '}
              <span className="muted">{t('(in {wait})', { wait: formatClock(Math.ceil(waitMs / 1000)) })}</span>
            </p>
          )}

          {!locked && snoozedUntil && (
            <p className="task__wait" role="status">
              {t('Snoozed. I\'ll remind you again at {time}. Ready sooner? Just click "I did it".', { time: clockTime(snoozedUntil) })}{' '}
              <button className="btn btn--ghost btn--small" onClick={onCancelSnooze}>{t('Cancel snooze')}</button>
            </p>
          )}

          <div className="task__actions">
            <button className="btn btn--primary btn--big" onClick={() => answer(onDone)} disabled={busy || locked}><CheckIcon />{t('I did it')}</button>
            <button className="btn" onClick={onSnooze} disabled={busy || locked || Boolean(snoozedUntil)}>
              <ClockIcon />
              {snoozedUntil ? t('Snoozed until {time}', { time: clockTime(snoozedUntil) }) : t('Snooze')}
            </button>
            <button className="btn" onClick={() => answer(onSkip)} disabled={busy}>{t('Not today')}</button>
          </div>
        </>
      )}
    </section>
  )
}
