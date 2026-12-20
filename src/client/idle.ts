import { gsap } from 'gsap'
import { createMotion, Spring } from './float'
import { reduced } from './motion'

function floatCards(deck: HTMLElement) {
  const cards = deck.querySelector<HTMLElement>('.cards')!
  const faces = cards.querySelector<HTMLElement>('.faces')!
  const boards = [...cards.querySelectorAll<HTMLElement>('.board')].map(card => ({card, motion:createMotion()}))
  const pitch = new Spring(0), yaw = new Spring(0)
  let x = 0, y = 0, hovering = false

  function move(e: PointerEvent) {
    if (e.pointerType !== 'mouse' || e.buttons) return
    // Keep the hit area independent of perspective and the front card's angle.
    const r = cards.getBoundingClientRect()
    hovering = true
    x = ((e.clientX - r.left) / r.width - .5) * 16
    y = (.5 - (e.clientY - r.top) / r.height) * 16
  }
  function leave() { hovering = false }
  cards.addEventListener('pointermove',move)
  cards.addEventListener('pointerleave',leave)
  cards.addEventListener('pointerdown',leave)
  return {
    tick(dt: number) {
      const moving = deck.hasAttribute('data-moving')
      const rate = hovering ? 27 : 11
      const rx = pitch.advance(dt,hovering ? y : 0,rate)
      const ry = yaw.advance(dt,hovering ? x : 0,rate)
      faces.style.transform = rx || ry ? `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)` : ''
      for (const {card,motion} of boards) {
        const pose = motion(dt,hovering || moving)
        card.style.translate = pose ? `${pose.x}% ${pose.y}%` : ''
        card.style.rotate = pose ? `${pose.roll}deg` : ''
      }
    },
    stop() {
      cards.removeEventListener('pointermove',move)
      cards.removeEventListener('pointerleave',leave)
      cards.removeEventListener('pointerdown',leave)
      faces.style.transform = ''
      for (const {card} of boards) card.style.translate = card.style.rotate = ''
    },
  }
}

function floatDevice(device: HTMLElement) {
  const face = device.querySelector<HTMLElement>('.tablet,.housing')!
  const shade = device.querySelector<HTMLElement>('.shadow')!
  const frame = device.querySelector('iframe')
  const motion = createMotion()
  const orientation = {pitch:0, yaw:0}
  // The LCD projection and the emulated accelerometer use the same angles.
  if (frame) Object.assign(frame, {tab5Pose: orientation})
  let width = device.getBoundingClientRect().width
  const observer = new ResizeObserver(([entry]) => { width = entry.contentRect.width })
  observer.observe(device)
  const lcd = frame?.contentWindow
  const events = new AbortController()
  const {signal} = events
  let hover = device.matches(':hover'), pressed = false
  function enter(e: PointerEvent) { if (e.pointerType !== 'touch') hover = true }
  function leave(e: PointerEvent) { if (e.pointerType !== 'touch') hover = false }
  function release(e: PointerEvent) {
    if (!pressed && !lcd) return
    pressed = false
    // Capture can leave :hover stuck on the iframe after an off-screen release.
    hover = e.pointerType === 'touch' || (lcd ? (e.clientX >= 0 && e.clientX < lcd.innerWidth &&
      e.clientY >= 0 && e.clientY < lcd.innerHeight) : device.matches(':hover'))
  }
  device.addEventListener('pointerenter',enter,{signal})
  device.addEventListener('pointerleave',leave,{signal})
  const panel = lcd ?? device
  const host = lcd ?? window
  panel.addEventListener('pointerdown',() => { pressed = true },{signal})
  host.addEventListener('pointerup',release,{signal})
  host.addEventListener('pointercancel',release,{signal})
  host.addEventListener('blur',() => { pressed = hover = false },{signal})
  window.addEventListener('pointerdown',e => {
    if (e.pointerType === 'touch') hover = device.contains(e.target as Node)
  },{signal})
  function reset() {
    orientation.pitch = orientation.yaw = 0
    face.style.transform = shade.style.transform = shade.style.opacity = ''
  }
  return {
    tick(dt: number) {
      // The stationary outer box and projected face both count as hover.
      const pose = motion(dt,hover || pressed || (!lcd && device.matches(':has(:focus-visible)')))
      if (!pose) {
        if (face.style.transform) reset()
        return
      }
      orientation.pitch = pose.pitch
      orientation.yaw = pose.yaw
      face.style.transform = `perspective(${width * 1.55}px) translate(${pose.x}%, ${pose.y}%)
        rotateZ(${pose.roll}deg) rotateY(${pose.yaw}rad) rotateX(${pose.pitch}rad)`
      shade.style.transform = `translate(${pose.shadowX}%, ${pose.shadowY}%) scale(.98, .975)`
      shade.style.opacity = String(pose.opacity)
    },
    stop() {
      observer.disconnect()
      events.abort()
      reset()
    },
  }
}

export function idle(page: HTMLElement) {
  const deck = page.querySelector<HTMLElement>('.deck')
  const device = page.querySelector<HTMLElement>('.device')
  if (!deck && !device) return () => {}
  let effect: ReturnType<typeof floatCards> | undefined
  function tick(_time: number, delta: number) {
    if (reduced.matches) return stop()
    effect?.tick(delta / 1000)
  }
  function stop() {
    gsap.ticker.remove(tick)
    effect?.stop()
    effect = undefined
  }
  function sync() {
    if (reduced.matches || (device && !device.hasAttribute('data-ready'))) return stop()
    gsap.ticker.remove(tick)
    if (document.hidden || document.documentElement.hasAttribute('data-busy')) return
    effect ??= deck ? floatCards(deck) : floatDevice(device!)
    gsap.ticker.add(tick)
  }
  const observer = new MutationObserver(sync)
  if (device) observer.observe(device,{attributes:true,attributeFilter:['data-ready']})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-busy']})
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
  return () => {
    observer.disconnect()
    reduced.removeEventListener('change',sync)
    document.removeEventListener('visibilitychange',sync)
    stop()
  }
}
