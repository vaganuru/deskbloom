import { useState } from 'react'

// Shown after "Not today": a hug, an optional reflection note (DISCO-34)
// and the offer to send a browser reminder tomorrow.
export default function SkipPanel({ reminderTime, reminderDay = 'tomorrow', onSaveNote, onRemindTomorrow, onClose, reminderSet, permission }) {
  const [writing, setWriting] = useState(false)
  const [note, setNote] = useState('')
  const [noteSaved, setNoteSaved] = useState(false)

  return (
    <section className="card skip" role="dialog" aria-label="Skipped for today">
      <h3>That's okay. Rest is part of growing too. 🤗</h3>

      {!noteSaved && !writing && (
        <div className="row">
          <span>Want to write down why?</span>
          <button className="btn btn--ghost" onClick={() => setWriting(true)}>Add a note</button>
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
            <span>What got in the way?</span>
            <textarea value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} rows={3} />
          </label>
          <button className="btn" type="submit" disabled={!note.trim()}>Save note</button>
        </form>
      )}
      {noteSaved && <p className="muted">Note saved. Thanks for being honest with yourself.</p>}

      {reminderSet ? (
        <>
          <p className="success">🔔 I'll remind you {reminderDay} at {reminderTime}.</p>
          {permission !== 'granted' && (
            <p className="hint">Browser notifications are off, so keep this tab open and I'll show the reminder here.</p>
          )}
        </>
      ) : (
        <div className="row">
          <span>Should I remind you {reminderDay}?</span>
          <button className="btn btn--primary" onClick={onRemindTomorrow}>🔔 Remind me {reminderDay} at {reminderTime}</button>
        </div>
      )}

      <button className="btn btn--ghost" onClick={onClose}>Close</button>
    </section>
  )
}
