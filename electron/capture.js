const selection = document.getElementById('selection')
const metrics = document.getElementById('metrics')
const params = new URLSearchParams(window.location.search)
const displayId = Number(params.get('displayId') || 0)

let startPoint = null
let currentRect = null

function normalizeRect(x1, y1, x2, y2) {
  const x = Math.min(x1, x2)
  const y = Math.min(y1, y2)
  const width = Math.abs(x2 - x1)
  const height = Math.abs(y2 - y1)

  return { x, y, width, height }
}

function renderRect(rect) {
  selection.style.display = 'block'
  selection.style.left = `${rect.x}px`
  selection.style.top = `${rect.y}px`
  selection.style.width = `${rect.width}px`
  selection.style.height = `${rect.height}px`

  metrics.style.display = 'block'
  metrics.style.left = `${rect.x}px`
  metrics.style.top = `${Math.max(14, rect.y - 40)}px`
  metrics.textContent = `${Math.round(rect.width)} × ${Math.round(rect.height)}`
}

window.addEventListener('contextmenu', (event) => {
  event.preventDefault()
})

window.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) {
    return
  }

  startPoint = { x: event.clientX, y: event.clientY }
  currentRect = { x: event.clientX, y: event.clientY, width: 0, height: 0 }
  renderRect(currentRect)
})

window.addEventListener('pointermove', (event) => {
  if (!startPoint) {
    return
  }

  currentRect = normalizeRect(
    startPoint.x,
    startPoint.y,
    event.clientX,
    event.clientY,
  )

  renderRect(currentRect)
})

window.addEventListener('pointerup', () => {
  if (!startPoint || !currentRect) {
    return
  }

  if (currentRect.width < 8 || currentRect.height < 8) {
    window.overlayAPI.cancel()
    return
  }

  window.overlayAPI.completeSelection({
    displayId,
    x: currentRect.x,
    y: currentRect.y,
    width: currentRect.width,
    height: currentRect.height,
  })
})

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    window.overlayAPI.cancel()
  }
})
