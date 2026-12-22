// Saving a backup file from the app, and bringing one back.
import { createBackup, readBackup, restoreData } from '../engine/backup.js'
import { isoDate } from '../engine/dates.js'
import { getLanguage, setLanguage } from './i18n.js'
import { loadPrefs, savePrefs } from './prefs.js'

// A snooze or focus pause belongs to the moment, not to the restored progress.
const PAUSES = ['mindful-minion-snooze-until', 'deskbloom-focus-until']

// Downloads the backup (the desktop app asks where to put it) and returns the file's name.
export function downloadBackup() {
  const backup = createBackup({ prefs: loadPrefs(), language: getLanguage() })
  const name = `deskbloom-backup-${isoDate(new Date())}.json`
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  return name
}

export const openBackup = async (file) => readBackup(await file.text())

export function restoreBackup({ data, prefs, language }) {
  restoreData(data)
  PAUSES.forEach((key) => localStorage.removeItem(key))
  savePrefs({ largeText: Boolean(prefs.largeText), calmMotion: Boolean(prefs.calmMotion) })
  if (language) setLanguage(language)
}
