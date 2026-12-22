// DeskBloom for Windows, macOS and Linux: Pip sits in a corner of the screen, always on top,
// and the full app opens in its own window. The DeskBloom app ships inside (the web/
// folder) and keeps everything on this computer: no server, no account, works offline.
const { app, BrowserWindow, Menu, Notification, Tray, ipcMain, nativeImage, net, protocol, screen, shell } = require('electron')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { pathToFileURL } = require('url')
const {
  APP_ORIGIN,
  CORNERS,
  PIP_SIZE,
  cornerPosition,
  onSomeScreen,
  loadSettings,
  saveSettings,
  webFile,
  isInternal,
  linuxAutostartEntry,
} = require('./lib.js')

// A smoke test keeps its data in its own folder, apart from the real DeskBloom.
if (process.env.DESKBLOOM_SMOKE) app.setPath('userData', path.join(process.env.DESKBLOOM_SMOKE, 'data'))
const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json')
const ICON = path.join(__dirname, 'build', 'icon.png')
const WEB_DIR = path.join(__dirname, 'web')
const MAIN_PAGE = `${APP_ORIGIN}/`
const PIP_PAGE = `${APP_ORIGIN}/?view=corner`
// Started with the computer: only Pip appears. Started by the user: the full app opens too.
const AT_LOGIN_FLAG = '--hidden'
const startedAtLogin = process.argv.includes(AT_LOGIN_FLAG)
const CORNER_LABELS = { 'bottom-right': 'Bottom right', 'bottom-left': 'Bottom left', 'top-right': 'Top right', 'top-left': 'Top left' }

let settings = loadSettings(SETTINGS_FILE)
let mainWindow = null
let pipWindow = null
let tray = null
let quitting = false

// app://deskbloom/ is a proper, secure web address for the bundled app, so its saved
// data, notifications and the link between the two windows work like on a website.
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }])

// One DeskBloom at a time: starting it again just shows the open one.
if (!app.requestSingleInstanceLock()) app.quit()
app.on('second-instance', () => bringMainToFront())

// Smoke tests capture window pictures; software drawing keeps that steady on any machine.
if (process.env.DESKBLOOM_SMOKE) app.disableHardwareAcceleration()

// Windows shows this name and icon on notifications.
app.setAppUserModelId('app.deskbloom')

function save() {
  saveSettings(SETTINGS_FILE, settings)
}

const webPreferences = { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true, nodeIntegration: false }

// Links to other sites open in the normal browser, never inside DeskBloom.
function keepInside(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!isInternal(url) && /^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (isInternal(url)) return
    event.preventDefault()
    if (/^https?:/.test(url)) shell.openExternal(url)
  })
}

function createMain() {
  mainWindow = new BrowserWindow({
    width: 460,
    height: 820,
    minWidth: 360,
    minHeight: 520,
    show: false,
    title: 'DeskBloom',
    icon: ICON,
    autoHideMenuBar: true,
    backgroundColor: '#f5f7f5',
    webPreferences,
  })
  keepInside(mainWindow)
  // Closing the window keeps DeskBloom running with Pip in the corner.
  mainWindow.on('close', (event) => {
    if (quitting) return
    event.preventDefault()
    mainWindow.hide()
  })
  mainWindow.loadURL(MAIN_PAGE)
}

function showMain() {
  if (!mainWindow || mainWindow.isDestroyed()) createMain()
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

// Windows keeps a newly started app behind the window that started it (such as the
// installer's Finish page). Pin the window on top for a moment so it comes to the front.
function bringMainToFront() {
  showMain()
  mainWindow.setAlwaysOnTop(true)
  mainWindow.moveTop()
  app.focus({ steal: true })
  mainWindow.focus()
  setTimeout(() => {
    if (!mainWindow.isDestroyed()) mainWindow.setAlwaysOnTop(false)
  }, 1500)
}

function pipPosition() {
  const areas = screen.getAllDisplays().map((d) => d.workArea)
  if (onSomeScreen(settings.position, areas)) return settings.position
  return cornerPosition(screen.getPrimaryDisplay().workArea, settings.corner)
}

function createPip() {
  const { x, y } = pipPosition()
  pipWindow = new BrowserWindow({
    ...PIP_SIZE,
    x,
    y,
    frame: false,
    transparent: true,
    backgroundColor: '#00000000',
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    hasShadow: false,
    alwaysOnTop: true,
    show: false,
    title: 'Pip',
    icon: ICON,
    webPreferences,
  })
  pipWindow.setAlwaysOnTop(true, 'floating')
  pipWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: false })
  keepInside(pipWindow)
  pipWindow.once('ready-to-show', () => !settings.pipHidden && pipWindow.showInactive())
  // Remember where Pip was dragged to.
  pipWindow.on('moved', () => {
    const [px, py] = pipWindow.getPosition()
    settings.position = { x: px, y: py }
    save()
  })
  pipWindow.loadURL(PIP_PAGE)
}

function moveToCorner(corner) {
  settings.corner = corner
  settings.position = null
  save()
  const { x, y } = cornerPosition(screen.getPrimaryDisplay().workArea, corner)
  pipWindow.setPosition(x, y)
}

function setPipHidden(hidden) {
  settings.pipHidden = hidden
  save()
  if (hidden) pipWindow.hide()
  else pipWindow.showInactive()
  refreshMenus()
}

// Start with the computer: a switch on Windows and macOS, an autostart entry on Linux.
const linuxAutostartFile = () => path.join(os.homedir(), '.config', 'autostart', 'deskbloom.desktop')

function startsAtLogin() {
  if (process.platform === 'linux') return fs.existsSync(linuxAutostartFile())
  return app.getLoginItemSettings({ args: [AT_LOGIN_FLAG] }).openAtLogin
}

function setStartAtLogin(on) {
  if (process.platform === 'linux') {
    const file = linuxAutostartFile()
    if (on) {
      fs.mkdirSync(path.dirname(file), { recursive: true })
      fs.writeFileSync(file, linuxAutostartEntry(process.env.APPIMAGE || process.execPath))
    } else if (fs.existsSync(file)) fs.rmSync(file)
  } else {
    app.setLoginItemSettings({ openAtLogin: on, args: [AT_LOGIN_FLAG] })
  }
  refreshMenus()
}

function buildMenu() {
  return Menu.buildFromTemplate([
    { label: 'Open DeskBloom', click: showMain },
    { label: settings.pipHidden ? 'Show Pip' : 'Hide Pip', click: () => setPipHidden(!settings.pipHidden) },
    {
      label: 'Move Pip to',
      submenu: CORNERS.map((corner) => ({ label: CORNER_LABELS[corner], click: () => moveToCorner(corner) })),
    },
    { label: 'Start with my computer', type: 'checkbox', checked: startsAtLogin(), click: (item) => setStartAtLogin(item.checked) },
    { type: 'separator' },
    { label: 'Open settings file', click: () => shell.openPath(SETTINGS_FILE) },
    { type: 'separator' },
    {
      label: 'Quit DeskBloom',
      click: () => {
        quitting = true
        app.quit()
      },
    },
  ])
}

function refreshMenus() {
  if (tray) tray.setContextMenu(buildMenu())
}

function trayIcon() {
  const image = nativeImage.createFromPath(path.join(__dirname, 'build', 'tray.png'))
  if (process.platform !== 'darwin') return image
  // The macOS menu bar wants a 16-point icon: the 32-pixel picture is its sharp 2x version.
  const icon = image.resize({ width: 16, height: 16 })
  icon.addRepresentation({ scaleFactor: 2, width: 32, height: 32, buffer: image.toPNG() })
  return icon
}

function createTray() {
  tray = new Tray(trayIcon())
  tray.setToolTip('DeskBloom')
  tray.on('click', showMain)
  refreshMenus()
}

ipcMain.on('open-main', showMain)
ipcMain.on('pip-menu', (event) => buildMenu().popup({ window: BrowserWindow.fromWebContents(event.sender) }))

// Smoke test: DESKBLOOM_SMOKE=folder saves pictures of the windows there, notes any
// crashed page, then quits.
const crashes = []
app.on('render-process-gone', (_event, contents, details) => crashes.push({ page: contents.getURL(), reason: details.reason }))

async function smokeTest(folder) {
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
  const errors = []
  const picture = async (name, win) => {
    try {
      fs.writeFileSync(path.join(folder, name), (await win.webContents.capturePage()).toPNG())
    } catch (e) {
      errors.push(`${name}: ${e.message}`)
    }
  }
  await wait(6000)
  fs.mkdirSync(folder, { recursive: true })
  pipWindow.showInactive()
  await picture('pip.png', pipWindow)
  showMain()
  await wait(3000)
  await picture('main.png', mainWindow)
  // Both windows must share saved data and hear each other's changes.
  const run = (win, code) => win.webContents.executeJavaScript(code).catch((e) => `error: ${e.message}`)
  await run(mainWindow, "localStorage.setItem('smoke-check', 'shared')")
  const sharedStorage = (await run(pipWindow, "localStorage.getItem('smoke-check')")) === 'shared'
  const heard = run(pipWindow, "new Promise((resolve) => { const c = new BroadcastChannel('smoke'); c.onmessage = (e) => resolve(e.data); setTimeout(() => resolve('nothing'), 3000) })")
  await wait(300)
  await run(mainWindow, "new BroadcastChannel('smoke').postMessage('hello')")
  const broadcast = (await heard) === 'hello'
  const mainText = String(await run(mainWindow, 'document.body.innerText')).slice(0, 300)
  const [px, py] = pipWindow.getPosition()
  const report = {
    page: mainWindow.webContents.getURL(),
    pipPage: pipWindow.webContents.getURL(),
    sharedStorage,
    broadcast,
    mainText,
    pip: { x: px, y: py, onTop: pipWindow.isAlwaysOnTop(), visible: pipWindow.isVisible() },
    workArea: screen.getPrimaryDisplay().workArea,
    errors,
    crashes,
  }
  fs.writeFileSync(path.join(folder, 'report.json'), JSON.stringify(report, null, 2))
  quitting = true
  app.quit()
}

app.whenReady().then(() => {
  // Serve the bundled app; anything that is not one of its files gets the app's start page.
  protocol.handle('app', (request) => net.fetch(pathToFileURL(webFile(WEB_DIR, new URL(request.url).pathname)).toString()))
  createMain()
  createPip()
  createTray()
  // Opened by the user: show the full app, so they always see that DeskBloom started.
  if (!startedAtLogin) {
    showMain()
    // Again once the page is ready and the installer has closed.
    mainWindow.webContents.once('did-finish-load', bringMainToFront)
    setTimeout(() => mainWindow.isVisible() && bringMainToFront(), 2500)
  }
  // The first time, say where Pip lives; a small window in a corner is easy to miss.
  if (!settings.toldWherePipIs && Notification.isSupported()) {
    settings.toldWherePipIs = true
    save()
    const corner = settings.corner.replace('-', ' ')
    new Notification({
      title: 'Pip is on your screen 🍏',
      body: `Look in the ${corner} corner. Click Pip to open DeskBloom, drag the bar above Pip to move it, right-click for options.`,
      icon: ICON,
    }).show()
  }
  if (process.env.DESKBLOOM_SMOKE) smokeTest(process.env.DESKBLOOM_SMOKE)
})

// Keep running in the tray when every window is closed.
app.on('window-all-closed', () => {})
// macOS: clicking DeskBloom in the Dock opens the full app.
app.on('activate', () => app.isReady() && showMain())
app.on('before-quit', () => {
  quitting = true
})
