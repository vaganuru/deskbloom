import { useState } from 'react'
import { DAY_NAMES } from '../lib/constants.js'
import { askNotificationPermission, notificationPermission } from '../lib/notifications.js'
import { reminderInWorkHours } from '../lib/time.js'
import { REMINDER_MODES } from '../lib/reminders.js'

const INTERVALS = [30, 45, 60, 90, 120]

export default function Settings({ dashboard, catalog, onSaveProfile, onSaveHabit, onReset, onClose }) {
  const { profile, habit, today } = dashboard
  const habitLocked = Boolean(today?.checked_in)
  const [form, setForm] = useState({ ...profile })
  const [kind, setKind] = useState(habit.kind)
  const [duration, setDuration] = useState(habit.duration_minutes)
  const [permission, setPermission] = useState(notificationPermission())
  const [confirmReset, setConfirmReset] = useState(false)

  const selected = catalog.habits.find((h) => h.kind === kind)
  const timesInHours = form.reminder_times.every((t) => t >= form.work_start && t < form.work_end)
  const timeInvalid =
    form.work_end <= form.work_start || form.workdays.length === 0 || !reminderInWorkHours(form) || !timesInHours
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const setTime = (i, value) => setForm({ ...form, reminder_times: form.reminder_times.map((t, j) => (j === i ? value : t)) })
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
        <label className="field">
          <span>Habit</span>
          <select
            value={kind}
            disabled={habitLocked}
            onChange={(e) => {
              setKind(e.target.value)
              setDuration(catalog.habits.find((h) => h.kind === e.target.value).default_duration)
            }}
          >
            {catalog.habits.map((h) => (
              <option key={h.kind} value={h.kind}>{h.emoji} {h.title}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Duration (minutes)</span>
          <select value={duration} onChange={(e) => setDuration(e.target.value)}>
            {selected.durations.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        {habitLocked && <p className="muted">You already checked in today. One habit per day: you can switch on your next workday.</p>}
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
        <div className="row" role="radiogroup" aria-label="How should Pip remind you?">
          {REMINDER_MODES.map((m) => (
            <button
              type="button"
              key={m.value}
              role="radio"
              aria-checked={form.reminder_mode === m.value}
              className={`chip ${form.reminder_mode === m.value ? 'chip--on' : ''}`}
              onClick={() => setForm({ ...form, reminder_mode: m.value })}
            >
              {m.value === 'interval' ? `Every ${form.reminder_interval_minutes} minutes` : m.label}
            </button>
          ))}
        </div>

        {(form.reminder_mode === 'daily' || form.reminder_mode === 'after_meetings') && (
          <label className="field">
            <span>{form.reminder_mode === 'daily' ? 'Daily reminder' : 'Reminder if there are no meetings'}</span>
            <input type="time" value={form.reminder_time} onChange={set('reminder_time')} />
          </label>
        )}
        {form.reminder_mode === 'times' && (
          <div className="row">
            {form.reminder_times.map((t, i) => (
              <label className="field" key={i}>
                <span>Reminder {i + 1}</span>
                <input type="time" value={t} onChange={(e) => setTime(i, e.target.value)} />
              </label>
            ))}
          </div>
        )}
        {form.reminder_mode === 'interval' && (
          <label className="field">
            <span>Remind me every</span>
            <select value={form.reminder_interval_minutes} onChange={(e) => setForm({ ...form, reminder_interval_minutes: Number(e.target.value) })}>
              {INTERVALS.map((n) => <option key={n} value={n}>{n} minutes</option>)}
            </select>
          </label>
        )}
        {form.reminder_mode === 'after_meetings' && (
          <>
            <label className="field">
              <span>Minutes after a meeting ends</span>
              <input type="number" min="0" max="60" value={form.meeting_buffer_minutes} onChange={set('meeting_buffer_minutes')} />
            </label>
            <p className="muted">After saving, connect Google Calendar on the main screen. Your meetings stay in your browser.</p>
          </>
        )}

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

      {timeInvalid && <p className="hint">Pick at least one workday, an end time after your start time, and reminders during your working hours.</p>}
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
