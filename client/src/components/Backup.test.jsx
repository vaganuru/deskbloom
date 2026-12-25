import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from '../App.jsx'
import { setup } from '../engine/testHelpers.js'
import { loadData } from '../engine/store.js'
import { getLanguage, setLanguage } from '../lib/i18n.js'
import { loadPrefs, savePrefs } from '../lib/prefs.js'

// The whole app with its real engine: save a file, lose everything, bring it back.
let saved
beforeEach(() => {
  saved = null
  URL.createObjectURL = vi.fn((blob) => {
    saved = blob
    return 'blob:backup'
  })
  URL.revokeObjectURL = vi.fn()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  setLanguage('en')
  savePrefs({ largeText: false, calmMotion: false })
})

const pick = (file) => fireEvent.change(screen.getByTestId('backup-file'), { target: { files: [file] } })
const asFile = async (blob) => new File([await blob.text()], 'backup.json')

async function saveFromSettings() {
  fireEvent.click(await screen.findByLabelText('Open settings'))
  fireEvent.click(screen.getByText('Save a backup file'))
  expect(screen.getByText(/Look for deskbloom-backup-\d{4}-\d\d-\d\d\.json/)).toBeInTheDocument()
  return asFile(saved)
}

describe('Backup', () => {
  it('restores from the welcome screen after the data was cleared', async () => {
    setup({ profile: { name: 'Asha' } })
    savePrefs({ largeText: true })
    const app = render(<App />)
    const file = await saveFromSettings()
    app.unmount()
    localStorage.clear()

    render(<App />)
    expect(await screen.findByText(/Welcome to/)).toBeInTheDocument()
    pick(file)
    expect(await screen.findByText('Hi Asha!')).toBeInTheDocument()
    expect(loadPrefs().largeText).toBe(true)
  })

  it('asks before replacing progress in Settings, and brings back the language', async () => {
    setup({ profile: { name: 'Asha' } })
    render(<App />)
    const file = new File([JSON.stringify({ ...JSON.parse(await (await saveFromSettings()).text()), language: 'fr' })], 'b.json')
    setup({ profile: { name: 'Someone else' } })

    pick(file)
    expect(await screen.findByText(/Replace everything on this device/)).toBeInTheDocument()
    fireEvent.click(screen.getAllByText('Cancel')[0])
    expect(loadData().profile.name).toBe('Someone else')

    pick(file)
    fireEvent.click(await screen.findByText('Restore this backup'))
    await waitFor(() => expect(screen.getByText(/Asha/)).toBeInTheDocument())
    expect(loadData().profile.name).toBe('Asha')
    expect(getLanguage()).toBe('fr')
  })

  it('explains a wrong file and leaves everything alone', async () => {
    setup({ profile: { name: 'Asha' } })
    render(<App />)
    fireEvent.click(await screen.findByLabelText('Open settings'))
    pick(new File(['holiday photos'], 'x.json'))
    expect(await screen.findByRole('alert')).toHaveTextContent("This file isn't a DeskBloom backup.")
    expect(loadData().profile.name).toBe('Asha')
  })
})
