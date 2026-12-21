import { loading } from './loading'
import { demo } from './demo'

type Tab5Frame = HTMLIFrameElement & {
  tab5Input?: (phase:'down'|'move'|'up'|'cancel', x:number, y:number) => void
}

function preview(device:HTMLElement, frame:Tab5Frame, signal:AbortSignal) {
  const send = frame.tab5Input
  if (!send) return
  // Native 1280 × 720 coordinates, independent of CSS scale and the LCD filter.
  const tap = (after:number, x:number, y:number) => ({
    after,
    tap() { send('down',x,y); send('up',x,y) },
  })
  const close = (after:number) => tap(after,40,40)
  const calendar = (after:number) => tap(after,1062,132)
  demo(device,signal,[
    calendar(3200), // Wait for the boot animation.
    {
      after:1150, duration:420,
      move:p => send(p === 0 ? 'down' : 'move',1084,Math.round(522 - 158*p)),
      release:cancel => send(cancel ? 'cancel' : 'up',1084,364),
    },
    close(1450), // Leave the clock unchanged.
    calendar(930), close(120), // Catch the spring on its way out.
    tap(900,1053,245), // GPIO
    tap(1100,250,325),
    tap(340,250,388),
    tap(970,250,388),
    tap(280,250,325),
    close(720),
    // The IMU samples the floating case's pitch and yaw. Let the balls
    // roll with the tablet instead of trying to grab a moving target.
    tap(950,1011,558),
    close(3800),
  ],frame.contentWindow!)
}

export function attachDevice(device: HTMLElement) {
  const screen = device.querySelector<HTMLElement>('.lcd')!
  const status = screen.querySelector<HTMLElement>('.screen-status')!
  const retry = screen.querySelector('button')!
  const external = screen.querySelector('a')!
  const label = screen.querySelector('span')!
  let finishLoading = () => {}
  let observer: MutationObserver | undefined, frame: HTMLIFrameElement | undefined
  let controller: AbortController | undefined
  function clear() {
    controller?.abort()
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
    f.dataset.drag = ''
    f.src = device.dataset.src!
    f.style.visibility = 'hidden'
    finishLoading = loading(status, fail)
    f.onload = () => {
      if (f !== frame) return
      const output = f.contentDocument?.querySelector('output')
      if (!output) return fail()
      function inspect() {
        if (frame !== f) return
        if (output?.hidden) {
          finishLoading()
          observer?.disconnect()
          status.hidden = true
          f.style.visibility = ''
          device.dataset.ready = ''
          controller = new AbortController()
          preview(device,f,controller.signal)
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
