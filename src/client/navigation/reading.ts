import type { Scene } from '../scenes'

// The title and note share the chapter's native scroll position.
export function reading({root, body}: Scene, changed: () => void) {
  let offset = 0

  root.addEventListener('scroll', () => {
    if (root.hidden) return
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
