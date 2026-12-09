import { api, ApiError, clearToken, getToken, request, setToken } from './api.js'

function mockFetch(status, body) {
  const fetchMock = vi.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    json: () => (body === undefined ? Promise.reject(new Error('no body')) : Promise.resolve(body)),
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => vi.unstubAllGlobals())

describe('api', () => {
  it('stores the device token', () => {
    setToken('abc')
    expect(getToken()).toBe('abc')
    clearToken()
    expect(getToken()).toBeNull()
  })

  it('sends the token, time zone and JSON body', async () => {
    setToken('tok')
    const fetchMock = mockFetch(201, { ok: true })
    await api.checkIn('done')
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/check_ins')
    expect(options.method).toBe('POST')
    expect(options.headers['X-Device-Token']).toBe('tok')
    expect(options.headers['X-Time-Zone']).toBeTruthy()
    expect(JSON.parse(options.body)).toEqual({ status: 'done' })
  })

  it('omits the token and body when not needed', async () => {
    const fetchMock = mockFetch(200, { habits: [] })
    await api.catalog()
    const [, options] = fetchMock.mock.calls[0]
    expect(options.headers['X-Device-Token']).toBeUndefined()
    expect(options.body).toBeUndefined()
  })

  it('returns null for 204', async () => {
    mockFetch(204)
    expect(await api.deleteProfile()).toBeNull()
  })

  it('throws ApiError with server messages', async () => {
    mockFetch(422, { errors: ['Bad time'] })
    await expect(request('/profile', { method: 'PATCH', body: {} })).rejects.toMatchObject({ status: 422, messages: ['Bad time'] })
  })

  it('throws a fallback message when the body is not JSON', async () => {
    mockFetch(500)
    const error = await request('/profile').catch((e) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error.message).toBe('Something went wrong')
  })

  it('uses a single error field too', async () => {
    mockFetch(401, { error: 'Unknown device' })
    await expect(api.dashboard()).rejects.toThrow('Unknown device')
  })

  it('has every endpoint', async () => {
    const fetchMock = mockFetch(200, {})
    await api.createProfile({}, { kind: 'water' })
    await api.updateProfile({ name: 'x' })
    await api.updateHabit({ duration_minutes: 2 })
    await api.report('month')
    await api.addNote(5, 'busy')
    await api.remindAt('2026-12-10T10:00:00Z')
    await api.cancelReminder()
    expect(fetchMock.mock.calls.map(([url, o]) => `${o.method} ${url}`)).toEqual([
      'POST /api/v1/profile', 'PATCH /api/v1/profile', 'PATCH /api/v1/habit', 'GET /api/v1/report?period=month',
      'PATCH /api/v1/check_ins/5', 'POST /api/v1/habit/reminder', 'DELETE /api/v1/habit/reminder',
    ])
  })
})

describe('api in test mode', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends the simulated time and has the test endpoints', async () => {
    localStorage.setItem('mindful-minion-test-offset', String(24 * 3600 * 1000))
    const fetchMock = vi.fn().mockResolvedValue({ status: 200, ok: true, json: () => Promise.resolve({}) })
    vi.stubGlobal('fetch', fetchMock)
    await api.sampleHistory()
    await api.resetToday()
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/test_mode/sample_history')
    expect(JSON.parse(options.body)).toEqual({ days: 30 })
    expect(new Date(options.headers['X-Test-Time']).getTime() - Date.now()).toBeGreaterThan(23 * 3600 * 1000)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/test_mode/today')
    expect(fetchMock.mock.calls[1][1].method).toBe('DELETE')
  })
})
