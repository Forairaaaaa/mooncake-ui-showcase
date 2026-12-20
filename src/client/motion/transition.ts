import { gsap } from 'gsap'
import type { Scene, Transition } from '../scenes'

const expand = gsap.parseEase('power1.inOut')

export function reveal(from: Scene, to: Scene, count: HTMLElement): Transition {
  const forward = to.index > from.index
  const page = forward ? to.root : from.root
  let center = '', radius = 0
  function measure() {
    const box = count.getBoundingClientRect()
    const x = box.x + box.width/2, y = box.y + box.height/2
    center = 'px at ' + x + 'px ' + y + 'px)'
    radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2
  }
  page.style.zIndex = '2'
  measure()
  return {
    measure,
    draw(progress) {
      const position = forward ? progress : 1 - progress
      // Keep the small disc at the count before expanding across the viewport.
      const r = position < .12 ? 50 * position / .12 : 50 + (radius - 50) * expand((position - .12) / .88)
      page.style.clipPath = 'circle(' + r + center
    },
    reset() {
      page.style.clipPath = page.style.zIndex = ''
    },
  }
}
