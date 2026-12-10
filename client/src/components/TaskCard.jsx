import { useEffect, useRef, useState } from 'react'
import { startTaskMusic } from '../lib/audio.js'
import { formatClock } from '../lib/time.js'
import { now } from '../lib/clock.js'

const clockTime = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

const minutes = (n) => `${n} ${n === 1 ? 'minute' : 'minutes'}`

function Instructions({ habit }) {
  if (!habit.steps?.length) return <p className="task__instruction">{habit.instruction}</p>
  return (
    <div className="task__instruction">
      <p>
        <strong>
          {habit.title} for {minutes(habit.duration_minutes)}:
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
export default function TaskCard({ habit, today, musicEnabled, onDone, onSnooze, onSkip, busy, snoozedUntil = null, onCancelSnooze, onTimerChange }) {
  const [secondsLeft, setSecondsLeft] = useState(null)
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

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return undefined
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [secondsLeft])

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

  function done() {
    stopMusic.current?.()
    stopMusic.current = null
    setMusicOn(false)
    setSecondsLeft(null)
    onDone()
  }

  const running = secondsLeft !== null

  let state = 'open'
  if (!today.workday) state = 'day-off'
  else if (today.complete) state = 'done'
  else if (today.skipped) state = 'skipped'

  return (
    <section className="card task" aria-label="Your habit task">
      <header className="task__header">
        <span className="task__emoji" aria-hidden="true">{habit.emoji}</span>
        <div>
          <h2>{habit.title}</h2>
          <p className="muted">
            {minutes(habit.duration_minutes)} ·{' '}
            {today.workday ? `break ${Math.min(today.done_count + 1, today.goal)} of ${today.goal} today` : 'day off'}
          </p>
        </div>
      </header>

      {state === 'day-off' && <p className="muted">🌙 Today is your day off. Pip is resting too. See you on your next workday!</p>}
      {state === 'done' && <p className="success">🎉 All {today.goal} breaks done. Pip is fully grown for today! See you on your next workday.</p>}
      {state === 'skipped' && <p className="muted">You're resting today. That's okay. See you on your next workday! 🤗</p>}

      {state === 'open' && (
        <>
          <Instructions habit={habit} />
          <div className="row">
            {!running && (
              <button className="btn" onClick={() => setSecondsLeft(habit.duration_minutes * 60)}>
                ▶ Start {habit.duration_minutes}-min timer
              </button>
            )}
            {running && (
              <span className="timer" role="timer" aria-live="off">
                {secondsLeft > 0 ? formatClock(secondsLeft) : 'Time is up! 🎉'}
              </span>
            )}
            {musicEnabled && (
              <button className="btn btn--ghost" aria-pressed={musicOn} onClick={toggleMusic}>
                {musicOn ? '🔇 Music off' : '🎵 Music on'}
              </button>
            )}
          </div>

          {locked && (
            <p className="task__wait" role="status">
              ⏳ Nice work! Pip is growing. Your next break opens at {clockTime(opensAt)}{' '}
              <span className="muted">(in {formatClock(Math.ceil(waitMs / 1000))})</span>
            </p>
          )}

          {!locked && snoozedUntil && (
            <p className="task__wait" role="status">
              😴 Snoozed. I'll remind you again at {clockTime(snoozedUntil)}. Ready sooner? Just click "I did it".{' '}
              <button className="btn btn--ghost btn--small" onClick={onCancelSnooze}>Cancel snooze</button>
            </p>
          )}

          <div className="task__actions">
            <button className="btn btn--primary btn--big" onClick={done} disabled={busy || locked}>✅ I did it</button>
            <button className="btn" onClick={onSnooze} disabled={busy || locked || Boolean(snoozedUntil)}>
              {snoozedUntil ? `⏰ Snoozed until ${clockTime(snoozedUntil)}` : '⏰ Snooze'}
            </button>
            <button className="btn" onClick={onSkip} disabled={busy}>🙅 Not today</button>
          </div>
        </>
      )}
    </section>
  )
}
