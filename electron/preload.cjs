const { contextBridge, ipcRenderer } = require('electron')
const fs = require('node:fs')
const path = require('node:path')

const iconPath = path.join(__dirname, 'icon.png')
let appIconSrc = ''

try {
  const iconBuffer = fs.readFileSync(iconPath)
  appIconSrc = `data:image/png;base64,${iconBuffer.toString('base64')}`
} catch {
  appIconSrc = ''
}

contextBridge.exposeInMainWorld('captureAPI', {
  appIconSrc,
  startRegionCapture: () => ipcRenderer.invoke('capture:region'),
  captureFullScreen: () => ipcRenderer.invoke('capture:fullscreen'),
  listWindows: () => ipcRenderer.invoke('capture:list-windows'),
  captureWindow: (sourceId) => ipcRenderer.invoke('capture:window', sourceId),
  copyImage: (dataUrl) => ipcRenderer.invoke('clipboard:copy-image', dataUrl),
  copyText: (text) => ipcRenderer.invoke('clipboard:copy-text', text),
  minimize: () => ipcRenderer.invoke('window:minimize'),
  toTray: () => ipcRenderer.invoke('window:to-tray'),
  forceQuit: () => ipcRenderer.invoke('window:force-quit'),
  onCloseRequested: (callback) =>
    ipcRenderer.on('window:close-requested', callback),
})

contextBridge.exposeInMainWorld('overlayAPI', {
  completeSelection: (payload) => ipcRenderer.send('overlay:selection', payload),
  cancel: () => ipcRenderer.send('overlay:cancel'),
})
