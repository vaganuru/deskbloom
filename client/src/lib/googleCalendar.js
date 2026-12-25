// Google Calendar, read-only, entirely in the browser. The access token and the
// meetings never go to our server: only end times are used to schedule reminders.
import { desktop } from './desktop.js'

const SCOPE = 'https://www.googleapis.com/auth/calendar.events.readonly'
const GIS_SRC = 'https://accounts.google.com/gsi/client'
const TOKEN_KEY = 'mindful-minion-google-token'

export const clientId = () => import.meta.env.VITE_GOOGLE_CLIENT_ID || ''
export const calendarConfigured = () => Boolean(clientId())
// Google's sign-in only accepts pages on the web, so the desktop app can't offer it.
export const calendarAvailable = () => calendarConfigured() && !desktop()

function loadScript() {
  if (window.google?.accounts?.oauth2) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = GIS_SRC
    script.async = true
    script.onload = resolve
    script.onerror = () => reject(new Error('Could not load Google sign-in'))
    document.head.appendChild(script)
  })
}

export function savedToken(now = Date.now()) {
  const raw = sessionStorage.getItem(TOKEN_KEY)
  if (!raw) return null
  const token = JSON.parse(raw)
  return token.expires_at > now ? token.access_token : null
}

export function disconnectCalendar() {
  sessionStorage.removeItem(TOKEN_KEY)
}

// Opens Google's consent popup and resolves with an access token.
export async function connectCalendar() {
  if (!calendarConfigured()) throw new Error('Google Calendar is not set up for this app yet')
  await loadScript()
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: clientId(),
      scope: SCOPE,
      callback: (response) => {
        if (response.error) return reject(new Error(response.error_description || response.error))
        const expiresAt = Date.now() + (Number(response.expires_in) - 60) * 1000
        sessionStorage.setItem(TOKEN_KEY, JSON.stringify({ access_token: response.access_token, expires_at: expiresAt }))
        return resolve(response.access_token)
      },
    })
    client.requestAccessToken()
  })
}

// Today's timed meetings from the primary calendar, as [{ title, end: Date }].
export async function fetchTodaysMeetings(token, now = new Date()) {
  const dayStart = new Date(now)
  dayStart.setHours(0, 0, 0, 0)
  const dayEnd = new Date(dayStart)
  dayEnd.setDate(dayEnd.getDate() + 1)
  const params = new URLSearchParams({
    timeMin: dayStart.toISOString(),
    timeMax: dayEnd.toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '50',
  })
  const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
  if (response.status === 401) {
    disconnectCalendar()
    throw new Error('Google Calendar session expired. Please connect again.')
  }
  if (!response.ok) throw new Error('Could not read your Google Calendar')
  const data = await response.json()
  return (data.items || [])
    .filter((e) => e.end?.dateTime && e.status !== 'cancelled')
    .map((e) => ({ title: e.summary || 'Meeting', end: new Date(e.end.dateTime) }))
}
