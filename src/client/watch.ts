import { contact, type Panel } from './panel'

type StopWatch = {
  _watch_frame(now:number,x:number,y:number,down:number,keys:number): number
}

export function bindWatch({device,canvas,present,signal}:Panel, api:StopWatch) {
  const power = device.querySelector<HTMLButtonElement>('.power')!
  const buttons = [...device.querySelectorAll<HTMLButtonElement>('[data-key]')]
  let x = 0, y = 0, down = false, keys = 0
  function draw(reset = false) {
    if (signal.aborted || device.hasAttribute('data-off')) return
    if (api._watch_frame(performance.now(),x,y,Number(down),reset ? 4 : keys)) present()
  }
  function press(button:HTMLButtonElement, held:boolean) {
    const mask = Number(button.dataset.key)
    keys = held ? keys|mask : keys&~mask
    button.toggleAttribute('data-down',held)
    draw()
  }
  function clear() {
    for (const button of buttons) press(button,false)
  }
  // Sample both edges even for a click shorter than one animation frame.
  for (const button of buttons) {
    contact(button,signal,phase=>{
      if (phase !== 'move') press(button,phase==='down')
    })
    button.addEventListener('click',e=>{
      if (e.detail === 0) { press(button,true); press(button,false) }
    },{signal})
  }
  for (const event of ['keydown','keyup'] as const) {
    device.addEventListener(event,e=>{
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing || e.repeat) return
      const button = e.code==='KeyA' ? buttons[0] : e.code==='KeyB' ? buttons[1] : null
      if (!button || button.disabled) return
      e.preventDefault()
      press(button,event==='keydown')
    },{signal})
  }
  device.addEventListener('focusout',clear,{signal})
  window.addEventListener('blur',clear,{signal})
  contact(canvas,signal,(phase,u,v)=>{
    x=Math.round(u*466)
    y=Math.round(v*466)
    if (phase==='cancel' || phase==='up') {
      if (phase==='cancel') x=y=-1
      if (down) draw()
      down=false
    } else down=true
    draw()
  })
  function setPower(on:boolean) {
    clear()
    device.toggleAttribute('data-off',!on)
    power.setAttribute('aria-pressed',String(on))
    for (const button of buttons) button.disabled=!on
    canvas.inert=!on
    draw()
  }
  // C152 power key: one press resets / boots, a second quick press switches it off.
  let lastPress = -Infinity
  power.addEventListener('click',e=>{
    const off = device.hasAttribute('data-off')
    const double = !off && e.timeStamp-lastPress < 350
    lastPress = double || off ? -Infinity : e.timeStamp
    setPower(!double)
    if (!double) draw(true)
  },{signal})
  signal.addEventListener('abort',()=>setPower(true),{once:true})
  return () => draw()
}
