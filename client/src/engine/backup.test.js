import { createBackup, readBackup, restoreData } from './backup.js'
import { loadData } from './store.js'
import { at, call, edit, setup } from './testHelpers.js'

beforeEach(() => {
  vi.useFakeTimers()
  at('2026-12-09T10:00:00')
  setup({ profile: { quiet_start: '12:30', quiet_end: '13:30', mix_kinds: ['walk'] } })
  call('POST', '/check_ins', { status: 'done' })
  at('2026-12-10T10:00:00')
  call('POST', '/check_ins', { status: 'skipped', note: 'Deadline day' })
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.useRealTimers()
})

const fileText = (change = () => {}) => {
  const backup = JSON.parse(JSON.stringify(createBackup()))
  change(backup)
  return JSON.stringify(backup)
}

describe('backup', () => {
  it('brings everything back on a device that was cleared', () => {
    const dashboard = call('GET', '/profile')
    const report = call('GET', '/report?period=month')
    const text = fileText()
    localStorage.clear()

    const backup = readBackup(text)
    expect(backup.breaks).toBe(1)
    restoreData(backup.data)
    expect(call('GET', '/profile')).toEqual(dashboard)
    expect(call('GET', '/report?period=month')).toEqual(report)
  })

  it("keeps the device's key out of the file", () => {
    expect(fileText()).not.toContain(loadData().profile.device_token)
  })

  it('replaces newer progress, and new check-ins get fresh ids', () => {
    const text = fileText()
    at('2026-12-11T10:00:00')
    call('POST', '/check_ins', { status: 'done' })
    restoreData(readBackup(text).data)
    expect(loadData().checkIns).toHaveLength(2)
    call('POST', '/check_ins', { status: 'done' })
    const { habits, checkIns } = loadData()
    const ids = [...habits, ...checkIns].map((x) => x.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it.each(['', 'hello', 'null', '[]', '{"app":"other"}'])('refuses a file that is not a backup: %s', (text) => {
    expect(() => readBackup(text)).toThrow("This file isn't a DeskBloom backup.")
  })

  it('refuses a backup from a newer version', () => {
    expect(() => readBackup(fileText((b) => (b.backup_version = 2)))).toThrow(/newer DeskBloom/)
  })

  it.each([
    ['no profile', (b) => delete b.profile],
    ['bad hours', (b) => (b.profile.work_end = '08:00')],
    ['no habits', (b) => (b.habits = [])],
    ['an unknown habit', (b) => (b.habits[0].kind = 'juggling')],
    ['a repeated id', (b) => b.check_ins.push(b.check_ins[0])],
    ['a check-in for a missing habit', (b) => (b.check_ins[0].habit_id = 999)],
    ['an impossible date', (b) => (b.check_ins[0].on_date = '2026-02-31')],
    ['check-ins that are not a list', (b) => (b.check_ins = 'none')],
  ])('refuses a damaged backup: %s', (_, change) => {
    expect(() => readBackup(fileText(change))).toThrow(/could not be restored/)
  })

  it.each([true, false])('changes nothing when the device is out of space (set up before: %s)', (known) => {
    const { data } = readBackup(fileText())
    edit((d) => (d.profile.name = 'Still here'))
    if (!known) localStorage.clear()
    const before = { ...localStorage }
    const write = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (key, value) {
      if (key === 'deskbloom-data') throw new DOMException('full', 'QuotaExceededError')
      return write.call(this, key, value)
    })
    expect(() => restoreData(data)).toThrow(/could not be restored/)
    expect({ ...localStorage }).toEqual(before)
  })
})
