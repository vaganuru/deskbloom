// DeskBloom for Windows and Linux: Pip sits in a corner of the screen, always on top,
// and the full app opens in its own window. Both windows show the DeskBloom web app
// from the server (DESKBLOOM_URL, or the address saved in settings.json).
const { app, BrowserWindow, Menu, Notification, Tray, ipcMain, nativeImage, net, screen, shell } = require('electron')
const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  CORNERS,
  PIP_SIZE,
  cornerPosition,
  onSomeScreen,
  loadSettings,
  saveSettings,
  cleanServerUrl,
  bundledServerUrl,
  serverUrl,
  isInternal,
  linuxAutostartEntry,
} = require('./lib.js')

const SETTINGS_FILE = path.join(app.getPath('userData'), 'settings.json')
const ICON = path.join(__dirname, 'build', 'icon.png')
const RETRY_MS = 30_000
// Started with the computer: only Pip appears. Started by the user: the full app opens too.
const AT_LOGIN_FLAG = '--hidden'
const startedAtLogin = process.argv.includes(AT_LOGIN_FLAG)
const CORNER_LABELS = { 'bottom-right': 'Bottom right', 'bottom-left': 'Bottom left', 'top-right': 'Top right', 'top-left': 'Top left' }

// A shared installer carries the server address in server.json (see "Share with testers" in the README).
const BUNDLED_SERVER = bundledServerUrl(path.join(__dirname, 'server.json'))
let settings = loadSettings(SETTINGS_FILE)
let server = serverUrl(process.env, settings, BUNDLED_SERVER)
let mainWindow = null
let pipWindow = null
let tray = null
let serverWindow = null
let quitting = false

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
function keepOnServer(win) {
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (!isInternal(url, server)) shell.openExternal(url)
    return { action: 'deny' }
  })
  win.webContents.on('will-navigate', (event, url) => {
    if (!isInternal(url, server) && !url.startsWith('file:')) {
      event.preventDefault()
      shell.openExternal(url)
    }
  })
}

// If the server can't be reached, show a friendly page and try again every 30 seconds.
function retryWhenOffline(win, page, offlinePage) {
  win.webContents.on('did-fail-load', (_event, code, _desc, failedUrl, isMainFrame) => {
    if (!isMainFrame || code === -3 || failedUrl.startsWith('file:')) return // -3: navigation was replaced
    win.loadFile(path.join(__dirname, offlinePage))
    setTimeout(() => !win.isDestroyed() && win.loadURL(page()), RETRY_MS)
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
    backgroundColor: '#f3fbec',
    webPreferences,
  })
  keepOnServer(mainWindow)
  retryWhenOffline(mainWindow, () => server, 'offline.html')
  // Closing the window keeps DeskBloom running with Pip in the corner.
  mainWindow.on('close', (event) => {
    if (quitting) return
    event.preventDefault()
    mainWindow.hide()
  })
  mainWindow.loadURL(server)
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
  keepOnServer(pipWindow)
  retryWhenOffline(pipWindow, () => `${server}/?view=corner`, 'offline.html')
  pipWindow.once('ready-to-show', () => !settings.pipHidden && pipWindow.showInactive())
  // Remember where Pip was dragged to.
  pipWindow.on('moved', () => {
    const [px, py] = pipWindow.getPosition()
    settings.position = { x: px, y: py }
    save()
  })
  pipWindow.loadURL(`${server}/?view=corner`)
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

// "Change server address…": a small window to paste a new DeskBloom link.
function openServerWindow() {
  if (serverWindow && !serverWindow.isDestroyed()) return serverWindow.focus()
  serverWindow = new BrowserWindow({
    width: 500,
    height: 320,
    resizable: false,
    minimizable: false,
    maximizable: false,
    title: 'DeskBloom server address',
    icon: ICON,
    autoHideMenuBar: true,
    backgroundColor: '#f3fbec',
    webPreferences,
  })
  serverWindow.loadFile(path.join(__dirname, 'server.html'))
}

// Checks the new address answers like a DeskBloom server, then switches both windows to it.
async function useServer(address) {
  let next
  try {
    next = address ? cleanServerUrl(address) : serverUrl({}, {}, BUNDLED_SERVER)
  } catch (e) {
    return { ok: false, error: e.message }
  }
  try {
    const response = await net.fetch(`${next}/up`, { signal: AbortSignal.timeout(8000) })
    if (!response.ok) throw new Error(`status ${response.status}`)
  } catch {
    return { ok: false, error: `Can't reach DeskBloom at ${next}. Check the link and that the server is running.` }
  }
  settings.serverUrl = address ? next : null
  save()
  server = next
  mainWindow.loadURL(server)
  pipWindow.loadURL(`${server}/?view=corner`)
  refreshMenus()
  return { ok: true, server }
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
    { label: `Server: ${server}`, enabled: false },
    { label: 'Change server address…', click: openServerWindow },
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

function createTray() {
  tray = new Tray(nativeImage.createFromPath(path.join(__dirname, 'build', 'tray.png')))
  tray.setToolTip('DeskBloom')
  tray.on('click', showMain)
  refreshMenus()
}

ipcMain.on('open-main', showMain)
ipcMain.on('pip-menu', (event) => buildMenu().popup({ window: BrowserWindow.fromWebContents(event.sender) }))
// Only the app's own pages (the address window and the offline page) may change the server.
const fromAppPage = (event) => (event.senderFrame?.url || '').startsWith('file:')
ipcMain.on('change-server', (event) => fromAppPage(event) && openServerWindow())
ipcMain.handle('server:current', () => server)
ipcMain.handle('server:save', (event, address) => (fromAppPage(event) ? useServer(address) : { ok: false, error: 'Not allowed' }))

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
  openServerWindow()
  await wait(3000)
  await picture('server.png', serverWindow)
  const [px, py] = pipWindow.getPosition()
  const report = {
    server,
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
  createMain()
  createPip()
  createTray()
  // Opened by the user: show the full app, so they always see that DeskBloom started.
  if (!startedAtLogin) {
    showMain()
    // Again once the page is ready and the installer has closed.
    mainWindow.webContents.once('did-finish-load', bringMainToFront)
    setTimeout(bringMainToFront, 2500)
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
app.on('before-quit', () => {
  quitting = true
})
