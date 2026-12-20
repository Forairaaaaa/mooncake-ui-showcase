import type { Scene } from '../scenes'

// Each scene owns its reading position, including when it is only partly
// visible. Stacked layouts let the lead-in scroll away with the text.
export function reading({root, body}: Scene, changed: () => void) {
  let port: HTMLElement | undefined
  let offset = 0, fade = 0
  const current = () => body && getComputedStyle(body).overflowY !== 'visible' ? body : root

  function sync() {
    if (!port || root.hidden) return
    offset = port.scrollTop
    const top = Math.max(0, Math.min(120, offset))
    if (body && port === body && fade !== top) {
      // Keep the first line clear of the display type's descenders.
      fade = top
      body.style.setProperty('--read-offset', fade + 'px')
    }
  }

  function update() {
    sync()
    changed()
  }

  function restore(value = offset) {
    const next = current()
    if (port !== next) {
      port?.removeEventListener('scroll', update)
      if (port) port.scrollTop = 0
      port = next
      port.addEventListener('scroll', update)
    }
    port.scrollTop = value
    sync()
  }

  function resize() {
    if (!root.hidden && port !== current()) restore()
  }

  // Read live bounds on the first delta. Fonts, zoom and expanded figures
  // can change the range without a window resize.
  function canRead(dy: number) {
    if (!body || !port) return false
    const limit = port.scrollHeight - port.clientHeight
    if (limit <= 1) return false
    return dy < 0 ? port.scrollTop > 1 : port.scrollTop < limit - 1
  }

  return {restore, resize, canRead, get offset() { return offset }}
}
