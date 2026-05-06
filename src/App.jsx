import { useState, useEffect } from 'react'
import Tesseract from 'tesseract.js'

export default function App() {
  const api = window.captureAPI

  const [mode, setMode] = useState('region')
  const [capture, setCapture] = useState(null)
  const [windows, setWindows] = useState([])
  const [showPicker, setShowPicker] = useState(false)
  const [busy, setBusy] = useState(false)
  const [ocrBusy, setOcrBusy] = useState(false)
  const [ocrProgress, setOcrProgress] = useState(0)
  const [text, setText] = useState('')
  const [showText, setShowText] = useState(false)
  const [tooltip, setTooltip] = useState('')
  const [showCloseDialog, setShowCloseDialog] = useState(false)

  const tip = (msg) => setTooltip(msg)
  const clearTip = () => setTooltip('')

  // Escuchar petición de cierre desde Electron
  useEffect(() => {
    if (!api?.onCloseRequested) return
    const handler = () => setShowCloseDialog(true)
    api.onCloseRequested(handler)
  }, [])

  const applyCapture = (image) => {
    setCapture(image)
    setText('')
    setOcrProgress(0)
    setShowText(false)
  }

  const handleNew = async () => {
    if (!api) return
    setBusy(true)
    try {
      if (mode === 'window') {
        const items = await api.listWindows()
        if (!items.length) return
        setWindows(items)
        setShowPicker(true)
        return
      }
      const image = mode === 'screen'
        ? await api.captureFullScreen()
        : await api.startRegionCapture()
      if (image) applyCapture(image)
    } finally {
      setBusy(false)
    }
  }

  const handleWindowPick = async (sourceId) => {
    setBusy(true)
    try {
      const image = await api.captureWindow(sourceId)
      if (image) {
        setShowPicker(false)
        applyCapture(image)
      }
    } finally {
      setBusy(false)
    }
  }

  const handleOcr = async () => {
    if (!capture) return
    setOcrBusy(true)
    setOcrProgress(0)
    try {
      const result = await Tesseract.recognize(capture, 'spa+eng', {
        logger: (info) => {
          if (info.progress) setOcrProgress(Math.round(info.progress * 100))
        },
      })
      const extracted = result.data.text.trim()
      setText(extracted)
      if (extracted) setShowText(true)
    } finally {
      setOcrBusy(false)
    }
  }

  const handleCopyImage = () => {
    if (capture && api) api.copyImage(capture)
  }

  const handleCopyText = () => {
    if (text && api) api.copyText(text)
  }

  const modes = [
    { id: 'region', icon: '⬒', label: 'Región' },
    { id: 'screen', icon: '⊡', label: 'Pantalla completa' },
    { id: 'window', icon: '❐', label: 'Ventana' },
  ]

  return (
    <div className="shell">
      {/* Titlebar */}
      <div className="titlebar">
        <div className="titlebar-left">
                    {api?.appIconSrc ? (
            <img src={api.appIconSrc} alt="Huillin" className="app-icon-img" />
          ) : (
            <div className="app-icon-fallback" />
          )}
          <span className="app-name">Huillin</span>
        </div>

        <div className="titlebar-controls">
          <button
            onClick={() => api?.minimize()}
            className="win-btn"
            title="Minimizar"
          >
            ─
          </button>
          <button
            onClick={() => setShowCloseDialog(true)}
            className="win-btn close"
            title="Cerrar"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        <div className="tool-group">
          <button
            className="tool-btn primary"
            onClick={handleNew}
            disabled={busy || ocrBusy}
            onMouseEnter={() => tip('Nueva captura')}
            onMouseLeave={clearTip}
          >
            {busy ? '⏳' : '＋'}
          </button>

          <div className="separator" />

          {modes.map((m) => (
            <button
              key={m.id}
              className={`tool-btn ${mode === m.id ? 'active' : ''}`}
              onClick={() => setMode(m.id)}
              disabled={busy || ocrBusy}
              onMouseEnter={() => tip(m.label)}
              onMouseLeave={clearTip}
            >
              {m.icon}
            </button>
          ))}

          <div className="separator" />

          <button
            className="tool-btn"
            onClick={handleCopyImage}
            disabled={!capture || busy || ocrBusy}
            onMouseEnter={() => tip('Copiar imagen')}
            onMouseLeave={clearTip}
          >
            📋
          </button>

          <div className="separator" />

          <button
            className={`tool-btn ${ocrBusy ? 'spinning' : ''}`}
            onClick={handleOcr}
            disabled={!capture || busy || ocrBusy}
            onMouseEnter={() => tip('Extraer texto (OCR)')}
            onMouseLeave={clearTip}
          >
            {ocrBusy ? '⟳' : '🔤'}
          </button>

          {text && (
            <button
              className="tool-btn"
              onClick={handleCopyText}
              onMouseEnter={() => tip('Copiar texto')}
              onMouseLeave={clearTip}
            >
              📄
            </button>
          )}

          {text && (
            <button
              className={`tool-btn ${showText ? 'active' : ''}`}
              onClick={() => setShowText(!showText)}
              onMouseEnter={() => tip(showText ? 'Ocultar texto' : 'Ver texto')}
              onMouseLeave={clearTip}
            >
              {showText ? '🔽' : '🔼'}
            </button>
          )}
        </div>

        <div className="tooltip-bar">{tooltip || '\u00A0'}</div>

        {ocrBusy && (
          <div className="mini-progress">
            <span style={{ width: `${ocrProgress}%` }} />
          </div>
        )}
      </div>

      {/* Canvas */}
      <div className="canvas">
        {capture ? (
          <>
            <img src={capture} alt="Captura" className="preview-img" />
            {showText && text && (
              <div className="text-overlay no-drag">
                <textarea readOnly value={text} />
              </div>
            )}
          </>
        ) : (
          <div className="empty">
                        <span className="empty-icon">🦦</span>
            <p>Pulsa <strong>＋</strong> para capturar</p>
          </div>
        )}
      </div>

      {/* Window picker */}
      {showPicker && (
        <div className="modal-bg" onClick={() => setShowPicker(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <span>Seleccionar ventana</span>
              <button className="tool-btn" onClick={() => setShowPicker(false)}>✕</button>
            </div>
            <div className="window-list">
              {windows.map((w) => (
                <button key={w.id} className="win-item" onClick={() => handleWindowPick(w.id)} disabled={busy}>
                  <div className="win-thumb">
                    {w.thumbnail ? <img src={w.thumbnail} alt={w.name} /> : <span>—</span>}
                  </div>
                  <span className="win-name">{w.name}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Close dialog */}
      {showCloseDialog && (
        <div className="modal-bg" onClick={() => setShowCloseDialog(false)}>
          <div className="close-dialog" onClick={(e) => e.stopPropagation()}>
            <p className="close-title">¿Qué deseas hacer?</p>

            <div className="close-options">
              <button
                className="close-opt-btn quit"
                onClick={() => api?.forceQuit()}
              >
                <span className="close-opt-icon">⏻</span>
                <span>Cerrar</span>
              </button>

              <button
                className="close-opt-btn tray"
                onClick={() => {
                  setShowCloseDialog(false)
                  api?.toTray()
                }}
              >
                <span className="close-opt-icon">▽</span>
                <span>Bandeja</span>
              </button>

              <button
                className="close-opt-btn cancel"
                onClick={() => setShowCloseDialog(false)}
              >
                <span className="close-opt-icon">✕</span>
                <span>Cancelar</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
