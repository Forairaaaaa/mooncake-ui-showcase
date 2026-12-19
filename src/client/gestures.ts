import { WheelBurst, type Input } from './travel'

export function gestures(current: () => HTMLElement, move: (dy: number, source: Input) => void,
                         release: (flick: boolean, cancel: boolean) => void) {
  function canRead(dy: number) {
    const el = current()
    return dy < 0 ? el.scrollTop > 1 : el.scrollHeight - el.clientHeight - el.scrollTop > 1
  }

  const wheel = new WheelBurst()
  const excluded = 'nav,.device,.directions,input,textarea,select,[contenteditable]'
  let touch: 'pending' | 'chapter' | undefined
  addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)
        || touch || (e.target as Element).closest(excluded) || document.querySelector('[data-moving]')) return
    const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1)
    const owner = wheel.begin(e.timeStamp, () => canRead(dy))
    if (owner === 'article') return
    e.preventDefault()
    if (owner === 'chapter') move(dy, 'wheel')
  }, {passive:false})

  let startX = 0, startY = 0, startTime = 0, last = 0, direction = 0
  function finishTouch(cancel: boolean) {
    if (touch === 'chapter') {
      const distance = (startY - last) * direction
      const velocity = distance / Math.max(1, performance.now() - startTime)
      release(velocity > .45 && distance > 36, cancel)
    }
    touch = undefined
  }
  addEventListener('touchstart', e => {
    if (touch) finishTouch(true)
    if (e.touches.length !== 1 || (e.target as Element).closest('button,a,summary,' + excluded)) return
    touch = 'pending'
    last = startY = e.touches[0].clientY
    startX = e.touches[0].clientX
    startTime = performance.now()
  }, {passive:true})
  addEventListener('touchmove', e => {
    if (!touch || e.touches.length !== 1 || !e.cancelable) return
    const {clientX, clientY} = e.touches[0]
    if (touch === 'pending') {
      if (Math.abs(clientY-startY) < Math.abs(clientX-startX) || canRead(startY-clientY)) {
        touch = undefined
        return
      }
      direction = Math.sign(startY-clientY)
      touch = 'chapter'
    }
    e.preventDefault()
    move(last - clientY,'touch')
    last = clientY
  }, {passive:false})
  addEventListener('touchend', () => finishTouch(false))
  addEventListener('touchcancel', () => finishTouch(true))
  return {
    canRead,
    consume() {
      wheel.consume()
      touch = undefined
    },
  }
}
