import { gsap } from 'gsap'
import { reduced } from './preferences'

// Exact damped oscillator. The drag's last velocity carries through the release
// and the change of depth, including on high refresh rate displays.
class Axis {
  speed = 0
  constructor(public value: number) {}
  advance(target: number, dt: number) {
    const decay = 17, frequency = 17
    const x = this.value - target
    const v = (this.speed + decay * x) / frequency
    const envelope = Math.exp(-decay * dt)
    const c = Math.cos(frequency * dt), s = Math.sin(frequency * dt)
    const next = envelope * (x * c + v * s)
    this.speed = frequency * envelope * (v * c - x * s) - decay * next
    this.value = target + next
    return Math.abs(next) < .2 && Math.abs(this.speed) < 4
  }
}

function pose(el: HTMLElement) {
  const style = getComputedStyle(el)
  // Read the resolved slot, including percentage calculations and subpixels.
  const x = new Axis(new DOMMatrixReadOnly(style.transform).m41)
  const y = new Axis(0)
  const roll = new Axis(parseFloat(style.getPropertyValue('--roll')))
  function paint() {
    el.style.transform = `translate(${x.value}px,${y.value}px) rotate(${roll.value}deg)`
  }
  return {x,y,roll,home:x.value,angle:roll.value,paint,clear: () => { el.style.transform = '' }}
}

export function cardMotion(root: HTMLElement, cards: HTMLElement, swap: () => void,
                           tap: (x: number, y: number) => void,
                           holdSide: (x:number) => (() => void) | undefined) {
  const boards = [...cards.querySelectorAll<HTMLElement>('.board')]
  const front = () => Number(root.dataset.face)
  const clamp = (v: number, max: number) => Math.max(-max, Math.min(max, v))
  let drag: {
    id: number, x: number, y: number, time: number, vx: number, vy: number,
    width: number, card?: ReturnType<typeof pose>, angle: number,
    lift?: () => void,
  } | undefined
  let holdTimer = 0
  let settle: (() => void) | undefined
  let passing = false
  let pendingTap: [number,number] | undefined

  function release(commit: boolean, card: ReturnType<typeof pose>, width: number) {
    const index = front()
    const pile = [card]
    if (commit) {
      for (let i = 1; i < boards.length; i++) {
        pile.push(pose(boards[(index+i) % boards.length]))
      }
    }
    const last = pile[pile.length-1]
    const dir = Math.sign(card.x.value) || -1
    passing = commit
    root.dataset.moving = commit ? 'switch' : 'return'
    function flip() {
      passing = false
      swap()
      // A tap during the crossing belongs to the incoming game.
      if (pendingTap) {
        tap(...pendingTap)
        pendingTap = undefined
      }
    }
    function finish() {
      gsap.ticker.remove(tick)
      if (passing) flip()
      for (const board of pile) board.clear()
      delete root.dataset.moving
      settle = undefined
    }
    // Each card advances to the preceding slot. The front goes to the back.
    // Retarget the same spring as soon as the cards can pass one another.
    function tick(_time: number, delta: number) {
      if (passing && dir * card.x.value >= width * 1.02) flip()
      const dt = Math.min(.05, delta / 1000)
      const doneX = card.x.advance(passing ? dir * width * 1.12 : last.home, dt)
      const doneY = card.y.advance(0, dt)
      const doneRoll = card.roll.advance(passing ? dir * 11 : last.angle, dt)
      card.paint()
      for (let i = 1; i < pile.length; i++) {
        pile[i].x.advance(pile[i-1].home, dt)
        pile[i].roll.advance(pile[i-1].angle, dt)
        pile[i].paint()
      }
      if (!passing && doneX && doneY && doneRoll) finish()
    }
    settle = finish
    if (reduced.matches) finish()
    else gsap.ticker.add(tick)
  }

  function cancel() {
    clearTimeout(holdTimer)
    pendingTap = undefined
    settle?.()
    if (!drag) return
    const {id,card,lift} = drag
    drag = undefined
    lift?.()
    if (cards.hasPointerCapture(id)) cards.releasePointerCapture(id)
    card?.clear()
    delete root.dataset.moving
  }
  reduced.addEventListener('change',cancel)

  cards.onpointerdown = e => {
    if (drag || !e.isPrimary || e.button !== 0 || root.closest('[inert]') ||
        (e.target as Element).closest('button')) return
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,time:e.timeStamp,
      vx:0,vy:0,width:cards.offsetWidth,angle:0}
    cards.setPointerCapture(e.pointerId)
    // Give a swipe or card throw first refusal before a stationary hold.
    if (!settle) holdTimer = window.setTimeout(()=>{
      if (!drag || drag.card) return
      const box = cards.getBoundingClientRect()
      drag.lift = holdSide((drag.x - box.left) / box.width - .5)
    },120)
  }
  cards.onpointermove = e => {
    if (drag?.id !== e.pointerId || drag.lift) return
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y
    if (!drag.card) {
      if (Math.hypot(dx,dy) < 5) return
      clearTimeout(holdTimer)
      if (e.pointerType === 'touch' || settle) {
        drag = undefined
        cards.releasePointerCapture(e.pointerId)
        return
      }
      drag.card = pose(boards[front()])
      drag.angle = drag.card.roll.value
      root.dataset.moving = 'drag'
    }
    const {card,width} = drag
    const dt = Math.max(8, e.timeStamp - drag.time)
    const weight = 1 - Math.exp(-dt / 30)
    drag.vx += weight * ((dx - card.x.value) * 1000 / dt - drag.vx)
    drag.vy += weight * ((dy - card.y.value) * 1000 / dt - drag.vy)
    drag.time = e.timeStamp
    card.x.value = dx
    card.y.value = dy
    if (!reduced.matches) card.roll.value = drag.angle + clamp(dx / width * 18, 12)
    card.paint()
  }
  function finish(e: PointerEvent) {
    if (drag?.id !== e.pointerId) return
    clearTimeout(holdTimer)
    const {card,time,width,vx,vy,lift} = drag
    drag = undefined
    if (lift) return lift()
    if (!card) {
      if (e.type === 'pointerup') {
        const r = cards.getBoundingClientRect()
        const x = (e.clientX - r.left) / r.width - .5
        const y = (e.clientY - r.top) / r.height - .5
        if (passing) pendingTap = [x,y]
        else tap(x,y)
      }
      return
    }
    const fresh = e.type === 'pointerup' && e.timeStamp - time < 90
    card.x.speed = fresh ? clamp(vx, width * 4) : 0
    card.y.speed = fresh ? clamp(vy, width * 4) : 0
    card.roll.speed = reduced.matches ? 0 : card.x.speed / width * 18
    const distance = Math.abs(card.x.value)
    const throwCard = distance >= .12 * width && Math.sign(card.x.value) * card.x.speed > 550
    const sideways = distance > Math.abs(card.y.value) * .8
    release(e.type === 'pointerup' && sideways && (distance >= .28 * width || throwCard),card,width)
  }
  cards.onpointerup = cards.onpointercancel = cards.onlostpointercapture = finish
  return {
    cancel,
    canPlay: () => !passing && !drag?.card,
    switchGame() {
      if (settle || drag) return
      const width = cards.offsetWidth
      release(true,pose(boards[front()]),width)
    },
  }
}
