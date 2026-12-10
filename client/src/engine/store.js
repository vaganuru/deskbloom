// Everything DeskBloom remembers lives on this device, in one localStorage entry.
// No account and no server: the profile, its habits and every check-in stay here.
const DATA_KEY = 'deskbloom-data'
const TOKEN_KEY = 'mindful-minion-device-token'

// This device's key to its profile, set when onboarding finishes.
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export const emptyData = () => ({ version: 1, profile: null, habits: [], checkIns: [], nextId: 1 })

export function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY))
    return saved && typeof saved === 'object' ? { ...emptyData(), ...saved } : emptyData()
  } catch {
    return emptyData()
  }
}

export const saveData = (data) => localStorage.setItem(DATA_KEY, JSON.stringify(data))

export const nextId = (data) => data.nextId++

export function newToken() {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}
