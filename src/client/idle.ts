import { gsap } from 'gsap'
import { reduced } from './motion'

function floatCards(page: HTMLElement) {
  const cards = [...page.querySelectorAll('canvas')]
  const tracks = cards.map((card,i) => {
    const pose = {amount:i ? 1 : -1}
    return gsap.to(pose,{
      amount:i ? -1 : 1, duration:i ? 5.3 : 6.8, ease:'sine.inOut', repeat:-1, yoyo:true,
      onUpdate() {
        card.style.translate = '0 ' + (pose.amount * 1.25) + '%'
        card.style.rotate = (pose.amount * .65) + 'deg'
      },
    }).progress(.5)
  })
  return {
    steady(value:boolean) {
      tracks.forEach(track => track.paused(value))
    },
    stop() {
      tracks.forEach(track => track.kill())
      for (const card of cards) card.style.translate = card.style.rotate = ''
    },
  }
}

function floatDevice(tablet: HTMLElement) {
  const pose = {angle:-1, depth:1}
  function render() {
    const amount = pose.angle * pose.depth
    tablet.style.transform = 'perspective(1400px) rotateY(' + amount*3 +
      'deg) rotateX(' + (-2.5*amount) + 'deg) translateY(' + amount + '%)'
  }
  const track = gsap.to(pose,{
    angle:1, duration:7, ease:'sine.inOut', repeat:-1, yoyo:true, onUpdate:render,
  }).progress(.5)
  let level: gsap.core.Tween | undefined
  return {
    steady(value:boolean) {
      track.paused(value)
      level?.kill()
      if (matchMedia('(hover:hover)').matches) {
        level = gsap.to(pose,{depth:value ? 0 : 1,duration:.24,onUpdate:render})
      }
    },
    stop() {
      level?.kill()
      track.kill()
      tablet.style.transform = ''
    },
  }
}

export function idle(page: HTMLElement) {
  const deck = page.querySelector<HTMLElement>('.deck')
  const device = page.querySelector<HTMLElement>('.device')
  const surface = deck ?? device
  if (!surface) return () => {}
  let effect: ReturnType<typeof floatCards> | undefined
  let steady = false

  function sync() {
    if (document.hidden || reduced.matches || (device && !device.hasAttribute('data-ready'))) {
      effect?.stop()
      effect = undefined
      steady = false
      return
    }
    effect ??= deck ? floatCards(page) : floatDevice(device!.querySelector('.tablet')!)
    const hold = document.documentElement.hasAttribute('data-busy') || (deck
      ? deck.matches(':focus-within,[data-moving],[data-state=playing]')
      : device!.matches(':hover,:focus-within'))
    if (steady !== hold) {
      steady = hold
      effect.steady(hold)
    }
  }
  const observer = new MutationObserver(sync)
  observer.observe(surface,{attributes:true,attributeFilter:['data-state','data-ready','data-moving']})
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-busy']})
  const events = ['focusin','focusout','pointerenter','pointerleave']
  events.forEach(kind=>surface.addEventListener(kind,sync))
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
  return () => {
    observer.disconnect()
    events.forEach(kind=>surface.removeEventListener(kind,sync))
    reduced.removeEventListener('change',sync)
    document.removeEventListener('visibilitychange',sync)
    effect?.stop()
  }
}
