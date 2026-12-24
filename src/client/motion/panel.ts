import { gsap } from 'gsap'
import type { Scene } from '../scenes'
import { PanelSpring } from './float'

// The wipe only changes the target. The face and shadow float independently.
export function panelMotion({root, body, panel, index}: Scene) {
  if (!body && !panel.matches('.portrait')) return
  // Hello's drawings follow the portrait just as article photos follow a device.
  const note = body ?? root
  const device = panel.querySelector<HTMLElement>('.device, .deck, .portrait-mark img')!
  const placeholder = panel.querySelector<HTMLElement>('.panel-placeholder')!
  if (body) placeholder.dataset.figure = 'FIG. ' + String(index + 1).padStart(2,'0')
  const presence = new PanelSpring(0)
  let target = 0
  let prepared = false, moving = false
  let onRest: (() => void) | undefined

  function paint() {
    const p = presence.value
    // Let the case take shape before it reaches its final height.
    const y = `calc(clamp(18px, 8%, 32px) * ${1 - p * p})`
    device.style.transform = `translateY(${y}) scale(${.86 + .14 * p})`
    device.style.opacity = String(p)
    // Keep the frame at full size. Fade it on the same reversible clock.
    const ink = 1 - p * 1.4
    if (ink > 0) {
      if (placeholder.hidden) placeholder.hidden = false
      placeholder.style.opacity = String(ink)
    } else if (!placeholder.hidden) placeholder.hidden = true
  }

  function reset() {
    if (!prepared) return
    gsap.ticker.remove(tick)
    prepared = moving = false
    onRest = undefined
    presence.speed = 0
    device.style.transform = device.style.opacity = ''
    note.removeAttribute('data-waiting')
    placeholder.hidden = true
    placeholder.style.opacity = ''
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
      note.toggleAttribute('data-waiting', !visible)
      target = presence.value = visible ? 1 : 0
      paint()
    },
    reveal(visible: boolean) {
      const next = visible ? 1 : 0
      if (!prepared || next === target) return
      target = next
      note.toggleAttribute('data-waiting', !visible)
      if (!moving) gsap.ticker.add(tick)
      moving = true
    },
    // Restore reading within the last 2px of travel. Power on at rest.
    get approaching() { return moving && presence.value < .97 },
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
