// The app's clock. In test mode a tester can move it to another day or time; the
// simulated clock keeps ticking from there, and the server is told via X-Test-Time.
const OFFSET_KEY = 'mindful-minion-test-offset'

const offset = () => Number(localStorage.getItem(OFFSET_KEY) || 0)

export const now = () => new Date(Date.now() + offset())
export const isSimulated = () => offset() !== 0

export function setSimulatedTime(date) {
  localStorage.setItem(OFFSET_KEY, String(date.getTime() - Date.now()))
}

export function useRealTime() {
  localStorage.removeItem(OFFSET_KEY)
}
