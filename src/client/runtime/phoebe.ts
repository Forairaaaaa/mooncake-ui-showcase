import { reduced } from '../motion/preferences'
import { demo } from './demo'
import { contact, type Panel } from './panel'

type Phoebe = {
  HEAPU8: Uint8Array
  _phoebe_input(action:number): void
  _phoebe_tap(y:number): void
  _phoebe_hold(down:boolean): void
  _phoebe_screen(): number
  _phoebe_label(): number
  _phoebe_frame(dt:number,year:number,month:number,day:number,weekday:number,seconds:number,reduced:boolean): number
}

const up = -1, ok = 0, down = 1, back = 2
const keys: Record<string,number> = {
  ArrowUp:up, w:up, ArrowDown:down, s:down,
  ArrowRight:ok, Enter:ok, ' ':ok, d:ok,
  ArrowLeft:back, Escape:back, Backspace:back, a:back,
}

export function bindPhoebe({device,canvas,present,wake,signal}:Panel, api:Phoebe) {
  const controls = device.querySelector<HTMLElement>('.phoebe-controls')!
  const buttons = controls.querySelectorAll<HTMLButtonElement>('button')
  const confirm = controls.querySelector<HTMLButtonElement>('.phoebe-ok')!
  const decoder = new TextDecoder()
  const instructions = canvas.getAttribute('aria-label')!
  function read(ptr:number) {
    const bytes = api.HEAPU8
    return decoder.decode(bytes.subarray(ptr,bytes.indexOf(0,ptr)))
  }
  let last = 0
  function refresh() {
    const screen = read(api._phoebe_screen())
    const label = read(api._phoebe_label())
    device.dataset.screen = screen
    device.dataset.selection = label
    canvas.setAttribute('aria-label',screen+(label ? ', '+label : '')+'. '+instructions)
    last ||= Math.round(performance.now())
    wake()
  }
  let feedback = 0, heldKey = ''
  function clearKeys() {
    clearTimeout(feedback)
    for (const button of buttons) button.removeAttribute('data-down')
  }
  function press(action:number) {
    heldKey = ''
    clearKeys()
    for (const button of buttons) {
      if (Number(button.dataset.action) === action) button.dataset.down = ''
    }
    feedback = window.setTimeout(clearKeys,140)
    api._phoebe_input(action)
    refresh()
  }
  function hold(active:boolean) {
    clearKeys()
    if (active) confirm.dataset.down = ''
    api._phoebe_hold(active)
    last ||= Math.round(performance.now())
    wake()
  }
  for (const button of buttons) {
    button.addEventListener('click',()=>press(Number(button.dataset.action)),{signal})
  }
  confirm.addEventListener('pointerdown',e=>{ if (e.isPrimary && !e.button) hold(true) },{signal})
  function cancel() {
    heldKey = ''
    hold(false)
  }
  confirm.addEventListener('pointercancel',cancel,{signal})
  confirm.addEventListener('pointerleave',()=>{ if (!heldKey) hold(false) },{signal})
  window.addEventListener('blur',cancel,{signal})
  document.addEventListener('visibilitychange',cancel,{signal})

  let start = 0
  contact(canvas,signal,(phase,x,y)=>{
    if (phase === 'down') start = y
    if (phase !== 'up') return
    if (Math.abs(start-y) > .12) press(y < start ? down : up)
    else if (x>=0 && x<1 && y>=0 && y<1) {
      api._phoebe_tap(Math.floor(y*168))
      refresh()
    }
  })
  device.addEventListener('keydown',e=>{
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    if (e.target instanceof HTMLButtonElement && (e.key === 'Enter' || e.key === ' ')) return
    const action = keys[e.key]
    if (action === undefined) return
    e.preventDefault()
    if (e.repeat && Math.abs(action) !== 1) return
    if (action === ok) {
      heldKey = e.key
      hold(true)
    } else press(action)
  },{signal})
  device.addEventListener('keyup',e=>{
    if (heldKey && e.key === heldKey) press(ok)
  },{signal})
  device.addEventListener('focusout',()=>{
    if (heldKey) cancel()
  },{signal})

  controls.inert = false
  signal.addEventListener('abort',()=>{
    clearKeys()
    controls.inert = true
    delete device.dataset.screen
    delete device.dataset.selection
  },{once:true})
  refresh()
  // Follow the ball between the two widgets, then leave both unchanged.
  const tap = (after:number,action:number)=>({after,tap:()=>press(action)})
  demo(device,signal,[
    tap(3200,down), tap(1450,ok), tap(1250,down), tap(1150,up), tap(1150,down),
    {after:1200,duration:260,move:t=>{ if (t === 0) hold(true) },
      release:cancelled=>cancelled ? cancel() : press(ok)},
    tap(1450,up), tap(1000,down), tap(1150,back), tap(950,back), tap(800,back),
  ])

  return (now:number) => {
    const clock = new Date()
    const stamp = Math.max(last,Math.round(now))
    const state = api._phoebe_frame(last ? stamp-last : 0,clock.getFullYear(),clock.getMonth()+1,
      clock.getDate(),clock.getDay(),clock.getHours()*3600+clock.getMinutes()*60+clock.getSeconds(),reduced.matches)
    if (state) present()
    last = state === 2 ? stamp : 0
    return state === 2 ? 0 : 1000-clock.getMilliseconds()
  }
}
