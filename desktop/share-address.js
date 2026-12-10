// Builds the server address into the next installer, so testers don't have to type it:
//   npm run share -- https://your-link.trycloudflare.com
// Without an address it removes server.json again (the app then uses http://localhost:3000).
const fs = require('fs')
const path = require('path')
const { cleanServerUrl } = require('./lib.js')

const file = path.join(__dirname, 'server.json')
const address = process.argv[2]
if (!address) {
  fs.rmSync(file, { force: true })
  console.log('No built-in address: the app will use http://localhost:3000.')
} else {
  const serverUrl = cleanServerUrl(address)
  fs.writeFileSync(file, JSON.stringify({ serverUrl }, null, 2) + '\n')
  console.log(`The next installer will connect to ${serverUrl}`)
}
