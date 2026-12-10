const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { cornerPosition, onSomeScreen, loadSettings, saveSettings, webFile, isInternal, linuxAutostartEntry, DEFAULTS } = require('./lib.js')

const screen = { x: 0, y: 0, width: 1920, height: 1040 } // a 1080p screen with a 40px taskbar

test('puts Pip in each corner of the work area, clear of the taskbar', () => {
  assert.deepEqual(cornerPosition(screen), { x: 1920 - 190 - 12, y: 1040 - 220 - 12 })
  assert.deepEqual(cornerPosition(screen, 'top-left'), { x: 12, y: 12 })
  assert.deepEqual(cornerPosition(screen, 'top-right'), { x: 1718, y: 12 })
  assert.deepEqual(cornerPosition({ x: 1920, y: 30, width: 1280, height: 994 }, 'bottom-left'), { x: 1932, y: 792 })
})

test('only reuses a saved position that is still on a screen', () => {
  assert.equal(onSomeScreen({ x: 100, y: 100 }, [screen]), true)
  assert.equal(onSomeScreen({ x: 1800, y: 100 }, [screen]), false) // hangs off the right edge
  assert.equal(onSomeScreen({ x: 2500, y: 100 }, [screen]), false) // a second screen that was unplugged
  assert.equal(onSomeScreen(null, [screen]), false)
  assert.equal(onSomeScreen({ x: 'a', y: 1 }, [screen]), false)
})

test('loads and saves settings, with safe defaults', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deskbloom-'))
  const file = path.join(dir, 'nested', 'settings.json')
  assert.deepEqual(loadSettings(file), DEFAULTS)
  saveSettings(file, { ...DEFAULTS, corner: 'top-left', serverUrl: 'https://example.test' })
  assert.equal(loadSettings(file).corner, 'top-left')
  assert.equal('serverUrl' in loadSettings(file), false) // left over from versions that needed a server
  fs.writeFileSync(file, JSON.stringify({ corner: 'middle' }))
  assert.equal(loadSettings(file).corner, 'bottom-right')
  fs.writeFileSync(file, '{broken')
  assert.deepEqual(loadSettings(file), DEFAULTS)
})

test('keeps only DeskBloom pages inside the app', () => {
  assert.equal(isInternal('app://deskbloom/?view=corner'), true)
  assert.equal(isInternal('https://accounts.google.com/'), false)
  assert.equal(isInternal('http://localhost:3000/'), false)
  assert.equal(isInternal('not a url'), false)
})

test('serves the bundled app files, and index.html for everything else', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'deskbloom-web-'))
  fs.mkdirSync(path.join(root, 'assets'))
  fs.writeFileSync(path.join(root, 'index.html'), '<html></html>')
  fs.writeFileSync(path.join(root, 'assets', 'app.js'), '')
  fs.writeFileSync(path.join(root, 'my file.txt'), '')
  fs.writeFileSync(path.join(os.tmpdir(), 'deskbloom-secret.txt'), '')
  const index = path.join(root, 'index.html')

  assert.equal(webFile(root, '/assets/app.js'), path.join(root, 'assets', 'app.js'))
  assert.equal(webFile(root, '/my%20file.txt'), path.join(root, 'my file.txt'))
  assert.equal(webFile(root, '/'), index)
  assert.equal(webFile(root, ''), index)
  assert.equal(webFile(root, '/assets'), index) // a folder
  assert.equal(webFile(root, '/missing.js'), index)
  assert.equal(webFile(root, '/../deskbloom-secret.txt'), index)
  assert.equal(webFile(root, '/%2e%2e/deskbloom-secret.txt'), index)
  assert.equal(webFile(root, '/..%5Cdeskbloom-secret.txt'), index)
  assert.equal(webFile(root, '/%E0%A4%A'), index) // broken encoding
})

test('writes a Linux autostart entry', () => {
  const entry = linuxAutostartEntry('/opt/DeskBloom/deskbloom')
  assert.match(entry, /^\[Desktop Entry\]/)
  assert.match(entry, /Exec="\/opt\/DeskBloom\/deskbloom" --hidden/)
})
