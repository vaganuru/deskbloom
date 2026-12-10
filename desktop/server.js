// The "server address" window: checks the address with the app, then saves it.
const input = document.getElementById('url')
const status = document.getElementById('status')
const buttons = [...document.querySelectorAll('button')]

function show(text, kind = '') {
  status.textContent = text
  status.className = kind
}

async function run(action) {
  buttons.forEach((b) => (b.disabled = true))
  show('Checking…')
  const result = await action()
  buttons.forEach((b) => (b.disabled = false))
  if (result.ok) {
    input.value = result.server
    show('Connected! Pip is on the way. 🌱', 'ok')
    setTimeout(() => window.close(), 1200)
  } else {
    show(result.error, 'error')
  }
}

window.deskbloom.currentServer().then((server) => (input.value = server))
document.getElementById('save').addEventListener('click', () => run(() => window.deskbloom.saveServer(input.value)))
document.getElementById('reset').addEventListener('click', () => run(() => window.deskbloom.saveServer(null)))
document.getElementById('close').addEventListener('click', () => window.close())
input.addEventListener('keydown', (e) => e.key === 'Enter' && run(() => window.deskbloom.saveServer(input.value)))
