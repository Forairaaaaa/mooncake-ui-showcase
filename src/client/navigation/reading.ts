import type { Scene } from '../scenes'

// The title and note share the chapter's native scroll position.
export function reading({root, body}: Scene, changed: () => void) {
  let offset = 0
  const scrollbar = body && readingBar(root, body)

  root.addEventListener('scroll', () => {
    if (root.hidden) return
    if (offset !== root.scrollTop) scrollbar?.()
    offset = root.scrollTop
    changed()
  })

  function restore(value = offset) {
    root.scrollTop = value
    if (!root.hidden) offset = root.scrollTop
  }

  // Read live bounds on the first delta. Fonts, zoom and expanded figures
  // can change the range without a window resize.
  function canRead(dy: number) {
    if (!body) return false
    const limit = root.scrollHeight - root.clientHeight
    if (limit <= 1) return false
    return dy < 0 ? root.scrollTop > 1 : root.scrollTop < limit - 1
  }

  return {restore, canRead, get offset() { return offset }}
}

// Mirror the native scroll position without reserving a gutter in the note.
function readingBar(root: HTMLElement, body: HTMLElement) {
  const rail = document.createElement('div')
  const thumb = document.createElement('div')
  rail.className = 'reading-bar'
  rail.ariaHidden = 'true'
  thumb.className = 'reading-thumb'
  rail.append(thumb)
  root.append(rail)

  let limit = 0, travel = 0, timer = 0
  let drag: {y: number, top: number} | undefined
  function position() {
    const progress = Math.min(1, Math.max(0, root.scrollTop / limit))
    thumb.style.transform = `translateY(${travel * progress}px)`
  }
  function show() {
    if (!travel) return
    position()
    thumb.toggleAttribute('data-visible', true)
    clearTimeout(timer)
    if (!drag) timer = window.setTimeout(() => thumb.removeAttribute('data-visible'), 850)
  }

  const resize = new ResizeObserver(() => {
    const height = rail.clientHeight
    limit = root.scrollHeight - root.clientHeight
    if (height <= 28 || limit <= 1) {
      travel = 0
      thumb.hidden = true
      thumb.removeAttribute('data-visible')
      return
    }
    // The rail only spans the reading band, below the display title.
    const length = Math.min(128, Math.max(28, height * .4 * root.clientHeight / root.scrollHeight))
    travel = height - length
    thumb.style.height = length + 'px'
    thumb.hidden = false
    position()
  })
  resize.observe(rail)
  resize.observe(body.parentElement!)

  thumb.addEventListener('pointerenter', show)
  thumb.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || !travel) return
    e.preventDefault()
    thumb.setPointerCapture(e.pointerId)
    drag = {y:e.clientY, top:root.scrollTop}
    show()
  })
  thumb.addEventListener('pointermove', e => {
    if (drag && travel && thumb.hasPointerCapture(e.pointerId)) {
      root.scrollTop = drag.top + (e.clientY - drag.y) * limit / travel
    }
  })
  thumb.addEventListener('lostpointercapture', () => {
    drag = undefined
    show()
  })
  return show
}
