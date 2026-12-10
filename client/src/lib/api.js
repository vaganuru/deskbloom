import { isSimulated, now } from './clock.js'
import { getLanguage, t } from './i18n.js'

const TOKEN_KEY = 'mindful-minion-device-token'

export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export class ApiError extends Error {
  constructor(status, messages) {
    super(messages.join(', '))
    this.status = status
    this.messages = messages
  }
}

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export async function request(path, { method = 'GET', body } = {}) {
  const headers = { Accept: 'application/json', 'X-Time-Zone': timeZone(), 'X-Language': getLanguage() }
  const token = getToken()
  if (token) headers['X-Device-Token'] = token
  if (isSimulated()) headers['X-Test-Time'] = now().toISOString()
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  const response = await fetch(`/api/v1${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  if (response.status === 204) return null
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(response.status, data.errors || [data.error || t('Something went wrong')])
  }
  return data
}

export const api = {
  catalog: () => request('/catalog'),
  dashboard: () => request('/profile'),
  createProfile: (profile, habit) => request('/profile', { method: 'POST', body: { profile, habit } }),
  updateProfile: (profile) => request('/profile', { method: 'PATCH', body: { profile } }),
  deleteProfile: () => request('/profile', { method: 'DELETE' }),
  updateHabit: (habit) => request('/habit', { method: 'PATCH', body: { habit } }),
  report: (period) => request(`/report?period=${period}`),
  sampleHistory: (days = 30) => request('/test_mode/sample_history', { method: 'POST', body: { days } }),
  resetToday: () => request('/test_mode/today', { method: 'DELETE' }),
  checkIn: (status, note) => request('/check_ins', { method: 'POST', body: { status, note } }),
  addNote: (id, note) => request(`/check_ins/${id}`, { method: 'PATCH', body: { note } }),
  remindAt: (remindAt) => request('/habit/reminder', { method: 'POST', body: { remind_at: remindAt } }),
  cancelReminder: () => request('/habit/reminder', { method: 'DELETE' }),
}
