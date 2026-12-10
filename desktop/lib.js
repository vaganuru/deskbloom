// Small, testable helpers for the DeskBloom desktop app (no Electron needed).
const fs = require('fs')
const path = require('path')

const CORNERS = ['bottom-right', 'bottom-left', 'top-right', 'top-left']
const PIP_SIZE = { width: 190, height: 220 }
const MARGIN = 12

// Where the corner Pip sits on a screen's work area (the screen without the taskbar or dock).
function cornerPosition(workArea, corner = 'bottom-right', size = PIP_SIZE, margin = MARGIN) {
  const left = workArea.x + margin
  const right = workArea.x + workArea.width - size.width - margin
  const top = workArea.y + margin
  const bottom = workArea.y + workArea.height - size.height - margin
  const x = corner.endsWith('left') ? left : right
  const y = corner.startsWith('top') ? top : bottom
  return { x: Math.round(x), y: Math.round(y) }
}

// A saved position is used only if Pip would still be fully on one of the screens.
function onSomeScreen(position, workAreas, size = PIP_SIZE) {
  if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) return false
  return workAreas.some(
    (a) => position.x >= a.x && position.y >= a.y && position.x + size.width <= a.x + a.width && position.y + size.height <= a.y + a.height,
  )
}

const LOCAL_SERVER = 'http://localhost:3000'
// serverUrl stays empty until someone picks one, so a built-in address (server.json) can apply.
const DEFAULTS = { serverUrl: null, corner: 'bottom-right', position: null, pipHidden: false }

// Settings live in a small JSON file in the app's user-data folder.
function loadSettings(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
    const settings = { ...DEFAULTS, ...saved }
    if (!CORNERS.includes(settings.corner)) settings.corner = DEFAULTS.corner
    return settings
  } catch {
    return { ...DEFAULTS }
  }
}

function saveSettings(file, settings) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(settings, null, 2))
}

// Checks an address and keeps only its origin, e.g. "https://bloom.example.test".
function cleanServerUrl(raw) {
  const text = String(raw || '').trim()
  let url
  try {
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    throw new Error(`"${text}" is not a web address`)
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`DeskBloom needs an http or https address, not ${text}`)
  return url.origin
}

// The address that comes with a shared installer (server.json, written when it was built).
function bundledServerUrl(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')).serverUrl || null
  } catch {
    return null
  }
}

// The server's address: DESKBLOOM_URL first, then the one picked in the app,
// then the one built into the installer, and finally this computer.
function serverUrl(env, settings, bundled = null) {
  return cleanServerUrl(env.DESKBLOOM_URL || settings.serverUrl || bundled || LOCAL_SERVER)
}

// Only DeskBloom's own pages open inside the app; every other link opens in the browser.
function isInternal(target, server) {
  try {
    return new URL(target).origin === new URL(server).origin
  } catch {
    return false
  }
}

// Linux has no built-in "start at login" switch, so we write a standard autostart entry.
function linuxAutostartEntry(execPath) {
  return ['[Desktop Entry]', 'Type=Application', 'Name=DeskBloom', 'Comment=Little breaks with Pip', `Exec="${execPath}" --hidden`, 'X-GNOME-Autostart-enabled=true', ''].join('\n')
}

module.exports = {
  CORNERS,
  PIP_SIZE,
  DEFAULTS,
  LOCAL_SERVER,
  cornerPosition,
  onSomeScreen,
  loadSettings,
  saveSettings,
  cleanServerUrl,
  bundledServerUrl,
  serverUrl,
  isInternal,
  linuxAutostartEntry,
}
