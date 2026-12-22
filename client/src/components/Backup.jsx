import { useRef, useState } from 'react'
import { downloadBackup, openBackup, restoreBackup } from '../lib/backup.js'
import { getLanguage, t } from '../lib/i18n.js'

// Picks a backup file and restores it. Where there is progress to lose, it asks first.
export function RestoreBackup({ onRestored, confirm = false }) {
  const input = useRef(null)
  const [backup, setBackup] = useState(null)
  const [error, setError] = useState(null)

  function restore(chosen) {
    try {
      restoreBackup(chosen)
    } catch (e) {
      setBackup(null)
      setError(e.message)
      return
    }
    onRestored()
  }

  async function pick(e) {
    const file = e.target.files[0]
    // So the same file can be picked again.
    e.target.value = ''
    if (!file) return
    setError(null)
    setBackup(null)
    try {
      const chosen = await openBackup(file)
      if (confirm) setBackup(chosen)
      else restore(chosen)
    } catch (problem) {
      setError(problem.message)
    }
  }

  return (
    <>
      <input ref={input} type="file" accept=".json,application/json" hidden data-testid="backup-file" onChange={pick} />
      {backup ? (
        <>
          <p className="hint" role="status">
            {t('Replace everything on this device with the backup from {date}? Breaks in the backup: {n}.', {
              date: backup.savedAt.toLocaleDateString(getLanguage(), { dateStyle: 'long' }),
              n: backup.breaks,
            })}
          </p>
          <div className="row">
            <button type="button" className="btn" onClick={() => setBackup(null)}>{t('Cancel')}</button>
            <button type="button" className="btn btn--danger" onClick={() => restore(backup)}>{t('Restore this backup')}</button>
          </div>
        </>
      ) : (
        <div className="row">
          <button type="button" className="btn btn--ghost" onClick={() => input.current.click()}>{t('Restore from a backup file')}</button>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

// Settings: save everything to a file, or bring it back from one.
export default function Backup({ onRestored }) {
  const [savedAs, setSavedAs] = useState(null)
  return (
    <fieldset>
      <legend>{t('Backup')}</legend>
      <p className="muted">
        {t('Your progress is only on this device. Save a backup file now and then and keep it somewhere safe, so you can bring Pip back. The file includes your name and notes.')}
      </p>
      <div className="row">
        <button type="button" className="btn" onClick={() => setSavedAs(downloadBackup())}>{t('Save a backup file')}</button>
      </div>
      {savedAs && <p className="muted" role="status">{t('Look for {file} in your downloads, or where you chose to save it.', { file: savedAs })}</p>}
      <RestoreBackup onRestored={onRestored} confirm />
    </fieldset>
  )
}
