import { askNotificationPermission, notificationPermission, notificationsSupported, scheduleAt, showNotification } from './notifications.js'

function installNotification(permission, requestResult = 'granted') {
  const created = []
  const Fake = vi.fn(function (title, options) {
    this.title = title
    this.options = options
    this.close = vi.fn()
    created.push(this)
  })
  Fake.permission = permission
  Fake.requestPermission = vi.fn().mockResolvedValue(requestResult)
  vi.stubGlobal('Notification', Fake)
  return { Fake, created }
}

afterEach(() => vi.unstubAllGlobals())

describe('notifications', () => {
  it('reports unsupported browsers', async () => {
    vi.stubGlobal('Notification', undefined)
    delete window.Notification
    expect(notificationsSupported()).toBe(false)
    expect(notificationPermission()).toBe('unsupported')
    expect(await askNotificationPermission()).toBe('unsupported')
    expect(showNotification('a', 'b')).toBeNull()
  })

  it('asks for permission only when undecided', async () => {
    const { Fake } = installNotification('default', 'granted')
    expect(await askNotificationPermission()).toBe('granted')
    Fake.permission = 'denied'
    expect(await askNotificationPermission()).toBe('denied')
    expect(Fake.requestPermission).toHaveBeenCalledTimes(1)
  })

  it('shows a notification when allowed and focuses the tab on click', () => {
    const { created } = installNotification('granted')
    const focus = vi.spyOn(window, 'focus').mockImplementation(() => {})
    showNotification('Pip says hi', 'Drink water')
    expect(created[0].title).toBe('Pip says hi')
    created[0].onclick()
    expect(focus).toHaveBeenCalled()
    expect(created[0].close).toHaveBeenCalled()
  })

  it('can show a silent notification', () => {
    const { created } = installNotification('granted')
    showNotification('Time to stretch', 'Roll your shoulders', { silent: true })
    expect(created[0].options.silent).toBe(true)
  })

  it('does nothing when denied', () => {
    installNotification('denied')
    expect(showNotification('x', 'y')).toBeNull()
  })

  it('opens the full app from a reminder of the desktop app', () => {
    const { created } = installNotification('granted')
    window.deskbloom = { openMain: vi.fn() }
    showNotification('x', 'y').onclick()
    expect(window.deskbloom.openMain).toHaveBeenCalled()
    delete window.deskbloom
    expect(created).toHaveLength(1)
  })

  it('comes on time after the computer slept and its timers stood still', () => {
    vi.useFakeTimers()
    const fn = vi.fn()
    const start = Date.now()
    scheduleAt(new Date(start + 60 * 60_000), fn, start)
    vi.setSystemTime(start + 59.9 * 60_000) // the clock moved on, the timers did not
    vi.advanceTimersByTime(30_000)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  it('schedules and cancels a callback', () => {
    vi.useFakeTimers()
    const fn = vi.fn()
    const now = Date.now()
    scheduleAt(new Date(now + 1000), fn, now)
    vi.advanceTimersByTime(1000)
    expect(fn).toHaveBeenCalledTimes(1)
    const cancel = scheduleAt(new Date(now + 1000), fn, now)
    cancel()
    vi.advanceTimersByTime(2000)
    expect(fn).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })
})
