import { contact, type Panel } from './panel'
import { demo } from './demo'

type StopWatch = {
  HEAPU8: Uint8Array
  _watch_frame(now:number,x:number,y:number,down:number,keys:number): number
  _watch_page(): number
  _watch_selection(): number
  _watch_brightness(): number
  _watch_badge_pixels(slot:number): number
}

// Indexed by Page in devices/stopwatch.cc. The launcher can change selection
// without leaving its page, so keep its accessible name in sync too.
const browse = ['A · Previous','B · Next']
const screens = [
  {id:'home', title:'', label:'Watch home. A and B browse apps. Enter opens the selected app.', keys:browse},
  {id:'alarm', title:'AlarmClock', label:'Alarm clock'},
  {id:'face', title:'WatchFace', label:'Watch face. Use A or B to change faces.', keys:browse},
  {id:'stopwatch', title:'Stopwatch', label:'Stopwatch. B to start or stop. A to record a lap or reset.',
    keys:['A · Lap or reset','B · Start or stop']},
  {id:'badge', title:'Badge', label:'Badge. Hold to choose up to six local images. A and B browse.', keys:browse},
  {id:'imu', title:'IMU', label:'IMU. Drag to tilt.'},
  {id:'spectrum', title:'Audio.FFT', label:'Simulated audio spectrum'},
  {id:'wheel', title:'LuckyWheel', label:'Lucky wheel', keys:['A · Spin left','B · Spin right']},
  {id:'settings', title:'Settings', label:'Settings. A goes back.', keys:['A · Back','B']},
]
const resetKey = 4, homeKey = 8, badgeKey = 16, cancelKey = 32

// The firmware sends an edited badge over Wi-Fi. Keep the selected photo
// inside this tab and pass only a square of RGB565 pixels to the display.
async function loadBadge(file:File, slot:number, api:StopWatch, signal:AbortSignal) {
  const image = await createImageBitmap(file)
  try {
    if (signal.aborted) return
    const scratch = document.createElement('canvas')
    scratch.width = scratch.height = 466
    const context = scratch.getContext('2d',{alpha:false})!
    const size = Math.min(image.width,image.height)
    context.drawImage(image,(image.width-size)/2,(image.height-size)/2,size,size,0,0,466,466)
    const {data} = context.getImageData(0,0,466,466)
    const address = api._watch_badge_pixels(slot)
    if (!address) return
    const pixels = new Uint16Array(api.HEAPU8.buffer,address,466*466)
    for (let i=0; i<pixels.length; ++i) {
      pixels[i] = (data[4*i] & 248)<<8 | (data[4*i+1] & 252)<<3 | data[4*i+2]>>3
    }
  } finally { image.close() }
}

export function bindWatch({device,canvas,present,signal,wake}:Panel, api:StopWatch) {
  const power = device.querySelector<HTMLButtonElement>('.power')!
  const home = device.querySelector<HTMLButtonElement>('.watch-home')!
  const buttons = [...device.querySelectorAll<HTMLButtonElement>('[data-key]')]
  const picker = document.createElement('input')
  picker.type = 'file'
  picker.accept = 'image/*'
  picker.multiple = true
  picker.addEventListener('change',async () => {
    const files = Array.from(picker.files ?? []).slice(0,6)
    picker.value = ''
    let slot = 0
    for (const file of files) {
      if (signal.aborted) return
      try {
        await loadBadge(file,slot,api,signal)
        ++slot
      } catch { /* Skip unsupported images without losing the other slots. */ }
    }
    input(badgeKey)
  },{signal})
  picker.addEventListener('cancel',() => input(badgeKey),{signal})

  let x = 0, y = 0, down = false, keys = 0, hold = 0
  let active = '', selected = 0, brightness = 100, lastInput = 0
  function draw(command = keys) {
    if (signal.aborted || device.hasAttribute('data-off')) return false
    const result = api._watch_frame(performance.now(),x,y,Number(down),command)
    if (result & 1) present()
    const page = screens[api._watch_page()]
    const selection = page.id === 'home' ? api._watch_selection() : 0
    if (page.id !== active || selection !== selected) {
      active = device.dataset.screen = page.id
      selected = selection
      canvas.setAttribute('aria-label',selected ? screens[selected].title+'. '+page.label : page.label)
      const actions = page.keys ?? ['A','B']
      buttons.forEach((button,i) => button.setAttribute('aria-label',actions[i]))
    }
    const level = api._watch_brightness()
    if (brightness !== level) {
      brightness = level
      canvas.style.filter = brightness === 100 ? '' : 'brightness(' + brightness + '%)'
    }
    if (result & 2) picker.click()
    return !!result
  }
  function input(command = keys) {
    lastInput = performance.now()
    draw(command)
    wake()
  }
  function press(button:HTMLButtonElement, held:boolean, cancelled=false) {
    const mask = Number(button.dataset.key)
    keys = held ? keys|mask : keys&~mask
    button.toggleAttribute('data-down',held)
    clearTimeout(hold)
    if (keys === 3) hold = window.setTimeout(goHome,550)
    input(cancelled ? cancelKey | keys : keys)
  }
  function clear() {
    for (const button of buttons) if (button.hasAttribute('data-down')) press(button,false)
  }
  function goHome() {
    clearTimeout(hold)
    keys = 0
    down = false
    for (const button of buttons) button.removeAttribute('data-down')
    input(homeKey)
  }
  function touch(px:number,py:number,held:boolean) {
    x = Math.round(px)
    y = Math.round(py)
    down = held
    input()
  }
  function openApp() {
    touch(233,218,true)
    touch(233,218,false)
  }
  // Sample both edges even for a click shorter than one animation frame.
  for (const button of buttons) {
    contact(button,signal,phase=>{
      if (phase !== 'move') press(button,phase==='down',phase==='cancel')
    })
    button.addEventListener('click',e=>{
      if (e.detail === 0) { press(button,true); press(button,false) }
    },{signal})
  }
  home.addEventListener('click',goHome,{signal})
  for (const event of ['keydown','keyup'] as const) {
    device.addEventListener(event,e=>{
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat || home.disabled) return
      if (e.key === 'Home' || (e.key === 'Enter' && e.target === canvas && active === 'home')) {
        e.preventDefault()
        if (event === 'keydown') e.key === 'Home' ? goHome() : openApp()
        return
      }
      const button = e.code==='KeyA' || (active==='home' && e.key==='ArrowLeft') ? buttons[0]
        : e.code==='KeyB' || (active==='home' && e.key==='ArrowRight') ? buttons[1] : null
      if (!button) return
      e.preventDefault()
      press(button,event==='keydown')
    },{signal})
  }
  device.addEventListener('focusout',clear,{signal})
  window.addEventListener('blur',clear,{signal})
  function release(cancel:boolean) {
    if (cancel && down && active === 'stopwatch') touch(-1,-1,true)
    down = false
    input(cancel ? cancelKey | keys : keys)
  }
  contact(canvas,signal,(phase,u,v)=>{
    if (phase === 'cancel') return release(true)
    const px = u*466, py = v*466
    if (phase === 'up' && down) touch(px,py,true)
    touch(px,py,phase!=='up')
  })
  function setPower(on:boolean) {
    clear()
    down = false
    device.toggleAttribute('data-off',!on)
    power.setAttribute('aria-pressed',String(on))
    for (const button of [...buttons,home]) button.disabled=!on
    canvas.inert=!on
  }
  // C152 power key: one press resets / boots, a second quick press switches it off.
  let lastPress = -Infinity
  power.addEventListener('click',e=>{
    const off = device.hasAttribute('data-off')
    const double = !off && e.timeStamp-lastPress < 350
    lastPress = double || off ? -Infinity : e.timeStamp
    setPower(!double)
    if (!double) input(resetKey)
  },{signal})
  signal.addEventListener('abort',()=>{
    clearTimeout(hold)
    setPower(true)
    delete device.dataset.screen
  },{once:true})

  const push = (after:number, button:HTMLButtonElement) => ({
    after, duration:130,
    move:(p:number) => { if (p === 0) press(button,true) },
    release:(cancel:boolean) => press(button,false,cancel),
  })
  const [a,b] = buttons
  const previous = (after:number) => push(after,a)
  demo(device,signal,[
    push(1450,b), push(1200,a), push(950,b), // Start, lap, stop.
    {after:1150,tap:goHome},
    // Let the first two glows settle before browsing in quicker runs.
    previous(1400), {after:1450,tap:openApp}, // WatchFace
    {after:2600,tap:goHome},
    previous(750), previous(430), {after:1000,tap:openApp}, // Settings
    {
      after:950, duration:380,
      move:p => touch(36,334-203*p,true),
      release,
    },
    {after:1650,tap:goHome},
    previous(760), previous(410), previous(300), previous(340), previous(510),
    {after:1100,tap:openApp}, // Stopwatch
  ])
  return (now:number) => {
    if (device.hasAttribute('data-off')) return Infinity
    const painted = draw()
    if (down || keys || now-lastInput < 900 || painted) return 0
    // The spectrum samples between display frames at its own cadence.
    if (active === 'spectrum') return 0
    // Check the clock, status timeout and fading scrollbar while at rest.
    return active === 'stopwatch' ? 500 : 80
  }
}
