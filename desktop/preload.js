// The only things DeskBloom's pages can ask the desktop app to do. No Node.js access.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('deskbloom', {
  platform: process.platform,
  openMain: () => ipcRenderer.send('open-main'),
  showMenu: () => ipcRenderer.send('pip-menu'),
})
