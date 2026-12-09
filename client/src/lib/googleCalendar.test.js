import { calendarConfigured, connectCalendar, disconnectCalendar, fetchTodaysMeetings, savedToken } from './googleCalendar.js'

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  delete window.google
  sessionStorage.clear()
})

function fakeGoogle(response) {
  const requestAccessToken = vi.fn()
  window.google = {
    accounts: {
      oauth2: {
        initTokenClient: vi.fn(({ callback }) => {
          requestAccessToken.mockImplementation(() => callback(response))
          return { requestAccessToken }
        }),
      },
    },
  }
  return requestAccessToken
}

describe('Google Calendar', () => {
  it('needs a client id', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    expect(calendarConfigured()).toBe(false)
    await expect(connectCalendar()).rejects.toThrow(/not set up/)
  })

  it('connects and keeps the token for this browser session only', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-123')
    fakeGoogle({ access_token: 'tok', expires_in: 3600 })
    expect(calendarConfigured()).toBe(true)
    expect(await connectCalendar()).toBe('tok')
    expect(window.google.accounts.oauth2.initTokenClient).toHaveBeenCalledWith(
      expect.objectContaining({ client_id: 'client-123', scope: expect.stringContaining('calendar.events.readonly') }),
    )
    expect(savedToken()).toBe('tok')
    expect(savedToken(Date.now() + 2 * 3600 * 1000)).toBeNull()
    disconnectCalendar()
    expect(savedToken()).toBeNull()
  })

  it('reports a refused consent', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-123')
    fakeGoogle({ error: 'access_denied' })
    await expect(connectCalendar()).rejects.toThrow('access_denied')
  })

  it('loads the Google sign-in script when needed', async () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'client-123')
    const promise = connectCalendar()
    const script = document.querySelector('script[src*="accounts.google.com"]')
    expect(script).toBeTruthy()
    script.onerror()
    await expect(promise).rejects.toThrow(/Could not load/)
    script.remove()

    const second = connectCalendar()
    const script2 = document.querySelector('script[src*="accounts.google.com"]')
    fakeGoogle({ access_token: 'tok2', expires_in: 3600 })
    script2.onload()
    expect(await second).toBe('tok2')
    script2.remove()
  })

  it("reads today's timed meetings", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: () =>
        Promise.resolve({
          items: [
            { summary: 'Stand-up', end: { dateTime: '2026-12-09T09:30:00Z' } },
            { end: { dateTime: '2026-12-09T14:00:00Z' } },
            { summary: 'Holiday', end: { date: '2026-12-10' } },
            { summary: 'Cancelled', status: 'cancelled', end: { dateTime: '2026-12-09T15:00:00Z' } },
          ],
        }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const meetings = await fetchTodaysMeetings('tok', new Date(2026, 11, 9, 8))
    expect(meetings.map((m) => m.title)).toEqual(['Stand-up', 'Meeting'])
    expect(meetings[0].end).toEqual(new Date('2026-12-09T09:30:00Z'))
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toContain('calendars/primary/events')
    expect(url).toContain('singleEvents=true')
    expect(options.headers.Authorization).toBe('Bearer tok')
  })

  it('handles an empty calendar, an expired token and errors', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve({}) }))
    expect(await fetchTodaysMeetings('tok')).toEqual([])

    sessionStorage.setItem('mindful-minion-google-token', JSON.stringify({ access_token: 'old', expires_at: Date.now() + 1e6 }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 401 }))
    await expect(fetchTodaysMeetings('old')).rejects.toThrow(/expired/)
    expect(savedToken()).toBeNull()

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 500 }))
    await expect(fetchTodaysMeetings('tok')).rejects.toThrow(/Could not read/)
  })
})
