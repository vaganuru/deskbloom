import { useState } from 'react'
import Backup from './Backup.jsx'
import { DAY_NAMES } from '../lib/constants.js'
import { askNotificationPermission, notificationPermission } from '../lib/notifications.js'
import { REMINDER_INTERVALS, reminderSlots } from '../lib/reminders.js'
import { loadPrefs, savePrefs } from '../lib/prefs.js'
import { LANGUAGES, getLanguage, plural, setLanguage, t } from '../lib/i18n.js'
import { calendarAvailable } from '../lib/googleCalendar.js'
import { HabitIcon, LockIcon } from './Icons.jsx'

const MAX_MIX = 4

const reloadPage = () => window.location.reload()

export default function Settings({ dashboard, catalog, onSaveProfile, onSaveHabit, onReset, onRestored, onClose, onLanguageChange = reloadPage }) {
  const { profile, today } = dashboard
  // Settings change the main habit; the daily mix takes turns with it.
  const habit = dashboard.main_habit || dashboard.habit
  // A habit stays for the day it was picked; it can be changed from the next day on.
  const habitLocked = Boolean(today?.habit_locked)
  const [form, setForm] = useState({ ...profile, mix_kinds: profile.mix_kinds || [], quiet_start: profile.quiet_start || '', quiet_end: profile.quiet_end || '' })
  const [prefs, setPrefs] = useState(loadPrefs)
  const [language, setLanguageChoice] = useState(getLanguage)
  const quietOn = Boolean(form.quiet_start && form.quiet_end)
  const [kind, setKind] = useState(habit.kind)
  const [duration, setDuration] = useState(habit.duration_minutes)
  const [permission, setPermission] = useState(notificationPermission())
  const [confirmReset, setConfirmReset] = useState(false)

  const selected = catalog.habits.find((h) => h.kind === kind)
  const slots =
    form.work_end > form.work_start
      ? reminderSlots(form.work_start, form.work_end, form.reminder_interval_minutes, form.quiet_start, form.quiet_end)
      : []
  const quietInvalid = Boolean(form.quiet_start) !== Boolean(form.quiet_end) || (quietOn && form.quiet_end <= form.quiet_start)
  const timeInvalid = form.workdays.length === 0 || slots.length === 0 || quietInvalid
  const mix = form.mix_kinds.filter((k) => k !== kind)
  const toggleMix = (k) =>
    setForm({ ...form, mix_kinds: mix.includes(k) ? mix.filter((x) => x !== k) : [...mix, k] })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  const toggleDay = (d) =>
    setForm({ ...form, workdays: form.workdays.includes(d) ? form.workdays.filter((x) => x !== d) : [...form.workdays, d].sort() })

  async function save(e) {
    e.preventDefault()
    const habitChanges = {}
    if (kind !== habit.kind) habitChanges.kind = kind
    if (Number(duration) !== habit.duration_minutes) habitChanges.duration_minutes = Number(duration)
    if (Object.keys(habitChanges).length) await onSaveHabit(habitChanges)
    savePrefs(prefs)
    await onSaveProfile({
      ...form,
      mix_kinds: mix,
      quiet_start: form.quiet_start || null,
      quiet_end: form.quiet_end || null,
      snooze_minutes: Number(form.snooze_minutes),
      meeting_buffer_minutes: Number(form.meeting_buffer_minutes),
    })
    onClose()
    // A new language: reload, so every screen (and Pip) speaks it.
    if (language !== getLanguage()) {
      setLanguage(language)
      onLanguageChange(language)
    }
  }

  return (
    <form className="settings" onSubmit={save} aria-label={t('Settings')}>
      <h2>{t('Settings')}</h2>

      <fieldset>
        <legend>{t('Habit')}</legend>
        <p className="muted">{t('Your main habit. It comes first each day.')}</p>
        <div className="habit-grid habit-grid--compact" role="radiogroup" aria-label={t('Habit')}>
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
              <span className="habit-option__icon"><HabitIcon kind={h.kind} /></span>
              <strong>{h.title}</strong>
              <small>{h.description}</small>
            </button>
          ))}
        </div>
        <p className="muted">{t('How long?')}</p>
        <div className="row" role="radiogroup" aria-label={t('Duration')}>
          {selected.durations.map((d) => (
            <button
              type="button"
              key={d}
              role="radio"
              aria-checked={Number(duration) === d}
              className={`chip ${Number(duration) === d ? 'chip--on' : ''}`}
              onClick={() => setDuration(d)}
            >
              {t('{n} min', { n: d })}
            </button>
          ))}
        </div>
        {habitLocked && <p className="muted with-icon"><LockIcon />{t('You picked {habit} today. You can change your habit tomorrow.', { habit: habit.title })}</p>}
        {kind !== habit.kind && <p className="hint">{t('Your past check-ins stay, and your buddy keeps growing.')}</p>}
      </fieldset>

      <fieldset>
        <legend>{t('Mix it up')}</legend>
        <p className="muted">{t('Add up to {n} more habits. They take turns with your main habit, one break at a time.', { n: MAX_MIX })}</p>
        <div className="habit-grid habit-grid--compact mix-grid" role="group" aria-label={t('Daily mix')}>
          {catalog.habits
            .filter((h) => h.kind !== kind)
            .map((h) => {
              const on = mix.includes(h.kind)
              return (
                <button
                  type="button"
                  key={h.kind}
                  aria-pressed={on}
                  disabled={!on && mix.length >= MAX_MIX}
                  className={`habit-option ${on ? 'habit-option--selected' : ''}`}
                  onClick={() => toggleMix(h.kind)}
                >
                  <span className="habit-option__icon"><HabitIcon kind={h.kind} /></span>
                  <strong>{h.title}</strong>
                </button>
              )
            })}
        </div>
        {mix.length > 0 && (
          <p className="muted">
            {t('Your day: {list} → and around again', { list: [kind, ...mix].map((k) => catalog.habits.find((h) => h.kind === k)?.title).join(' → ') })}
          </p>
        )}
      </fieldset>

      <fieldset>
        <legend>{t('Working time')}</legend>
        <div className="row">
          {DAY_NAMES.map((d, i) => (
            <button type="button" key={d} aria-pressed={form.workdays.includes(i)} className={`chip ${form.workdays.includes(i) ? 'chip--on' : ''}`} onClick={() => toggleDay(i)}>
              {t(d)}
            </button>
          ))}
        </div>
        <div className="row">
          <label className="field"><span>{t('Start')}</span><input type="time" value={form.work_start} onChange={set('work_start')} /></label>
          <label className="field"><span>{t('End')}</span><input type="time" value={form.work_end} onChange={set('work_end')} /></label>
        </div>
      </fieldset>

      <fieldset>
        <legend>{t('Reminders & sound')}</legend>
        <p className="muted">{t('Remind me to take a break every…')}</p>
        <div className="row" role="radiogroup" aria-label={t('Reminder interval')}>
          {REMINDER_INTERVALS.map((n) => (
            <button
              type="button"
              key={n}
              role="radio"
              aria-checked={form.reminder_interval_minutes === n}
              className={`chip ${form.reminder_interval_minutes === n ? 'chip--on' : ''}`}
              onClick={() => setForm({ ...form, reminder_interval_minutes: n })}
            >
              {t('{n} min', { n })}
            </button>
          ))}
        </div>
        <label className="check">
          <input
            type="checkbox"
            checked={quietOn}
            onChange={(e) => setForm({ ...form, quiet_start: e.target.checked ? '12:30' : '', quiet_end: e.target.checked ? '13:30' : '' })}
          />{' '}
          {t('Quiet hours (for example lunch): no reminders')}
        </label>
        {(quietOn || form.quiet_start || form.quiet_end) && (
          <div className="row">
            <label className="field"><span>{t('Quiet from')}</span><input type="time" value={form.quiet_start} onChange={set('quiet_start')} /></label>
            <label className="field"><span>{t('Until')}</span><input type="time" value={form.quiet_end} onChange={set('quiet_end')} /></label>
          </div>
        )}
        {slots.length > 0 && (
          <p className="muted">
            {plural(slots.length, '{n} break a day: {times}', '{n} breaks a day: {times}', { times: slots.join(', ') })}
          </p>
        )}

        {calendarAvailable() && <label className="check">
          <input type="checkbox" checked={form.remind_after_meetings} onChange={set('remind_after_meetings')} />{' '}
          {t('Also remind me after meetings (Google Calendar)')}
        </label>}
        {calendarAvailable() && form.remind_after_meetings && (
          <>
            <label className="field">
              <span>{t('Minutes after a meeting ends')}</span>
              <input type="number" required min="0" max="60" value={form.meeting_buffer_minutes} onChange={set('meeting_buffer_minutes')} />
            </label>
            <p className="muted">{t('After saving, connect Google Calendar on the main screen. Your meetings stay in your browser.')}</p>
          </>
        )}

        <label className="check">
          <input type="checkbox" checked={form.sounds_enabled} onChange={set('sounds_enabled')} /> {t('Growth sounds and celebration')}
        </label>

        <div className="row">
          <label className="field"><span>{t('Snooze (minutes)')}</span><input type="number" required min="1" max="240" value={form.snooze_minutes} onChange={set('snooze_minutes')} /></label>
        </div>
        <label className="check"><input type="checkbox" checked={form.music_enabled} onChange={set('music_enabled')} /> {t('Music while doing the task')}</label>
        <p className="muted">
          {t('Browser notifications:')} <strong>{t(permission)}</strong>{' '}
          {permission === 'default' && (
            <button type="button" className="btn btn--ghost" onClick={async () => setPermission(await askNotificationPermission())}>
              {t('Allow')}
            </button>
          )}
          {permission === 'denied' && t('(turn them on in your browser’s site settings)')}
        </p>
      </fieldset>

      <fieldset>
        <legend>{t('Comfort & language')}</legend>
        <label className="field">
          <span>{t('Language')}</span>
          <select value={language} onChange={(e) => setLanguageChoice(e.target.value)}>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={prefs.largeText} onChange={(e) => setPrefs({ ...prefs, largeText: e.target.checked })} /> {t('Larger text')}
        </label>
        <label className="check">
          <input type="checkbox" checked={prefs.calmMotion} onChange={(e) => setPrefs({ ...prefs, calmMotion: e.target.checked })} />{' '}
          {t('Calmer motion (no bouncing or moving animations)')}
        </label>
        <p className="muted">{t("Saved on this device. Try the Seated stretch habit if you'd rather stay in your chair.")}</p>
      </fieldset>

      <Backup onRestored={onRestored} />

      {quietInvalid && <p className="hint">{t('Quiet hours need a start and an end, with the end after the start.')}</p>}
      {timeInvalid && !quietInvalid && <p className="hint">{t('Pick at least one workday, and working hours longer than the reminder interval.')}</p>}
      <div className="settings__actions">
        <button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button>
        <button type="submit" className="btn btn--primary" disabled={timeInvalid}>{t('Save')}</button>
      </div>

      <div className="danger settings__reset">
        {confirmReset ? (
          <>
            <span>{t('This deletes your buddy and all check-ins. Sure?')}</span>
            <button type="button" className="btn btn--danger" onClick={onReset}>{t('Yes, start over')}</button>
            <button type="button" className="btn" onClick={() => setConfirmReset(false)}>{t('No')}</button>
          </>
        ) : (
          <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(true)}>{t('Start over')}</button>
        )}
      </div>
    </form>
  )
}
