// A backup file holds everything DeskBloom remembers, so it can come back after the
// browser's data is cleared or on another computer. It is a file the person keeps;
// nothing is sent anywhere.
import { t } from '../lib/i18n.js'
import { isoDate, parseDate } from './dates.js'
import { PROFILE_DEFAULTS, habitErrors, permittedProfile, profileErrors } from './profile.js'
import { clearToken, emptyData, getToken, loadData, newToken, saveData, setToken } from './store.js'

const APP = 'deskbloom'
export const BACKUP_VERSION = 1

// The backup as a plain object. The device's key stays out: it belongs to this device.
export function createBackup(extras = {}) {
  const { profile, habits, checkIns } = loadData()
  const { device_token: _key, ...rest } = profile
  return { app: APP, backup_version: BACKUP_VERSION, saved_at: new Date().toISOString(), profile: rest, habits, check_ins: checkIns, ...extras }
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v)
const isId = (v) => Number.isInteger(v) && v > 0
const isMoment = (v) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
const isDay = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && isoDate(parseDate(v)) === v
const isCount = (v) => Number.isInteger(v) && v >= 0
const isNote = (v) => v === null || (typeof v === 'string' && v.length <= 500)
const isMissingOr = (check) => (v) => v === null || v === undefined || check(v)
const uniqueIds = (list) => new Set(list.map((x) => x.id)).size === list.length

const validHabit = (h) =>
  isObject(h) && isId(h.id) && habitErrors(h).length === 0 && typeof h.active === 'boolean' && isCount(h.minions_grown) &&
  isMissingOr(isMoment)(h.remind_at) && isMissingOr(isDay)(h.selected_on) && isMoment(h.created_at)

const validCheckIn = (habitIds) => (c) =>
  isObject(c) && isId(c.id) && habitIds.has(c.habit_id) && isDay(c.on_date) && ['done', 'skipped'].includes(c.status) &&
  isNote(c.note ?? null) && isCount(c.duration_minutes) && isMoment(c.created_at)

const damaged = () => new Error(t('This backup could not be restored, so nothing was changed.'))

// Reads a backup file's text and checks all of it before anything is replaced.
export function readBackup(text) {
  let file
  try {
    file = JSON.parse(text)
  } catch {
    file = null
  }
  if (!isObject(file) || file.app !== APP) throw new Error(t("This file isn't a DeskBloom backup."))
  if (file.backup_version > BACKUP_VERSION) throw new Error(t('This backup comes from a newer DeskBloom. Update the app, then try again.'))

  const { habits, check_ins: checkIns } = file
  if (!isObject(file.profile) || !isMoment(file.profile.created_at) || !isMoment(file.saved_at)) throw damaged()
  if (!Array.isArray(habits) || !habits.every(validHabit) || !uniqueIds(habits)) throw damaged()
  if (habits.filter((h) => h.active).length !== 1) throw damaged()
  if (!Array.isArray(checkIns) || !checkIns.every(validCheckIn(new Set(habits.map((h) => h.id)))) || !uniqueIds(checkIns)) throw damaged()
  const profile = { ...PROFILE_DEFAULTS, ...permittedProfile(file.profile) }
  if (profileErrors(profile).length) throw damaged()

  return {
    savedAt: new Date(file.saved_at),
    breaks: checkIns.filter((c) => c.status === 'done').length,
    prefs: isObject(file.prefs) ? file.prefs : {},
    language: file.language,
    data: {
      ...emptyData(),
      profile: { ...profile, created_at: file.profile.created_at },
      habits,
      checkIns,
      nextId: [...habits, ...checkIns].reduce((max, x) => Math.max(max, x.id), 0) + 1,
    },
  }
}

// Replaces this device's data with a backup that readBackup accepted. A device that is
// already set up keeps its key, so the swap is a single write that works or changes nothing.
export function restoreData(data) {
  const known = getToken()
  const key = known || newToken()
  try {
    if (!known) setToken(key)
    saveData({ ...data, profile: { ...data.profile, device_token: key } })
  } catch {
    if (!known) clearToken()
    throw damaged()
  }
}
