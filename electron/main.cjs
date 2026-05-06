const {
  app,
  BrowserWindow,
  clipboard,
  desktopCapturer,
  ipcMain,
  Menu,
  nativeImage,
  screen,
  Tray,
} = require('electron')
const fs = require('node:fs')
const fsPromises = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')

const isDev = !app.isPackaged
let mainWindow = null
let tray = null

const iconBuildPath = path.join(__dirname, 'icon-build.ico')
const iconFallbackPath = path.join(__dirname, 'icon.ico')
const iconPath = fs.existsSync(iconBuildPath) ? iconBuildPath : iconFallbackPath
const iconImage = nativeImage.createFromPath(iconPath)

app.setName('Huillin')
app.setAppUserModelId('com.huillin.app')
app.isQuitting = false

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function destroyTray() {
  if (tray) {
    tray.destroy()
    tray = null
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createMainWindow()
    return
  }

  if (mainWindow.isMinimized()) {
    mainWindow.restore()
  }

  mainWindow.setSkipTaskbar(false)
  mainWindow.show()
  mainWindow.focus()
  destroyTray()
}

function ensureTray() {
  if (tray) {
    return tray
  }

  tray = new Tray(iconImage)
  tray.setToolTip('Huillin')

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Mostrar',
      click: () => {
        showMainWindow()
      },
    },
    { type: 'separator' },
    {
      label: 'Salir',
      click: () => {
        app.isQuitting = true
        app.quit()
      },
    },
  ])

  tray.setContextMenu(contextMenu)

  tray.on('click', () => {
    showMainWindow()
  })

  tray.on('double-click', () => {
    showMainWindow()
  })

  return tray
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 380,
    minWidth: 380,
    minHeight: 300,
    show: true,
    frame: false,
    transparent: true,
    resizable: true,
    title: 'Huillin',
    icon: iconImage,
    backgroundColor: '#00000000',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  mainWindow.on('close', (event) => {
    if (app.isQuitting) {
      return
    }

    event.preventDefault()

    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:close-requested')
    }
  })

  mainWindow.on('closed', () => {
    mainWindow = null
  })

  mainWindow.once('ready-to-show', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show()
    }
  })

  if (isDev) {
    mainWindow.loadURL('http://127.0.0.1:5173')
    return
  }

  mainWindow.loadFile(path.join(app.getAppPath(), 'dist', 'index.html'))
}

async function withMainWindowHidden(webContents, task) {
  const owner = BrowserWindow.fromWebContents(webContents)
  const shouldRestore = owner && owner.isVisible()

  if (shouldRestore) {
    owner.hide()
    await delay(180)
  }

  try {
    return await task()
  } finally {
    if (owner && !owner.isDestroyed() && shouldRestore) {
      owner.show()
      owner.focus()
    }
  }
}

function getLargestDisplaySize() {
  return screen.getAllDisplays().reduce(
    (size, display) => {
      size.width = Math.max(
        size.width,
        Math.floor(display.bounds.width * display.scaleFactor),
      )
      size.height = Math.max(
        size.height,
        Math.floor(display.bounds.height * display.scaleFactor),
      )
      return size
    },
    { width: 1920, height: 1080 },
  )
}

async function getScreenSource(displayId) {
  const display = screen
    .getAllDisplays()
    .find((item) => String(item.id) === String(displayId))

  if (!display) {
    throw new Error('Monitor no encontrado.')
  }

  const width = Math.max(
    1,
    Math.floor(display.bounds.width * display.scaleFactor),
  )
  const height = Math.max(
    1,
    Math.floor(display.bounds.height * display.scaleFactor),
  )

  const sources = await desktopCapturer.getSources({
    types: ['screen'],
    thumbnailSize: { width, height },
  })

  const source =
    sources.find((item) => item.display_id === String(display.id)) || sources[0]

  if (!source || source.thumbnail.isEmpty()) {
    throw new Error('No se pudo leer la pantalla.')
  }

  return { source, display }
}

async function captureFullDisplay(displayId) {
  const { source } = await getScreenSource(displayId)
  return source.thumbnail.toDataURL()
}

async function captureRegion(selection) {
  const { source, display } = await getScreenSource(selection.displayId)
  const image = source.thumbnail
  const imageSize = image.getSize()
  const scale = display.scaleFactor || 1

  const rect = {
    x: Math.max(0, Math.floor(selection.x * scale)),
    y: Math.max(0, Math.floor(selection.y * scale)),
    width: Math.max(1, Math.floor(selection.width * scale)),
    height: Math.max(1, Math.floor(selection.height * scale)),
  }

  if (rect.x >= imageSize.width || rect.y >= imageSize.height) {
    throw new Error('Selección fuera de pantalla.')
  }

  rect.width = Math.min(rect.width, imageSize.width - rect.x)
  rect.height = Math.min(rect.height, imageSize.height - rect.y)

  if (rect.width <= 0 || rect.height <= 0) {
    throw new Error('Selección no válida.')
  }

  return image.crop(rect).toDataURL()
}

async function listWindowSources() {
  const size = getLargestDisplaySize()
  const appName = app.getName()

  const sources = await desktopCapturer.getSources({
    types: ['window'],
    thumbnailSize: {
      width: Math.min(size.width, 1400),
      height: Math.min(size.height, 900),
    },
    fetchWindowIcons: true,
  })

  return sources
    .filter((source) => {
      if (!source.name || source.thumbnail.isEmpty()) {
        return false
      }

      return source.name !== appName
    })
    .map((source) => ({
      id: source.id,
      name: source.name,
      thumbnail: source.thumbnail.toDataURL(),
      appIcon:
        source.appIcon && !source.appIcon.isEmpty()
          ? source.appIcon.toDataURL()
          : null,
    }))
}

async function captureWindowById(sourceId) {
  const size = getLargestDisplaySize()

  const sources = await desktopCapturer.getSources({
    types: ['window'],
    thumbnailSize: {
      width: size.width,
      height: size.height,
    },
    fetchWindowIcons: true,
  })

  const source = sources.find((item) => item.id === sourceId)

  if (!source || source.thumbnail.isEmpty()) {
    throw new Error('Ventana no disponible.')
  }

  return source.thumbnail.toDataURL()
}

async function writeTempImage(dataUrl) {
  const image = nativeImage.createFromDataURL(dataUrl)

  if (image.isEmpty()) {
    throw new Error('No se pudo preparar la imagen.')
  }

  const filePath = path.join(os.tmpdir(), `huillin-${Date.now()}.png`)
  await fsPromises.writeFile(filePath, image.toPNG())
  return filePath
}

function openSelectionOverlay() {
  return new Promise((resolve) => {
    const displays = screen.getAllDisplays()
    const overlayWindows = []
    let settled = false

    const cleanup = () => {
      ipcMain.off('overlay:selection', onSelection)
      ipcMain.off('overlay:cancel', onCancel)

      overlayWindows.forEach((windowRef) => {
        if (windowRef && !windowRef.isDestroyed()) {
          windowRef.destroy()
        }
      })
    }

    const finish = (value) => {
      if (settled) {
        return
      }

      settled = true
      cleanup()
      resolve(value)
    }

    const onSelection = (_event, payload) => finish(payload)
    const onCancel = () => finish(null)

    ipcMain.on('overlay:selection', onSelection)
    ipcMain.on('overlay:cancel', onCancel)

    displays.forEach((display) => {
      const overlay = new BrowserWindow({
        x: display.bounds.x,
        y: display.bounds.y,
        width: display.bounds.width,
        height: display.bounds.height,
        frame: false,
        transparent: true,
        resizable: false,
        movable: false,
        minimizable: false,
        maximizable: false,
        fullscreenable: false,
        skipTaskbar: true,
        alwaysOnTop: true,
        hasShadow: false,
        backgroundColor: '#00000000',
        webPreferences: {
          preload: path.join(__dirname, 'preload.cjs'),
          contextIsolation: true,
          nodeIntegration: false,
          sandbox: false,
        },
      })

      overlay.setAlwaysOnTop(true, 'screen-saver')
      overlay.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true })
      overlay.setMenuBarVisibility(false)

      overlay.loadFile(path.join(__dirname, 'capture.html'), {
        query: {
          displayId: String(display.id),
        },
      })

      overlay.once('ready-to-show', () => {
        overlay.show()
        overlay.focus()
      })

      overlayWindows.push(overlay)
    })
  })
}

ipcMain.handle('capture:region', async (event) => {
  return withMainWindowHidden(event.sender, async () => {
    const selection = await openSelectionOverlay()

    if (!selection) {
      return null
    }

    return captureRegion(selection)
  })
})

ipcMain.handle('capture:fullscreen', async (event) => {
  return withMainWindowHidden(event.sender, async () => {
    const cursorPoint = screen.getCursorScreenPoint()
    const display = screen.getDisplayNearestPoint(cursorPoint)
    return captureFullDisplay(display.id)
  })
})

ipcMain.handle('capture:list-windows', async () => {
  return listWindowSources()
})

ipcMain.handle('capture:window', async (event, sourceId) => {
  return withMainWindowHidden(event.sender, async () => {
    return captureWindowById(sourceId)
  })
})

ipcMain.handle('clipboard:copy-image', async (_event, dataUrl) => {
  clipboard.writeImage(nativeImage.createFromDataURL(dataUrl))
  return true
})

ipcMain.handle('clipboard:copy-text', async (_event, text) => {
  clipboard.writeText(text)
  return true
})

ipcMain.handle('window:minimize', async () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.setSkipTaskbar(false)
    mainWindow.minimize()
  }

  return true
})

ipcMain.handle('window:to-tray', async () => {
  if (mainWindow && !mainWindow.isDestroyed()) {
    ensureTray()
    mainWindow.setSkipTaskbar(true)
    mainWindow.hide()
  }

  return true
})

ipcMain.handle('window:force-quit', async () => {
  app.isQuitting = true
  destroyTray()
  app.quit()
  return true
})

app.whenReady().then(() => {
  createMainWindow()

  app.on('activate', () => {
    showMainWindow()
  })
})

app.on('before-quit', () => {
  app.isQuitting = true
  destroyTray()
})

app.on('window-all-closed', () => {
  if (process.platform === 'darwin' && !app.isQuitting) {
    return
  }
})
