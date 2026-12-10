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

const DEFAULTS = { corner: 'bottom-right', position: null, pipHidden: false }

// Settings live in a small JSON file in the app's user-data folder.
function loadSettings(file) {
  try {
    const saved = JSON.parse(fs.readFileSync(file, 'utf8'))
    const settings = { ...DEFAULTS, ...saved }
    delete settings.serverUrl // from the versions that needed a server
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

// The DeskBloom app ships inside the desktop app and is served from app://deskbloom/.
const APP_ORIGIN = 'app://deskbloom'

// The file for a requested path inside the app folder. Paths that try to leave the
// folder, and paths that are not files (such as "/" or "/?view=corner"), get index.html.
function webFile(root, pathname) {
  const base = path.resolve(root)
  const index = path.join(base, 'index.html')
  let relative
  try {
    relative = decodeURIComponent(pathname || '/')
  } catch {
    return index
  }
  const file = path.resolve(base, '.' + path.posix.normalize('/' + relative.replace(/\\/g, '/')))
  if (!file.startsWith(base + path.sep)) return index
  try {
    return fs.statSync(file).isFile() ? file : index
  } catch {
    return index
  }
}

// Only DeskBloom's own pages open inside the app; every other link opens in the browser.
function isInternal(target) {
  try {
    const url = new URL(target)
    return `${url.protocol}//${url.host}` === APP_ORIGIN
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
  APP_ORIGIN,
  cornerPosition,
  onSomeScreen,
  loadSettings,
  saveSettings,
  webFile,
  isInternal,
  linuxAutostartEntry,
}
