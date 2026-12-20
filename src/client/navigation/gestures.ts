import type { Input } from './travel'

interface Handlers {
  canRead(dy: number): boolean
  move(dy: number, source: Input, fresh: boolean): void
  release(cancel: boolean): void
}

function startsInNote(target: Element) {
  if (target.closest('article')) return true
  // On short stacked screens the device can push the first paragraph below
  // the fold. Let a drag on the lead-in bring it into view.
  const note = target.closest('.spread')?.querySelector('article')
  return !!note && note.getBoundingClientRect().top > innerHeight * .75
}

export function gestures(main: HTMLElement, handlers: Handlers) {
  const excluded = 'nav,.device,input,textarea,select,[contenteditable]'
  let owner: 'reading' | 'chapter' | 'spent' | undefined
  let lastWheel = -Infinity
  let touch: 'pending' | 'note' | 'chapter' | undefined

  addEventListener('wheel', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) || touch || document.querySelector('[data-moving]')) return
    const target = e.target as Element
    if (target.closest(excluded)) return
    const fresh = e.timeStamp - lastWheel >= 160
    lastWheel = e.timeStamp
    // Resolve direction once. The tail of a gesture that reached the last
    // line still belongs to the note. A new outward gesture can turn the page.
    if (fresh) {
      owner = !main.inert && startsInNote(target) && handlers.canRead(e.deltaY) ? 'reading' : 'chapter'
    }
    if (owner === 'reading' && !main.inert && (fresh || startsInNote(target))) return
    e.preventDefault()
    if (owner !== 'chapter') return
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
    handlers.move(e.deltaY * unit, 'wheel', fresh)
  }, {passive:false})

  let startX = 0, lastY = 0
  function finishTouch(cancel: boolean) {
    if (touch === 'chapter') handlers.release(cancel)
    touch = undefined
  }
  addEventListener('touchstart', e => {
    if (touch) finishTouch(true)
    const target = e.target as Element
    if (e.touches.length !== 1 || target.closest('summary,.cards,' + excluded) ||
        document.querySelector('[data-moving]')) return
    const note = !main.inert && startsInNote(target)
    if (!note && target.closest('button,a')) return
    touch = note ? 'note' : 'pending'
    lastY = e.touches[0].clientY
    startX = e.touches[0].clientX
  }, {passive:true})
  addEventListener('touchmove', e => {
    if (!touch || e.touches.length !== 1 || !e.cancelable) return
    const {clientX, clientY} = e.touches[0]
    const dy = lastY - clientY
    const fresh = touch !== 'chapter'
    if ((fresh && Math.abs(dy) < Math.abs(clientX-startX)) ||
        (touch === 'note' && dy && !main.inert && handlers.canRead(dy))) {
      touch = undefined
      return
    }
    if (!dy) return
    touch = 'chapter'
    e.preventDefault()
    handlers.move(dy, 'touch', fresh)
    lastY = clientY
  }, {passive:false})
  addEventListener('touchend', () => finishTouch(false))
  addEventListener('touchcancel', () => finishTouch(true))
  return {
    consume() {
      if (owner) owner = 'spent'
      touch = undefined
    },
  }
}
