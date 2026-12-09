import { useState } from 'react'
import { api } from '../lib/api.js'
import { isSimulated, now, setSimulatedTime, useRealTime } from '../lib/clock.js'
import { atTime, nextWorkdayAt } from '../lib/time.js'

const pad = (n) => String(n).padStart(2, '0')
const toInputValue = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
export const describeTime = (d) => d.toLocaleString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

function nextDayOff(workdays, from) {
  const d = new Date(from)
  for (let i = 1; i <= 7; i++) {
    d.setDate(d.getDate() + 1)
    if (!workdays.includes(d.getDay())) return atTime('10:00', d)
  }
  return null
}

// Tools for testers: pretend it's another day or time, add sample history for the
// reports, or clear today's breaks to try the same day again.
export const TEST_WAITS = [1, 2, 5]

export default function TestPanel({ profile, workStart, workdays, onChange }) {
  const [open, setOpen] = useState(isSimulated())
  const [value, setValue] = useState(toInputValue(now()))
  const [message, setMessage] = useState(null)
  const [busy, setBusy] = useState(false)

  async function act(action) {
    setBusy(true)
    try {
      setMessage(await action())
    } catch (e) {
      setMessage(`⚠️ ${e.message}`)
    } finally {
      setBusy(false)
    }
  }

  const jump = (date) =>
    act(async () => {
      setSimulatedTime(date)
      setValue(toInputValue(date))
      onChange(await api.dashboard())
      return `Now pretending it's ${describeTime(date)}.`
    })

  const dayOff = nextDayOff(workdays, now())

  return (
    <section className="card test-panel" aria-label="Test mode">
      <button className="btn btn--ghost" aria-expanded={open} onClick={() => setOpen(!open)}>
        🧪 Test mode {open ? '▲' : '▼'}
      </button>

      {open && (
        <>
          <p className="muted">Try the app on any day and time. Only you see this; it is off in production.</p>

          <div className="row">
            <label className="field">
              <span>Pretend it is</span>
              <input type="datetime-local" value={value} onChange={(e) => setValue(e.target.value)} />
            </label>
            <button className="btn" disabled={busy || !value} onClick={() => jump(new Date(value))}>Go</button>
          </div>

          <div className="row">
            <button className="btn" disabled={busy} onClick={() => jump(new Date(now().getTime() + 60 * 60_000))}>+1 hour</button>
            <button className="btn" disabled={busy} onClick={() => jump(nextWorkdayAt(workStart, workdays, now()))}>Next workday start</button>
            {dayOff && <button className="btn" disabled={busy} onClick={() => jump(dayOff)}>Next day off</button>}
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  useRealTime()
                  setValue(toInputValue(now()))
                  onChange(await api.dashboard())
                  return 'Back to real time.'
                })
              }
            >
              Real time
            </button>
          </div>

          <div className="row">
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  const result = await api.sampleHistory(30)
                  onChange(result)
                  return `Added sample history for ${result.sample_days} workdays. Open 📊 Reports to see it.`
                })
              }
            >
              Add 30 days of sample history
            </button>
            <button
              className="btn"
              disabled={busy}
              onClick={() =>
                act(async () => {
                  onChange(await api.resetToday())
                  return "Today's breaks are cleared. Pip is a seed again."
                })
              }
            >
              Reset today
            </button>
          </div>

          <div className="row" role="group" aria-label="Wait between breaks">
            <span>Wait between breaks:</span>
            <button
              className={`chip ${profile.test_wait_minutes ? "" : "chip--on"}`}
              aria-pressed={!profile.test_wait_minutes}
              disabled={busy}
              onClick={() =>
                act(async () => {
                  onChange(await api.updateProfile({ test_wait_minutes: null }))
                  return `Back to the real wait: ${profile.reminder_interval_minutes} minutes between breaks.`
                })
              }
            >
              Real ({profile.reminder_interval_minutes} min)
            </button>
            {TEST_WAITS.map((m) => (
              <button
                key={m}
                className={`chip ${profile.test_wait_minutes === m ? "chip--on" : ""}`}
                aria-pressed={profile.test_wait_minutes === m}
                disabled={busy}
                onClick={() =>
                  act(async () => {
                    onChange(await api.updateProfile({ test_wait_minutes: m }))
                    return `Quick test: the next break opens ${m} ${m === 1 ? 'minute' : 'minutes'} after "I did it".`
                  })
                }
              >
                {m} min
              </button>
            ))}
          </div>

          {message && <p className="success" role="status">{message}</p>}
        </>
      )}
    </section>
  )
}
