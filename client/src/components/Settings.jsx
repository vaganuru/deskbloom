import { useState } from 'react'
import { DAY_NAMES } from '../lib/constants.js'
import { askNotificationPermission, notificationPermission } from '../lib/notifications.js'
import { REMINDER_INTERVALS, reminderSlots } from '../lib/reminders.js'

export default function Settings({ dashboard, catalog, onSaveProfile, onSaveHabit, onReset, onClose }) {
  const { profile, habit, today } = dashboard
  // A habit stays for the day it was picked; it can be changed from the next day on.
  const habitLocked = Boolean(today?.habit_locked)
  const [form, setForm] = useState({ ...profile })
  const [kind, setKind] = useState(habit.kind)
  const [duration, setDuration] = useState(habit.duration_minutes)
  const [permission, setPermission] = useState(notificationPermission())
  const [confirmReset, setConfirmReset] = useState(false)

  const selected = catalog.habits.find((h) => h.kind === kind)
  const slots = form.work_end > form.work_start ? reminderSlots(form.work_start, form.work_end, form.reminder_interval_minutes) : []
  const timeInvalid = form.workdays.length === 0 || slots.length === 0
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const toggleDay = (d) =>
    setForm({ ...form, workdays: form.workdays.includes(d) ? form.workdays.filter((x) => x !== d) : [...form.workdays, d].sort() })

  async function save(e) {
    e.preventDefault()
    const habitChanges = {}
    if (kind !== habit.kind) habitChanges.kind = kind
    if (Number(duration) !== habit.duration_minutes) habitChanges.duration_minutes = Number(duration)
    if (Object.keys(habitChanges).length) await onSaveHabit(habitChanges)
    await onSaveProfile({
      ...form,
      snooze_minutes: Number(form.snooze_minutes),
      meeting_buffer_minutes: Number(form.meeting_buffer_minutes),
    })
    onClose()
  }

  return (
    <form className="card settings" onSubmit={save} aria-label="Settings">
      <h2>Settings</h2>

      <fieldset>
        <legend>Habit</legend>
        <p className="muted">Pick one habit for your breaks.</p>
        <div className="habit-grid habit-grid--compact" role="radiogroup" aria-label="Habit">
          {catalog.habits.map((h) => (
            <button
              type="button"
              key={h.kind}
              role="radio"
              aria-checked={kind === h.kind}
              disabled={habitLocked && h.kind !== kind}
              className={`habit-option ${kind === h.kind ? 'habit-option--selected' : ''}`}
              onClick={() => {
                setKind(h.kind)
                if (h.kind !== kind) setDuration(h.default_duration)
              }}
            >
              <span aria-hidden="true">{kind === h.kind ? '☑️' : '⬜'}</span>
              <span className="habit-option__emoji" aria-hidden="true">{h.emoji}</span>
              <strong>{h.title}</strong>
              <small>{h.description}</small>
            </button>
          ))}
        </div>
        <p className="muted">How long?</p>
        <div className="row" role="radiogroup" aria-label="Duration">
          {selected.durations.map((d) => (
            <button
              type="button"
              key={d}
              role="radio"
              aria-checked={Number(duration) === d}
              className={`chip ${Number(duration) === d ? 'chip--on' : ''}`}
              onClick={() => setDuration(d)}
            >
              {d} min
            </button>
          ))}
        </div>
        {habitLocked && <p className="muted">🔒 You picked {habit.title} today. You can change your habit tomorrow.</p>}
        {kind !== habit.kind && <p className="hint">Your past check-ins stay, and your minion keeps growing.</p>}
      </fieldset>

      <fieldset>
        <legend>Working time</legend>
        <div className="row">
          {DAY_NAMES.map((d, i) => (
            <button type="button" key={d} aria-pressed={form.workdays.includes(i)} className={`chip ${form.workdays.includes(i) ? 'chip--on' : ''}`} onClick={() => toggleDay(i)}>
              {d}
            </button>
          ))}
        </div>
        <div className="row">
          <label className="field"><span>Start</span><input type="time" value={form.work_start} onChange={set('work_start')} /></label>
          <label className="field"><span>End</span><input type="time" value={form.work_end} onChange={set('work_end')} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>Reminders &amp; sound</legend>
        <p className="muted">Remind me to take a break every…</p>
        <div className="row" role="radiogroup" aria-label="Reminder interval">
          {REMINDER_INTERVALS.map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={form.reminder_interval_minutes === n}
              className={`chip ${form.reminder_interval_minutes === n ? 'chip--on' : ''}`}
              onClick={() => setForm({ ...form, reminder_interval_minutes: n })}
            >
              {n} min
            </button>
          ))}
        </div>
        {slots.length > 0 && (
          <p className="muted">
            {slots.length} {slots.length === 1 ? 'break' : 'breaks'} a day: {slots.join(', ')}
          </p>
        )}

        <label className="check">
          <input type="checkbox" checked={form.remind_after_meetings} onChange={set('remind_after_meetings')} /> Also remind me after
          meetings (Google Calendar)
        </label>
        {form.remind_after_meetings && (
          <>
            <label className="field">
              <span>Minutes after a meeting ends</span>
              <input type="number" min="0" max="60" value={form.meeting_buffer_minutes} onChange={set('meeting_buffer_minutes')} />
            </label>
            <p className="muted">After saving, connect Google Calendar on the main screen. Your meetings stay in your browser.</p>
          </>
        )}

        <label className="check">
          <input type="checkbox" checked={form.sounds_enabled} onChange={set('sounds_enabled')} /> Growth sounds and celebration
        </label>

        <div className="row">
          <label className="field"><span>Snooze (minutes)</span><input type="number" min="1" max="240" value={form.snooze_minutes} onChange={set('snooze_minutes')} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.music_enabled} onChange={set('music_enabled')} /> Music while doing the task</label>
        <p className="muted">
          Browser notifications: <strong>{permission}</strong>{' '}
          {permission === 'default' && (
            <button type="button" className="btn btn--ghost" onClick={async () => setPermission(await askNotificationPermission())}>
              Allow
            </button>
          )}
          {permission === 'denied' && '(turn them on in your browser’s site settings)'}
        </p>
      </fieldset>

      {timeInvalid && <p className="hint">Pick at least one workday, and working hours longer than the reminder interval.</p>}
      <div className="row">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn--primary" disabled={timeInvalid}>Save</button>
      </div>

      <div className="danger">
        {confirmReset ? (
          <>
            <span>This deletes your minion and all check-ins. Sure?</span>
            <button type="button" className="btn btn--danger" onClick={onReset}>Yes, start over</button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>No</button>
          </>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(true)}>Start over</button>
        )}
      </div>
    </form>
  )
}
