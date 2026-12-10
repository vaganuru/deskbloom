import { useState } from 'react'
import Minion from './Minion.jsx'
import { APP_NAME, COMPANION_NAME, DAY_NAMES } from '../lib/constants.js'
import { askNotificationPermission, notificationsSupported } from '../lib/notifications.js'
import { REMINDER_INTERVALS, reminderSlots } from '../lib/reminders.js'

// Working time comes first: Pip is made for remote workers and only shows up on workdays.
const STEPS = ['welcome', 'name', 'plan', 'habit', 'duration', 'notifications']

export default function Onboarding({ catalog, onFinish, error }) {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [kind, setKind] = useState(null)
  const [duration, setDuration] = useState(null)
  const [plan, setPlan] = useState({ work_start: '09:00', work_end: '17:00', reminder_interval_minutes: 60, workdays: [1, 2, 3, 4, 5] })
  const [saving, setSaving] = useState(false)

  const habit = catalog.habits.find((h) => h.kind === kind)
  const slots = plan.work_end > plan.work_start ? reminderSlots(plan.work_start, plan.work_end, plan.reminder_interval_minutes) : []
  const planInvalid = plan.workdays.length === 0 || slots.length === 0
  const next = () => setStep((s) => Math.min(s + 1, STEPS.length - 1))
  const back = () => setStep((s) => Math.max(s - 1, 0))

  const toggleDay = (day) =>
    setPlan((p) => ({
      ...p,
      workdays: p.workdays.includes(day) ? p.workdays.filter((d) => d !== day) : [...p.workdays, day].sort(),
    }))

  async function finish(askPermission) {
    if (askPermission) await askNotificationPermission()
    setSaving(true)
    await onFinish({ name: name.trim() || undefined, ...plan }, { kind, duration_minutes: duration })
    setSaving(false)
  }

  const current = STEPS[step]

  return (
    <main className="onboarding card" aria-live="polite">
      <Minion stage={current === 'welcome' ? 'sprout' : 'seed'} animation={current === 'welcome' ? 'enter' : 'idle'} size={150} />

      {current === 'welcome' && (
        <>
          <p className="bubble">Hi, I'm {COMPANION_NAME}!</p>
          <h1>Welcome to {APP_NAME}</h1>
          <p>Let's start with one small habit that grows with you over time.</p>
          <p className="muted">Every time you do your habit, I grow. By the end of each day I'll be a fully grown green apple, with a little crown!</p>
          <button className="btn btn--primary" onClick={next}>Next</button>
        </>
      )}

      {current === 'name' && (
        <>
          <h2>What should I call you?</h2>
          <label className="field">
            <span>Your first name (optional)</span>
            <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder="Friend" />
          </label>
          <div className="row">
            <button className="btn" onClick={back}>Back</button>
            <button className="btn btn--primary" onClick={next}>Next</button>
          </div>
        </>
      )}

      {current === 'habit' && (
        <>
          <h2>Pick one habit to start with</h2>
          <p className="muted">One habit, once a day, on your workdays. That's how you'll see real progress.</p>
          <div className="habit-grid" role="radiogroup" aria-label="Habits">
            {catalog.habits.map((h) => (
              <button
                key={h.kind}
                role="radio"
                aria-checked={kind === h.kind}
                className={`habit-option ${kind === h.kind ? 'habit-option--selected' : ''}`}
                onClick={() => {
                  setKind(h.kind)
                  setDuration(h.default_duration)
                }}
              >
                <span className="habit-option__emoji" aria-hidden="true">{h.emoji}</span>
                <strong>{h.title}</strong>
                <small>{h.description}</small>
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={back}>Back</button>
            <button className="btn btn--primary" onClick={next} disabled={!kind}>Continue</button>
          </div>
        </>
      )}

      {current === 'duration' && habit && (
        <>
          <h2>How long for "{habit.title}"?</h2>
          <p className="muted">Start small. You can change this any time.</p>
          <div className="row" role="radiogroup" aria-label="Duration">
            {habit.durations.map((d) => (
              <button key={d} role="radio" aria-checked={duration === d} className={`chip ${duration === d ? 'chip--on' : ''}`} onClick={() => setDuration(d)}>
                {d} min
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={back}>Back</button>
            <button className="btn btn--primary" onClick={next}>Next</button>
          </div>
        </>
      )}

      {current === 'plan' && (
        <>
          <h2>When do you work?</h2>
          <p className="muted">I'm here for your workdays only. I'll remind you to take a short break during your working hours.</p>
          <div className="row" aria-label="Workdays">
            {DAY_NAMES.map((d, i) => (
              <button key={d} aria-pressed={plan.workdays.includes(i)} className={`chip ${plan.workdays.includes(i) ? 'chip--on' : ''}`} onClick={() => toggleDay(i)}>
                {d}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="field"><span>Start</span><input type="time" value={plan.work_start} onChange={(e) => setPlan({ ...plan, work_start: e.target.value })} /></label>
            <label className="field"><span>End</span><input type="time" value={plan.work_end} onChange={(e) => setPlan({ ...plan, work_end: e.target.value })} /></label>
          </div>
          <p className="muted">Remind me to take a break every…</p>
          <div className="row" role="radiogroup" aria-label="Reminder interval">
            {REMINDER_INTERVALS.map((n) => (
              <button key={n} role="radio" aria-checked={plan.reminder_interval_minutes === n} className={`chip ${plan.reminder_interval_minutes === n ? 'chip--on' : ''}`} onClick={() => setPlan({ ...plan, reminder_interval_minutes: n })}>
                {n} min
              </button>
            ))}
          </div>
          {slots.length > 0 && (
            <p className="muted">That's {slots.length} {slots.length === 1 ? 'break' : 'breaks'} a day. Take them all and I grow from a seed into a fully grown green apple by the end of your day! 🍏</p>
          )}
          {planInvalid && <p className="hint">Pick at least one workday, and working hours longer than the reminder interval.</p>}
          <div className="row">
            <button className="btn" onClick={back}>Back</button>
            <button className="btn btn--primary" onClick={next} disabled={planInvalid}>Next</button>
          </div>
        </>
      )}

      {current === 'notifications' && (
        <>
          <h2>Can I send you a gentle nudge?</h2>
          <p className="muted">
            {notificationsSupported()
              ? 'Browser notifications let me remind you even when this tab is in the background.'
              : 'Your browser does not support notifications, so I will remind you on this page.'}
          </p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn" onClick={() => finish(false)} disabled={saving}>Not now</button>
            <button className="btn btn--primary" onClick={() => finish(true)} disabled={saving}>
              {saving ? 'Planting your seed…' : 'Allow notifications'}
            </button>
          </div>
        </>
      )}

      <p className="steps" aria-label={`Step ${step + 1} of ${STEPS.length}`}>
        {STEPS.map((s, i) => <span key={s} className={i === step ? 'dot dot--on' : 'dot'} />)}
      </p>
    </main>
  )
}
