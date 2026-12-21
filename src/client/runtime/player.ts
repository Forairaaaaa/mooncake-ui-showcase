import { contact, type Panel } from './panel'
import { demo } from './demo'

type CoverFlow = {
  _player_init(): number
  _player_input(kind:number,x:number,y:number): void
  _player_frame(dt:number): number
}

// Virtual coordinates of the input ring in the web port. Its visuals live in the case.
const ring = {x:320,y:800,r:200}
const keys: Record<string,number> = {
  ArrowUp:3, ArrowLeft:3, ArrowDown:4, ArrowRight:4, Enter:5, Escape:6, Backspace:6,
}

export function bindPlayer({device,canvas,present,signal,wake}:Panel, api:CoverFlow) {
  if (!api._player_init()) throw Error('Invalid Cover Flow display')
  const wheel = device.querySelector<HTMLElement>('.wheel')!
  wheel.inert = false
  signal.addEventListener('abort', () => { wheel.inert = true }, {once:true})
  const buttons = Array.from(wheel.querySelectorAll('button'))
  function point(phase:number,x:number,y:number) {
    api._player_input(phase, Math.round(x), Math.round(y))
    wake()
  }
  const key = (code:number) => point(3,code,0)
  const zones = [[0,-.83],[-.78,0],[.78,0],[0,.83],[0,0]]
  function tap(index:number) {
    const [x,y] = zones[index]
    for (const phase of [0,2]) point(phase,ring.x+x*ring.r,ring.y+y*ring.r)
  }
  buttons.forEach((button,index)=>{
    button.addEventListener('click',e=>{
      if (e.detail === 0) tap(index)
    },{signal})
  })
  function cancel() {
    point(0,-1,-1)
    point(2,-1,-1)
  }
  contact(canvas,signal,(phase,x,y)=>{
    if (phase==='cancel') return cancel()
    point(phase==='down'?0:phase==='move'?1:2,x*canvas.width,y*canvas.height)
  })
  let origin = [0,0]
  contact(wheel,signal,(phase,x,y)=>{
    if (phase==='down') origin = [x,y]
    if (phase==='down' && Math.hypot(x-.5,y-.5) <= .1835) wheel.dataset.center = ''
    if (phase!=='down' && (phase!=='move' || Math.hypot(x-origin[0],y-origin[1])>.03)) {
      delete wheel.dataset.center
    }
    if (phase==='cancel') return cancel()
    point(phase==='down'?0:phase==='move'?1:2,ring.x+(2*x-1)*ring.r,ring.y+(2*y-1)*ring.r)
  })
  device.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return
    if (e.target instanceof HTMLButtonElement && ['Enter',' '].includes(e.key)) return
    if (e.key===' ') {
      e.preventDefault()
      if (!e.repeat) tap(3)
    } else if (keys[e.key]) {
      e.preventDefault()
      if (!e.repeat || keys[e.key] <= 4) key(keys[e.key])
    }
  },{signal})
  key(keys.Escape)
  // Both the shelf and the track list take their steps from the wheel detents.
  function spin(after:number, duration:number, radians:number) {
    function turn(phase:number, angle:number) {
      point(phase,ring.x + 154*Math.sin(angle),ring.y - 154*Math.cos(angle))
    }
    return {
      after, duration,
      move:(p:number) => turn(p === 0 ? 0 : 1,p*radians),
      release:(interrupted:boolean) => interrupted ? cancel() : turn(2,radians),
    }
  }
  demo(device,signal,[
    { after:1900, tap:() => tap(2) },
    spin(1150,1100,2*Math.PI),
    {
      after:1500, duration:135,
      move:p => {
        if (p > 0) return
        wheel.dataset.center = ''
        point(0,ring.x,ring.y)
      },
      release:interrupted => {
        delete wheel.dataset.center
        if (interrupted) cancel()
        else point(2,ring.x,ring.y)
      },
    },
    spin(1250,490,Math.PI/2),
    { after:560, tap:() => tap(1) },
    { after:1850, tap:() => tap(0) },
  ])
  let last = 0
  return (now:number) => {
    const dt = last ? Math.max(1,Math.min(40,Math.round(now-last))) : 16
    last = now
    if (!api._player_frame(dt)) return Infinity
    present()
    return 0
  }
}
