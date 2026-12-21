import { reduced } from '../motion/preferences'
import type { Panel } from './panel'

type Monica = {
  _monica_frame(frame:number,minute:number,month:number,day:number,weekday:number): void
}

const last = 60
const weekdays = ['Sun', 'Mon', 'Tues', 'Wed', 'Thur', 'Fri', 'Sat']
const two = (n: number) => String(n).padStart(2, '0')

export function bindMonica({device,present,wake,signal}:Panel, api:Monica) {
  const button = device.querySelector<HTMLButtonElement>('.wreath')!
  const description = device.querySelector<HTMLElement>('.sr')!
  let start = reduced.matches ? -Infinity : undefined
  let frame = -1, minute = -1

  // Bloom once on wake. A deliberate tap can replay even under reduced motion.
  function restart() {
    if (document.hidden) return
    start = reduced.matches ? -Infinity : undefined
    wake()
  }
  button.disabled = false
  signal.addEventListener('abort',()=>{ button.disabled = true },{once:true})
  button.addEventListener('click',()=>{
    if (frame < last || document.hidden) return
    start = undefined
    wake()
  },{signal})
  document.addEventListener('visibilitychange',restart,{signal})
  reduced.addEventListener('change',restart,{signal})

  return function draw(now:number) {
    const date = new Date()
    const current = Math.floor(date.getTime()/60000)
    start ??= now
    const next = Math.max(0,Math.min(last,Math.round((now-start)*last/1000)))
    if (frame !== next || minute !== current) {
      const h = date.getHours(), m = date.getMinutes(), month = date.getMonth()+1
      const day = date.getDate(), weekday = date.getDay()
      api._monica_frame(next,h*60+m,month,day,weekday)
      present()
      if (minute !== current) {
        description.ariaLabel = two(h)+':'+two(m)+', '+month+'/'+day+' '+weekdays[weekday]+'. 2,333 sample steps.'
      }
      frame = next
      minute = current
    }
    return frame < last ? 0 : 60000 - date.getTime()%60000
  }
}
