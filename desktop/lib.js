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

const DEFAULTS = { serverUrl: 'http://localhost:3000', corner: 'bottom-right', position: null, pipHidden: false }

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

// The server's address: the DESKBLOOM_URL setting wins, then the saved one. No trailing slash.
function serverUrl(env, settings) {
  const raw = (env.DESKBLOOM_URL || settings.serverUrl || DEFAULTS.serverUrl).trim()
  const url = new URL(raw)
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`DeskBloom needs an http or https address, not ${raw}`)
  return url.origin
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
  return ['[Desktop Entry]', 'Type=Application', 'Name=DeskBloom', 'Comment=Little breaks with Pip', `Exec="${execPath}"`, 'X-GNOME-Autostart-enabled=true', ''].join('\n')
}

module.exports = { CORNERS, PIP_SIZE, DEFAULTS, cornerPosition, onSomeScreen, loadSettings, saveSettings, serverUrl, isInternal, linuxAutostartEntry }
