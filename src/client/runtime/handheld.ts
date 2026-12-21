import { bindMonica } from './monica'
import { bindPlayer } from './player'
import { bindPhoebe } from './phoebe'
import { bindRachel } from './rachel'
import { bindWatch } from './watch'
import { loading } from './loading'

type Display = {
  HEAPU8: Uint8Array
  _display_init(width:number,height:number,useGL:number): number
  _display_draws(): number
  _display_pixels(): number
  _display_stop(): void
}

function screen(device: HTMLElement, api: Display, signal: AbortSignal, useGL: boolean) {
  const original = device.querySelector('canvas')!
  const {width,height} = original
  let canvas = original.cloneNode(false) as HTMLCanvasElement
  original.replaceWith(canvas)
  signal.addEventListener('abort',()=>{
    api._display_stop()
    canvas.replaceWith(original)
    delete device.dataset.renderer
  },{once:true})
  // The native renderer resolves this selector synchronously at init. Scope
  // it to that call so two visible WebGL devices never bind the same canvas.
  let mode: number
  canvas.id = 'showcase-display'
  try {
    mode = api._display_init(width,height,Number(useGL))
  } finally {
    canvas.removeAttribute('id')
  }
  if (mode < 0) throw Error('Display initialization failed')
  if (mode) {
    const present = () => {
      if (api._display_draws() <= 0) throw Error('WebGL render failed')
    }
    device.dataset.renderer = 'webgl2'
    return {device,canvas,signal,present}
  }
  // A failed GL initialization can still leave the first canvas bound to GL.
  const fresh = original.cloneNode(false) as HTMLCanvasElement
  canvas.replaceWith(fresh)
  canvas = fresh
  const context = canvas.getContext('2d',{alpha:false})
  if (!context) throw Error('Canvas unavailable')
  const frame = context.createImageData(width,height)
  const present = () => {
    if (api._display_draws() < 0) throw Error('Rasterization failed')
    const start = api._display_pixels()
    frame.data.set(api.HEAPU8.subarray(start,start+frame.data.length))
    context.putImageData(frame,0,0)
  }
  device.dataset.renderer = 'cpu'
  return {device,canvas,signal,present}
}

export function attachHandheld(device: HTMLElement) {
  const status = device.querySelector<HTMLElement>('.load-status')!
  const message = status.querySelector('span')!
  const retry = status.querySelector('button')!
  let stop = () => {}
  let attempt = 0
  // Monica's many small vector paths are faster as one MooncakeUI software frame.
  let useGL = device.dataset.kind !== 'monica'
  async function load() {
    stop()
    const controller = new AbortController()
    const {signal} = controller
    let frame = 0, timer = 0
    const fail = () => {
      if (signal.aborted) return
      if (useGL && device.dataset.renderer === 'webgl2') {
        useGL = false
        void load()
        return
      }
      stop()
      message.textContent = 'Could not start.'
      status.hidden = retry.hidden = false
    }
    const finishLoading = loading(status, fail)
    stop = () => {
      controller.abort()
      finishLoading()
      cancelAnimationFrame(frame)
      clearTimeout(timer)
      delete device.dataset.ready
      delete device.dataset.off
      status.hidden = false
      retry.hidden = true
      message.textContent = 'Loading…'
    }
    const url = new URL(device.dataset.src!,location.href)
    url.searchParams.set('v',new URL(import.meta.url).pathname.split('/').pop()!)
    if (attempt++) url.searchParams.set('retry',String(attempt))
    try {
      const {default: create} = await import(/* @vite-ignore */ url.href)
      if (signal.aborted) return
      const api = await create({locateFile: (file:string)=>new URL(file+url.search,url).href})
      if (signal.aborted) return
      const panel = {...screen(device,api,signal,useGL), wake}
      panel.canvas.addEventListener('webglcontextlost',fail,{signal})
      const bind = device.dataset.kind === 'ipod' ? bindPlayer :
        device.dataset.kind === 'monica' ? bindMonica :
        device.dataset.kind === 'phoebe' ? bindPhoebe :
        device.dataset.kind === 'rachel' ? bindRachel : bindWatch
      const draw = bind(panel,api)
      function wake() {
        clearTimeout(timer)
        if (!frame && !signal.aborted && !document.hidden) frame = requestAnimationFrame(animate)
      }
      function animate(now:number) {
        frame = 0
        if (signal.aborted || document.hidden) return
        try {
          const delay = draw(now)
          if (!delay) wake()
          else if (Number.isFinite(delay)) timer = window.setTimeout(wake,delay)
        } catch { fail() }
      }
      document.addEventListener('visibilitychange',wake,{signal})
      draw(performance.now())
      finishLoading()
      status.hidden = true
      device.dataset.ready = ''
      wake()
    } catch { fail() }
  }
  retry.onclick = load
  void load()
  return () => { stop(); retry.onclick = null }
}
