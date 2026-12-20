export type Panel = {
  device: HTMLElement
  canvas: HTMLCanvasElement
  present: () => void
  signal: AbortSignal
}

// Use capture on the physical control, including when a drag leaves the case.
export function contact(el: HTMLElement, signal: AbortSignal,
                        send: (phase: 'down'|'move'|'up'|'cancel', x:number, y:number) => void) {
  let pointer: number | undefined
  function sample(e: PointerEvent, phase: 'down'|'move'|'up') {
    const box = el.getBoundingClientRect()
    send(phase, (e.clientX-box.left)/box.width, (e.clientY-box.top)/box.height)
  }
  function cancel() {
    if (pointer === undefined) return
    const id = pointer
    pointer = undefined
    if (el.hasPointerCapture(id)) el.releasePointerCapture(id)
    send('cancel',0,0)
  }
  el.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button !== 0 || pointer !== undefined) return
    pointer = e.pointerId
    el.setPointerCapture(pointer)
    sample(e,'down')
  },{signal})
  el.addEventListener('pointermove',e=>{
    if (pointer === e.pointerId) sample(e,'move')
  },{signal})
  el.addEventListener('pointerup',e=>{
    if (pointer !== e.pointerId) return
    pointer = undefined
    sample(e,'up')
  },{signal})
  for (const event of ['pointercancel','lostpointercapture'] as const) {
    el.addEventListener(event,e=>{ if (e.pointerId === pointer) cancel() },{signal})
  }
  window.addEventListener('blur',cancel,{signal})
  document.addEventListener('visibilitychange',cancel,{signal})
  signal.addEventListener('abort',cancel,{once:true})
}
