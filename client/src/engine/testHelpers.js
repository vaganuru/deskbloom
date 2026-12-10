// Helpers for the engine tests: a pretend clock, a quick profile and direct data edits.
import { vi } from 'vitest'
import { handleRequest } from './index.js'
import { loadData, nextId, saveData, setToken } from './store.js'

export const at = (iso) => vi.setSystemTime(new Date(iso))

export const call = (method, path, body) => handleRequest(method, path, body)

// The error a request throws, or a failure when it succeeds.
export function errorOf(fn) {
  try {
    fn()
  } catch (e) {
    return e
  }
  throw new Error('expected the request to fail')
}

// Onboarding with sensible defaults: Mon–Fri 09:00–17:00, water for 1 minute.
export function setup({ profile = {}, habit = {} } = {}) {
  const result = call('POST', '/profile', { profile: { name: 'Tester 1', ...profile }, habit: { kind: 'water', duration_minutes: 1, ...habit } })
  setToken(result.device_token)
  return result
}

export function edit(change) {
  const data = loadData()
  change(data)
  saveData(data)
  return data
}

export const data = () => loadData()

export function addHabit(d, attrs) {
  const habit = { id: nextId(d), kind: 'water', duration_minutes: 1, active: false, minions_grown: 0, remind_at: null, selected_on: null, created_at: new Date().toISOString(), ...attrs }
  d.habits.push(habit)
  return habit
}

export function addCheckIns(d, habit, count, attrs) {
  for (let i = 0; i < count; i++) {
    const status = attrs.status || 'done'
    d.checkIns.push({
      id: nextId(d),
      habit_id: habit.id,
      status,
      note: null,
      duration_minutes: status === 'done' ? habit.duration_minutes : 0,
      created_at: new Date().toISOString(),
      ...attrs,
    })
  }
}
