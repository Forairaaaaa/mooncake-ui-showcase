import { gsap } from 'gsap'
import type { Scene } from '../scenes'
import { PanelSpring } from './float'

// The wipe only changes the target. The face and shadow float independently.
export function panelMotion({body, panel}: Scene) {
  if (!body) return
  const device = panel.querySelector<HTMLElement>('.device, .deck')!
  const presence = new PanelSpring(0)
  let target = 0
  let prepared = false, moving = false
  let onRest: (() => void) | undefined

  function paint() {
    const p = Math.max(0, presence.value)
    // Let the case take shape before the lift peaks. The same spring
    // carries both the height and the scale through a change of direction.
    const y = `calc(clamp(18px, 8%, 32px) * ${1 - p * p})`
    device.style.transform = `translateY(${y}) scale(${.86 + .14 * p})`
    device.style.opacity = String(Math.min(1, p))
  }

  function reset() {
    if (!prepared) return
    gsap.ticker.remove(tick)
    prepared = moving = false
    onRest = undefined
    presence.speed = 0
    device.style.transform = device.style.opacity = ''
  }

  function tick(_time: number, delta: number) {
    presence.step(Math.min(delta, 40) / 1000, target)
    if (presence.value === target && !presence.speed) {
      if (onRest) {
        const start = onRest
        reset()
        start()
        return
      }
      moving = false
      gsap.ticker.remove(tick)
    }
    paint()
  }

  return {
    prepare(visible: boolean) {
      onRest = undefined
      if (prepared) return
      prepared = true
      target = presence.value = visible ? 1 : 0
      paint()
    },
    reveal(visible: boolean) {
      const next = visible ? 1 : 0
      if (!prepared || next === target) return
      target = next
      if (!moving) gsap.ticker.add(tick)
      moving = true
    },
    // Restore reading at full size. Power on only after the residual motion
    // has decayed and navigation has committed this chapter.
    get approaching() { return moving && presence.value < .995 },
    land(start: () => void) {
      if (moving && target === 1) onRest = start
      else {
        reset()
        start()
      }
    },
    reset,
  }
}
