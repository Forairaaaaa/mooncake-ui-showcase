import { reduced } from '../motion/preferences'
import { demo } from './demo'
import { contact, type Panel } from './panel'

type Rachel = {
  HEAPU8: Uint8Array
  _rachel_input(direction:number): void
  _rachel_hold(down:boolean): void
  _rachel_tap(x:number,y:number): void
  _rachel_screen(): number
  _rachel_label(): number
  _rachel_frame(dt:number,minute:number,reduced:boolean): number
}

const previous = -1, next = 1, open = 0, back = 2
const keys: Record<string,number> = {
  ArrowUp:previous, ArrowLeft:previous, ArrowRight:next, ArrowDown:next,
  Enter:open, ' ':open, a:open, Escape:back, Backspace:back, b:back,
}

export function bindRachel({device,canvas,present,wake,signal}:Panel, api:Rachel) {
  const controls = device.querySelector<HTMLElement>('.rachel-controls')!
  const stick = controls.querySelector<HTMLButtonElement>('.stick')!
  const confirm = controls.querySelector<HTMLButtonElement>('.right')!
  const cancel = controls.querySelector<HTMLButtonElement>('.select')!
  const decoder = new TextDecoder()
  function read(ptr:number) {
    const bytes = api.HEAPU8
    return decoder.decode(bytes.subarray(ptr,bytes.indexOf(0,ptr)))
  }
  const instructions = canvas.getAttribute('aria-label')
  let screenPtr = 0
  function describe() {
    screenPtr = api._rachel_screen()
    const screen = read(screenPtr)
    const label = read(api._rachel_label())
    device.dataset.screen = screen
    device.dataset.selection = label
    canvas.setAttribute('aria-label', (screen === label ? screen : screen + ', ' + label) + '. ' + instructions)
  }
  // An idle screen may have slept for a minute. Start the firmware clock
  // at the input, then use the browser's elapsed milliseconds without a cap.
  let last: number | undefined
  function redraw() {
    last ??= Math.round(performance.now())
    wake()
  }
  let held = false
  function hold(down:boolean) {
    if (held === down || (down && (reduced.matches || device.dataset.screen === 'Launcher'))) return
    held = down
    api._rachel_hold(down)
    redraw()
  }
  function press(action:number) {
    if (action !== open) hold(false)
    held = false
    api._rachel_input(action)
    describe()
    redraw()
  }
  function tilt(x:number,y:number) {
    stick.style.setProperty('--stick-x', x * 1.15 + 'cqw')
    stick.style.setProperty('--stick-y', y * 1.15 + 'cqw')
  }
  // A short push at the rim or a drag from the centre gives one detent.
  let direction = 0, pushed = false
  let feedback = 0
  function release() {
    clearTimeout(feedback)
    tilt(0,0)
    confirm.removeAttribute('data-down')
    cancel.removeAttribute('data-down')
  }
  function showPress(action:number) {
    release()
    if (action === open) confirm.dataset.down = ''
    else if (action === back) cancel.dataset.down = ''
    else if (device.dataset.screen === 'Launcher') tilt(action,0)
    else tilt(0,action)
    feedback = window.setTimeout(release,160)
    press(action)
  }
  contact(stick,signal,(phase,x,y)=>{
    if (phase === 'down') release()
    if (phase === 'up' || phase === 'cancel') {
      if (phase === 'up' && !pushed) press(open)
      else hold(false)
      tilt(0,0)
      direction = 0
      pushed = false
      return
    }
    const dx = x * 2 - 1, dy = y * 2 - 1
    const distance = Math.hypot(dx,dy)
    if (distance < .3) {
      if (phase === 'down') hold(true)
      direction = 0
      tilt(0,0)
      return
    }
    const step = Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy)
    if (step !== direction) press(step)
    pushed = true
    direction = step
    tilt(dx/distance,dy/distance)
  })
  stick.addEventListener('click',e=>{ if (!e.detail) press(open) },{signal})
  for (const button of controls.querySelectorAll<HTMLButtonElement>('[data-action]')) {
    const action = Number(button.dataset.action)
    if (action === open) {
      button.addEventListener('pointerdown',e=>{ if (e.isPrimary && !e.button) hold(true) },{signal})
      button.addEventListener('pointercancel',()=>hold(false),{signal})
      button.addEventListener('pointerleave',()=>hold(false),{signal})
    }
    button.addEventListener('click',()=>press(action),{signal})
  }

  let startX = 0, startY = 0
  contact(canvas,signal,(phase,x,y)=>{
    if (phase === 'down') { startX = x; startY = y }
    if (phase !== 'up') return
    const dx = startX-x, dy = startY-y
    if (Math.max(Math.abs(dx),Math.abs(dy)) > .1) {
      press(Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy))
    } else if (x >= 0 && x < 1 && y >= 0 && y < 1) {
      api._rachel_tap(Math.floor(x*240),Math.floor(y*240))
      describe()
      redraw()
    }
  })
  device.addEventListener('keydown',e=>{
    if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing) return
    if (e.target instanceof HTMLButtonElement && ['Enter',' '].includes(e.key)) return
    const action = keys[e.key]
    if (action === undefined) return
    e.preventDefault()
    if (e.repeat && Math.abs(action) !== 1) return
    if (action === open) hold(true)
    if (held && action === open) {
      release()
      confirm.dataset.down = ''
    } else showPress(action)
  },{signal})
  device.addEventListener('keyup',e=>{
    if (keys[e.key] === open && held) {
      release()
      press(open)
    }
  },{signal})
  const cancelHold = () => { hold(false); release() }
  window.addEventListener('blur',cancelHold,{signal})
  document.addEventListener('visibilitychange',cancelHold,{signal})

  controls.inert = false
  signal.addEventListener('abort',()=>{
    release()
    controls.inert = true
    delete device.dataset.screen
    delete device.dataset.selection
  },{once:true})
  describe()
  // Return to the opening icon before repeating the tour.
  demo(device,signal,[
    [3400,previous], [1800,open], // Settings
    [2000,next], [1300,next], [1300,next], [1200,open], // Time
    [1700,next], [1900,back], [1400,back], [1300,next],
  ].map(([after,action]) => ({after,tap:()=>showPress(action)})))
  return (now:number) => {
    const time = new Date()
    const stamp = Math.max(last ?? 0,Math.round(now))
    const dt = stamp - (last ?? stamp)
    const frame = api._rachel_frame(dt,time.getHours()*60 + time.getMinutes(),reduced.matches)
    last = frame === 2 ? stamp : undefined
    if (frame) present()
    if (api._rachel_screen() !== screenPtr) describe()
    if (frame === 2) return 0
    return device.dataset.screen === 'Launcher' ? 60000 - time.getSeconds()*1000 - time.getMilliseconds() : Infinity
  }
}
