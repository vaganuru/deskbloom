// The only things DeskBloom's pages can ask the desktop app to do. No Node.js access.
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('deskbloom', {
  platform: process.platform,
  openMain: () => ipcRenderer.send('open-main'),
  showMenu: () => ipcRenderer.send('pip-menu'),
  changeServer: () => ipcRenderer.send('change-server'),
  currentServer: () => ipcRenderer.invoke('server:current'),
  saveServer: (address) => ipcRenderer.invoke('server:save', address),
})
