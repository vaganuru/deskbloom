import { useState } from 'react'
import Minion from './Minion.jsx'
import { RestoreBackup } from './Backup.jsx'
import { APP_NAME, COMPANION_NAME, DAY_NAMES } from '../lib/constants.js'
import { askNotificationPermission, notificationsSupported } from '../lib/notifications.js'
import { REMINDER_INTERVALS, reminderSlots } from '../lib/reminders.js'
import { t, plural } from '../lib/i18n.js'
import { HabitIcon } from './Icons.jsx'

// Working time comes first: Pip is made for remote workers and only shows up on workdays.
const STEPS = ['welcome', 'name', 'plan', 'habit', 'duration', 'notifications']

export default function Onboarding({ catalog, onFinish, onRestored, error }) {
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
          <p className="bubble">{t("Hi, I'm {name}!", { name: COMPANION_NAME })}</p>
          <h1>{t('Welcome to {app}', { app: APP_NAME })}</h1>
          <p>{t("Let's start with one small habit that grows with you over time.")}</p>
          <p className="muted">{t("Every time you do your habit, I grow. By the end of each day I'll be a fully grown green apple, with a little crown!")}</p>
          <button className="btn btn--primary" onClick={next}>{t('Next')}</button>
          <RestoreBackup onRestored={onRestored} />
        </>
      )}

      {current === 'name' && (
        <>
          <h2>{t('What should I call you?')}</h2>
          <label className="field">
            <span>{t('Your first name (optional)')}</span>
            <input value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder={t('Friend')} />
          </label>
          <div className="row">
            <button className="btn" onClick={back}>{t('Back')}</button>
            <button className="btn btn--primary" onClick={next}>{t('Next')}</button>
          </div>
        </>
      )}

      {current === 'habit' && (
        <>
          <h2>{t('Pick one habit to start with')}</h2>
          <p className="muted">{t("Start with one habit. Later you can add a few more that take turns.")}</p>
          <div className="habit-grid" role="radiogroup" aria-label={t('Habits')}>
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
                <span className="habit-option__icon"><HabitIcon kind={h.kind} /></span>
                <strong>{h.title}</strong>
                <small>{h.description}</small>
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={back}>{t('Back')}</button>
            <button className="btn btn--primary" onClick={next} disabled={!kind}>{t('Continue')}</button>
          </div>
        </>
      )}

      {current === 'duration' && habit && (
        <>
          <h2>{t('How long for "{habit}"?', { habit: habit.title })}</h2>
          <p className="muted">{t('Start small. You can change this any time.')}</p>
          <div className="row" role="radiogroup" aria-label={t('Duration')}>
            {habit.durations.map((d) => (
              <button key={d} role="radio" aria-checked={duration === d} className={`chip ${duration === d ? 'chip--on' : ''}`} onClick={() => setDuration(d)}>
                {t('{n} min', { n: d })}
              </button>
            ))}
          </div>
          <div className="row">
            <button className="btn" onClick={back}>{t('Back')}</button>
            <button className="btn btn--primary" onClick={next}>{t('Next')}</button>
          </div>
        </>
      )}

      {current === 'plan' && (
        <>
          <h2>{t('When do you work?')}</h2>
          <p className="muted">{t("I'm here for your workdays only. I'll remind you to take a short break during your working hours.")}</p>
          <div className="row" aria-label={t('Workdays')}>
            {DAY_NAMES.map((d, i) => (
              <button key={d} aria-pressed={plan.workdays.includes(i)} className={`chip ${plan.workdays.includes(i) ? 'chip--on' : ''}`} onClick={() => toggleDay(i)}>
                {t(d)}
              </button>
            ))}
          </div>
          <div className="row">
            <label className="field"><span>{t('Start')}</span><input type="time" value={plan.work_start} onChange={(e) => setPlan({ ...plan, work_start: e.target.value })} /></label>
            <label className="field"><span>{t('End')}</span><input type="time" value={plan.work_end} onChange={(e) => setPlan({ ...plan, work_end: e.target.value })} /></label>
          </div>
          <p className="muted">{t('Remind me to take a break every…')}</p>
          <div className="row" role="radiogroup" aria-label={t('Reminder interval')}>
            {REMINDER_INTERVALS.map((n) => (
              <button key={n} role="radio" aria-checked={plan.reminder_interval_minutes === n} className={`chip ${plan.reminder_interval_minutes === n ? 'chip--on' : ''}`} onClick={() => setPlan({ ...plan, reminder_interval_minutes: n })}>
                {t('{n} min', { n })}
              </button>
            ))}
          </div>
          {slots.length > 0 && (
            <p className="muted">{plural(slots.length, "That's {n} break a day. Take it and I grow from a seed into a fully grown green apple by the end of your day!", "That's {n} breaks a day. Take them all and I grow from a seed into a fully grown green apple by the end of your day!")}</p>
          )}
          {planInvalid && <p className="hint">{t('Pick at least one workday, and working hours longer than the reminder interval.')}</p>}
          <div className="row">
            <button className="btn" onClick={back}>{t('Back')}</button>
            <button className="btn btn--primary" onClick={next} disabled={planInvalid}>{t('Next')}</button>
          </div>
        </>
      )}

      {current === 'notifications' && (
        <>
          <h2>{t('Can I send you a gentle nudge?')}</h2>
          <p className="muted">
            {notificationsSupported()
              ? t('Browser notifications let me remind you even when this tab is in the background.')
              : t('Your browser does not support notifications, so I will remind you on this page.')}
          </p>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="row">
            <button className="btn" onClick={() => finish(false)} disabled={saving}>{t('Not now')}</button>
            <button className="btn btn--primary" onClick={() => finish(true)} disabled={saving}>
              {saving ? t('Planting your seed…') : t('Allow notifications')}
            </button>
          </div>
        </>
      )}

      <p className="steps" aria-label={t('Step {n} of {total}', { n: step + 1, total: STEPS.length })}>
        {STEPS.map((s, i) => <span key={s} className={i === step ? 'dot dot--on' : 'dot'} />)}
      </p>
    </main>
  )
}
