export type Panel = {
  device: HTMLElement
  canvas: HTMLCanvasElement
  present: () => void
  wake: () => void
  signal: AbortSignal
}

function moved(start: PointerEvent, event: PointerEvent) {
  return Math.hypot(event.clientX-start.clientX, event.clientY-start.clientY) >= 8
}

// Pushers wait for a confirmed tap. Draggable surfaces need the full path.
// Use capture on the physical control, including when a drag leaves the case.
export function contact(el: HTMLElement, signal: AbortSignal,
                        send: (phase: 'down'|'move'|'up'|'cancel', x:number, y:number) => void) {
  let pointer: number | undefined
  let touch: PointerEvent | undefined
  function sample(e: PointerEvent, phase: 'down'|'move'|'up') {
    const box = el.getBoundingClientRect()
    send(phase, (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height)
  }
  function cancel() {
    if (pointer === undefined) return
    const id = pointer
    pointer = undefined
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    if (!touch) send('cancel',0,0)
    touch = undefined
  }
  el.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button !== 0 || pointer !== undefined) return
    pointer = e.pointerId
    el.setPointerCapture(pointer)
    if (e.pointerType === 'touch' && !el.hasAttribute('data-drag')) touch = e
    else sample(e,'down')
  },{signal})
  el.addEventListener('pointermove',e=>{
    if (pointer !== e.pointerId) return
    if (!touch) sample(e,'move')
    else if (moved(touch,e)) cancel()
  },{signal})
  el.addEventListener('pointerup',e=>{
    if (pointer !== e.pointerId) return
    pointer = undefined
    if (touch) {
      const start = touch
      touch = undefined
      if (moved(start,e)) return
      sample(start,'down')
    }
    sample(e,'up')
  },{signal})
  for (const event of ['pointercancel','lostpointercapture'] as const) {
    el.addEventListener(event,e=>{ if (e.pointerId === pointer) cancel() },{signal})
  }
  window.addEventListener('blur',cancel,{signal})
  document.addEventListener('visibilitychange',cancel,{signal})
  signal.addEventListener('abort',cancel,{once:true})
}
