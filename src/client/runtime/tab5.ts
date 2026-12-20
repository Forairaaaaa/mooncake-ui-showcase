import { loading } from './loading'
import { moved } from './panel'

// The embedded renderer consumes pointerdown immediately. Deliver that edge
// only once a finger lifts without swiping, while the pointer is still active.
function tapOnly(body: HTMLElement) {
  let finger: PointerEvent | undefined
  body.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e === finger) return
    e.stopImmediatePropagation()
    finger = e.isPrimary ? e : undefined
  }, true)
  body.addEventListener('pointermove', e => {
    if (e.pointerId === finger?.pointerId && moved(finger,e)) finger = undefined
  }, true)
  body.addEventListener('pointercancel', () => { finger = undefined }, true)
  body.addEventListener('pointerup', e => {
    if (!finger || e.pointerId !== finger.pointerId) return
    if (!moved(finger,e)) body.dispatchEvent(finger)
    finger = undefined
  }, true)
}

export function attachDevice(device: HTMLElement) {
  const screen = device.querySelector<HTMLElement>('.lcd')!
  const status = screen.querySelector<HTMLElement>('.screen-status')!
  const retry = screen.querySelector('button')!
  const external = screen.querySelector('a')!
  const label = screen.querySelector('span')!
  let finishLoading = () => {}
  let observer: MutationObserver | undefined, frame: HTMLIFrameElement | undefined
  function clear() {
    finishLoading()
    observer?.disconnect()
    frame?.remove()
    frame = undefined
    delete device.dataset.ready
  }
  function fail() {
    clear()
    label.textContent = 'Tab5 could not start.'
    status.hidden = retry.hidden = external.hidden = false
  }
  function load() {
    clear()
    label.textContent = 'Loading Tab5…'
    status.hidden = false
    retry.hidden = external.hidden = true
    const f = document.createElement('iframe')
    frame = f
    f.title = device.dataset.label!
    f.src = device.dataset.src!
    f.style.visibility = 'hidden'
    finishLoading = loading(status, fail)
    f.onload = () => {
      if (f !== frame) return
      const output = f.contentDocument?.querySelector('output')
      if (!output) return fail()
      tapOnly(output.ownerDocument.body)
      function inspect() {
        if (frame !== f) return
        if (output?.hidden) {
          finishLoading()
          observer?.disconnect()
          status.hidden = true
          f.style.visibility = ''
          device.dataset.ready = ''
        } else if (/could not/i.test(output?.textContent ?? '')) fail()
      }
      observer = new MutationObserver(inspect)
      observer.observe(output, {attributes:true,childList:true})
      inspect()
    }
    screen.append(f)
  }
  retry.onclick = load
  load()
  return () => { clear(); retry.onclick = null }
}
