import { gsap } from 'gsap'
import { createMotion, Spring } from './float'
import type { Scene } from '../scenes'
import { reduced } from './preferences'
import { advanceDemo } from '../runtime/demo'

function paintShadow(shade: HTMLElement, pose: ReturnType<ReturnType<typeof createMotion>>) {
  if (!pose) {
    if (shade.style.willChange) shade.style.transform = shade.style.opacity = shade.style.willChange = ''
    return
  }
  if (!shade.style.willChange) shade.style.willChange = 'transform, opacity'
  shade.style.transform = `translate(${pose.shadowX}%, ${pose.shadowY}%) scale(.98, .975)`
  shade.style.opacity = String(pose.opacity)
}

function floatCards(deck: HTMLElement, placeholder: HTMLElement | null) {
  const cards = deck.querySelector<HTMLElement>('.cards')!
  const faces = cards.querySelector<HTMLElement>('.faces')!
  const boards = [...cards.querySelectorAll<HTMLElement>('.board')].map(card => ({card, motion:createMotion()}))
  // Keep the moving cards off the static cover's paint layer.
  for (const {card} of boards) card.style.willChange = 'transform'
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
        if (placeholder && !placeholder.hidden && card.dataset.depth === '0') {
          placeholder.style.translate = card.style.translate
          placeholder.style.rotate = card.style.rotate
        }
      }
    },
    stop() {
      cards.removeEventListener('pointermove',move)
      cards.removeEventListener('pointerleave',leave)
      cards.removeEventListener('pointerdown',leave)
      faces.style.transform = ''
      if (placeholder) placeholder.style.translate = placeholder.style.rotate = ''
      for (const {card} of boards) card.style.translate = card.style.rotate = card.style.willChange = ''
    },
  }
}

function floatDevice(panel: HTMLElement, device: HTMLElement, placeholder: HTMLElement) {
  const face = device.querySelector<HTMLElement>('.tablet,.housing')!
  const shade = device.querySelector<HTMLElement>('.shadow')!
  const retry = device.querySelector<HTMLButtonElement>('[role=status] button')!
  const light = new Spring(panel.hasAttribute('data-started') ? 1 : 0)
  if (!light.value) device.style.setProperty('--backlight', '0')
  const motion = createMotion()
  const orientation = {pitch:0, yaw:0}
  let width = device.offsetWidth
  const observer = new ResizeObserver(([entry]) => { width = entry.contentRect.width })
  observer.observe(device)
  let lcd: Window | null = null
  const events = new AbortController()
  const {signal} = events
  let hover = device.matches(':hover'), pressed = false
  function enter(e: PointerEvent) { if (e.pointerType !== 'touch') hover = true }
  function leave(e: PointerEvent) { if (e.pointerType !== 'touch') hover = false }
  function release(e: PointerEvent) {
    if (!pressed && e.currentTarget !== lcd) return
    pressed = false
    // Capture can leave :hover stuck on the iframe after an off-screen release.
    hover = e.pointerType === 'touch' || (lcd && e.currentTarget === lcd ? (e.clientX >= 0 && e.clientX < lcd.innerWidth &&
      e.clientY >= 0 && e.clientY < lcd.innerHeight) : device.matches(':hover'))
  }
  device.addEventListener('pointerenter',enter,{signal})
  device.addEventListener('pointerleave',leave,{signal})
  // A slow turn may leave the case floating long before the LCD is created.
  // Bind the new screen to the current pose without resetting the case.
  function press() { pressed = true }
  function blur() { pressed = hover = false }
  function connect(frame: HTMLIFrameElement) {
    lcd = frame.contentWindow
    Object.assign(frame, {tab5Pose: orientation})
    lcd?.addEventListener('pointerdown',press,{signal})
    lcd?.addEventListener('pointerup',release,{signal})
    lcd?.addEventListener('pointercancel',release,{signal})
    lcd?.addEventListener('blur',blur,{signal})
  }
  const frame = device.querySelector('iframe')
  if (frame) connect(frame)
  device.addEventListener('load',e=>{
    if (e.target instanceof HTMLIFrameElement) connect(e.target)
  },{signal,capture:true})
  device.addEventListener('pointerdown',press,{signal})
  window.addEventListener('pointerup',release,{signal})
  window.addEventListener('pointercancel',release,{signal})
  window.addEventListener('blur',blur,{signal})
  window.addEventListener('pointerdown',e => {
    if (e.pointerType === 'touch') hover = device.contains(e.target as Node)
  },{signal})
  function reset() {
    orientation.pitch = orientation.yaw = 0
    face.style.transform = placeholder.style.transform = ''
    paintShadow(shade, null)
  }
  return {
    tick(dt: number) {
      if (light.value < 1 && panel.hasAttribute('data-started')) {
        const level = light.advance(dt,1,32)
        if (level === 1) device.style.removeProperty('--backlight')
        else device.style.setProperty('--backlight',String(level))
      }
      // The stationary outer box and projected face both count as hover.
      const steady = hover || pressed || !retry.hidden || device.matches(':has(:focus-visible)')
      advanceDemo(device,dt,steady)
      const pose = motion(dt,steady)
      if (!pose) {
        if (face.style.transform) reset()
        return
      }
      // Composite the blurred silhouette while floating, then release it at rest.
      paintShadow(shade, pose)
      orientation.pitch = pose.pitch
      orientation.yaw = pose.yaw
      face.style.transform = `perspective(${width * 1.55}px) translate(${pose.x}%, ${pose.y}%)
        rotateZ(${pose.roll}deg) rotateY(${pose.yaw}rad) rotateX(${pose.pitch}rad)`
      if (!placeholder.hidden) placeholder.style.transform = face.style.transform
    },
    stop() {
      advanceDemo(device,0,true)
      observer.disconnect()
      events.abort()
      device.style.removeProperty('--backlight')
      reset()
    },
  }
}

export function idle({root, panel}: Scene) {
  const device = panel.querySelector<HTMLElement>('.device')
  const stack = panel.querySelector<HTMLElement>('.stack-game')
  const deck = stack ?? root.querySelector<HTMLElement>('.deck')
  const placeholder = panel.querySelector<HTMLElement>('.panel-placeholder')
  if (!deck && !device) return
  let effect: ReturnType<typeof floatCards> | undefined
  function tick(_time: number, delta: number) {
    if (reduced.matches) return stop()
    effect?.tick(Math.min(delta, 40) / 1000)
  }
  function stop() {
    gsap.ticker.remove(tick)
    effect?.stop()
    effect = undefined
  }
  function sync() {
    if (reduced.matches || root.hidden) return stop()
    if (stack && !stack.matches('[data-state=auto], [data-state=manual]')) return stop()
    gsap.ticker.remove(tick)
    // Keep the visible shells floating independently of the simulators.
    if (document.hidden) {
      if (device) advanceDemo(device,0,true)
      return
    }
    effect ??= deck ? floatCards(deck, placeholder) : floatDevice(panel, device!, placeholder!)
    gsap.ticker.add(tick)
  }
  const observer = new MutationObserver(sync)
  observer.observe(root,{attributes:true,attributeFilter:['hidden']})
  if (stack) observer.observe(stack,{attributes:true,attributeFilter:['data-state']})
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
}
