import { useState } from 'react'
import { t } from '../lib/i18n.js'
import { BellIcon } from './Icons.jsx'

// Shown after "Not today": a hug, an optional reflection note (DISCO-34)
// and the offer to send a browser reminder tomorrow.
export default function SkipPanel({ reminderTime, reminderDay = t('tomorrow'), onSaveNote, onRemindTomorrow, onClose, reminderSet, permission }) {
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)

  return (
    <section className="card skip" role="dialog" aria-label={t('Skipped for today')}>
      <h3>{t("That's okay. Rest is part of growing too.")}</h3>

      {!noteSaved && !writing && (
        <div className="row">
          <span>{t('Want to write down why?')}</span>
          <button className="btn btn--ghost" onClick={() => setWriting(true)}>{t('Add a note')}</button>
        </div>
      )}
      {writing && !noteSaved && (
        <form
          className="note-form"
          onSubmit={async (e) => {
            e.preventDefault()
            await onSaveNote(note)
            setNoteSaved(true)
          }}
        >
          <label className="field">
            <span>{t('What got in the way?')}</span>
            <textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} rows={3} />
          </label>
          <button className="btn" type="submit" disabled={!note.trim()}>{t('Save note')}</button>
        </form>
      )}
      {noteSaved && <p className="muted">{t('Note saved. Thanks for being honest with yourself.')}</p>}

      {reminderSet ? (
        <>
          <p className="success with-icon"><BellIcon />{t("I'll remind you {day} at {time}.", { day: reminderDay, time: reminderTime })}</p>
          {permission !== 'granted' && (
            <p className="hint">{t("Browser notifications are off, so keep this tab open and I'll show the reminder here.")}</p>
          )}
        </>
      ) : (
        <div className="row">
          <span>{t('Should I remind you {day}?', { day: reminderDay })}</span>
          <button className="btn btn--primary" onClick={onRemindTomorrow}><BellIcon />{t('Remind me {day} at {time}', { day: reminderDay, time: reminderTime })}</button>
        </div>
      )}

      <button className="btn btn--ghost" onClick={onClose}>{t('Close')}</button>
    </section>
  )
}
