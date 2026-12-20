import { gsap } from 'gsap'
import { Spring } from '../motion/float'
import { reduced } from '../motion/preferences'
import type { Scene } from '../scenes'

// Keep the note offset and title contrast while the chapter is hidden.
export function reading({root, body, title}: Scene, changed: () => void) {
  let offset = 0
  const contrast = new Spring(1)
  let target = 1

  function paint() {
    title.style.opacity = contrast.value === 1 ? '' : String(contrast.value)
  }

  function tick(_time: number, delta: number) {
    if (root.hidden || reduced.matches) return sync(true)
    contrast.advance(Math.min(delta, 40) / 1000, target, 17)
    paint()
    if (contrast.value === target) gsap.ticker.remove(tick)
  }

  function sync(immediate = false) {
    if (!body) return
    if (!root.hidden) offset = root.scrollTop
    const progress = Math.min(1, Math.max(0, offset) / Math.min(180, innerHeight * .2))
    target = 1 - .56 * progress
    if (immediate || reduced.matches) {
      gsap.ticker.remove(tick)
      contrast.value = target
      contrast.speed = 0
      paint()
    } else if (contrast.value !== target) gsap.ticker.add(tick)
  }

  root.addEventListener('scroll', () => {
    if (root.hidden) return
    sync()
    changed()
  })

  function restore(value = offset) {
    root.scrollTop = value
    sync(true)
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
