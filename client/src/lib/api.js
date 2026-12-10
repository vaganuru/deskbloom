// The app's requests are answered on this device by DeskBloom's engine (src/engine):
// no server, no network, and the data never leaves the device.
import { ApiError, handleRequest } from '../engine/index.js'

export { ApiError }
export { clearToken, getToken, setToken } from '../engine/store.js'

export async function request(path, { method = 'GET', body } = {}) {
  // A copy, like sending it over the network, so callers can't share objects with the engine.
  const payload = body === undefined ? undefined : JSON.parse(JSON.stringify(body))
  return handleRequest(method, path, payload)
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
