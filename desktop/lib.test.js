const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { cornerPosition, onSomeScreen, loadSettings, saveSettings, serverUrl, isInternal, linuxAutostartEntry, DEFAULTS } = require('./lib.js')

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
  fs.writeFileSync(file, JSON.stringify({ corner: 'middle' }))
  assert.equal(loadSettings(file).corner, 'bottom-right')
  fs.writeFileSync(file, '{broken')
  assert.deepEqual(loadSettings(file), DEFAULTS)
})

test('picks the server address: environment first, then settings', () => {
  assert.equal(serverUrl({}, DEFAULTS), 'http://localhost:3000')
  assert.equal(serverUrl({}, { serverUrl: 'https://bloom.example.test/some/path' }), 'https://bloom.example.test')
  assert.equal(serverUrl({ DESKBLOOM_URL: ' http://127.0.0.1:4000/ ' }, DEFAULTS), 'http://127.0.0.1:4000')
  assert.throws(() => serverUrl({ DESKBLOOM_URL: 'file:///etc/passwd' }, DEFAULTS), /http or https/)
})

test('keeps only DeskBloom pages inside the app', () => {
  assert.equal(isInternal('http://localhost:3000/?view=corner', 'http://localhost:3000'), true)
  assert.equal(isInternal('https://accounts.google.com/', 'http://localhost:3000'), false)
  assert.equal(isInternal('not a url', 'http://localhost:3000'), false)
})

test('writes a Linux autostart entry', () => {
  const entry = linuxAutostartEntry('/opt/DeskBloom/deskbloom')
  assert.match(entry, /^\[Desktop Entry\]/)
  assert.match(entry, /Exec="\/opt\/DeskBloom\/deskbloom" --hidden/)
})

test('cleans up server addresses people paste', () => {
  const { cleanServerUrl } = require('./lib.js')
  assert.equal(cleanServerUrl(' https://cabin-deeper.trycloudflare.com/ '), 'https://cabin-deeper.trycloudflare.com')
  assert.equal(cleanServerUrl('bloom.example.test/start'), 'https://bloom.example.test')
  assert.throws(() => cleanServerUrl('ftp://bloom.example.test'), /http or https/)
  assert.throws(() => cleanServerUrl('https://'), /not a web address/)
})

test('uses the address built into a shared installer, unless someone picked another', () => {
  const { bundledServerUrl } = require('./lib.js')
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'deskbloom-'))
  const file = path.join(dir, 'server.json')
  assert.equal(bundledServerUrl(file), null)
  fs.writeFileSync(file, JSON.stringify({ serverUrl: 'https://shared.example.test' }))
  const bundled = bundledServerUrl(file)
  assert.equal(serverUrl({}, DEFAULTS, bundled), 'https://shared.example.test')
  assert.equal(serverUrl({}, { serverUrl: 'https://picked.example.test' }, bundled), 'https://picked.example.test')
  assert.equal(serverUrl({ DESKBLOOM_URL: 'http://localhost:4000' }, { serverUrl: 'https://picked.example.test' }, bundled), 'http://localhost:4000')
})
