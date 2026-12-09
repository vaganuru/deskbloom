import { useEffect, useRef, useState } from 'react'
import { startTaskMusic } from '../lib/audio.js'
import { formatClock } from '../lib/time.js'

// One clear task at a time (DISCO-37) with the three one-click answers (DISCO-28).
export default function TaskCard({ habit, today, musicEnabled, onDone, onSnooze, onSkip, busy }) {
  const [secondsLeft, setSecondsLeft] = useState(null)
  const [musicOn, setMusicOn] = useState(false)
  const stopMusic = useRef(null)

  useEffect(() => {
    if (secondsLeft === null || secondsLeft <= 0) return undefined
    const id = setTimeout(() => setSecondsLeft((s) => s - 1), 1000)
    return () => clearTimeout(id)
  }, [secondsLeft])

  useEffect(() => () => stopMusic.current?.(), [])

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

  return (
    <section className="card task" aria-label="Your habit task">
      <header className="task__header">
        <span className="task__emoji" aria-hidden="true">{habit.emoji}</span>
        <div>
          <h2>{habit.title}</h2>
          <p className="muted">{habit.duration_minutes} min</p>
        </div>
      </header>
      <p className="task__instruction">{habit.instruction}</p>

      {today.skipped && today.done_count === 0 ? (
        <p className="muted">You're resting today. That's okay. See you tomorrow! 🤗</p>
      ) : (
        <>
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

          <div className="task__actions">
            <button className="btn btn--primary btn--big" onClick={done} disabled={busy}>✅ I did it</button>
            <button className="btn" onClick={onSnooze} disabled={busy}>⏰ Snooze</button>
            {!today.skipped && (
              <button className="btn" onClick={onSkip} disabled={busy}>🙅 Not today</button>
            )}
          </div>
          {today.done_count > 0 && (
            <p className="muted">Done {today.done_count} {today.done_count === 1 ? 'time' : 'times'} today. Every one helps me grow!</p>
          )}
        </>
      )}
    </section>
  )
}
