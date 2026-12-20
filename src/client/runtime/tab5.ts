export function attachDevice(device: HTMLElement) {
  const screen = device.querySelector<HTMLElement>('.lcd')!
  const status = screen.querySelector<HTMLElement>('.screen-status')!
  const retry = screen.querySelector('button')!
  const external = screen.querySelector('a')!
  const label = screen.querySelector('span')!
  let timer = 0, observer: MutationObserver | undefined, frame: HTMLIFrameElement | undefined
  function clear() {
    clearTimeout(timer)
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
    timer = window.setTimeout(fail, 15000)
    f.onload = () => {
      if (f !== frame) return
      const output = f.contentDocument?.querySelector('output')
      if (!output) return fail()
      function inspect() {
        if (frame !== f) return
        if (output?.hidden) {
          clearTimeout(timer)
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
