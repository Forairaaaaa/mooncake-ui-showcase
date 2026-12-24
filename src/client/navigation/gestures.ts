import type { Input } from './travel'

interface Handlers {
  dismiss(): void
  read(dy: number): boolean
  move(dy: number, source: Input, fresh: boolean): void
  release(cancel: boolean): void
}

function startsInNote(target: Element) {
  if (target.closest('article,.display,.reading-thumb,[data-scroll-page]')) return true
  if (target.closest('.device,.cards')) return false
  // On short stacked screens the device can push the first paragraph below
  // the fold. Let a drag on the lead-in bring it into view.
  const note = target.closest('.spread')?.querySelector('article')
  return !!note && note.getBoundingClientRect().top > innerHeight * .75
}

export function gestures(main: HTMLElement, handlers: Handlers) {
  const excluded = 'nav,input,textarea,select,[contenteditable]'
  let owner: 'reading' | 'chapter' | 'spent' | undefined
  let lastWheel = -Infinity
  let touch: 'pending' | 'note' | 'chapter' | undefined

  function wheel(e: WheelEvent, target: Element) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !e.deltaY ||
        Math.abs(e.deltaX) > Math.abs(e.deltaY) || touch || document.querySelector('[data-moving]')) return
    if (target.closest(excluded)) return
    // The embedded window has a different time origin.
    const now = performance.now()
    const fresh = now - lastWheel >= 160
    lastWheel = now
    // Resolve direction once. The tail of a gesture that reached the last
    // line still belongs to the note. A new outward gesture can turn the page.
    if (fresh) {
      owner = !main.inert && startsInNote(target) && handlers.read(e.deltaY) ? 'reading' : 'chapter'
    }
    if (owner === 'reading' && !main.inert && (fresh || startsInNote(target))) return
    e.preventDefault()
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
    if (owner === 'chapter') handlers.move(e.deltaY * unit, 'wheel', fresh)
  }

  let startX = 0, lastY = 0
  function finishTouch(cancel: boolean) {
    if (touch === 'chapter') handlers.release(cancel)
    touch = undefined
  }
  function start(e: TouchEvent, target: Element) {
    if (touch) finishTouch(true)
    if (e.touches.length !== 1 || target.closest('summary,.reading-thumb,[data-drag],' + excluded) ||
        document.querySelector('[data-moving]')) return
    const note = !main.inert && startsInNote(target)
    if (!note && !target.closest('.device') && target.closest('button:not(.empty-frame),a')) return
    touch = note ? 'note' : 'pending'
    lastY = e.touches[0].clientY
    startX = e.touches[0].clientX
  }
  function move(e: TouchEvent) {
    if (!touch || e.touches.length !== 1 || !e.cancelable) return
    const {clientX, clientY} = e.touches[0]
    const dy = lastY - clientY
    const fresh = touch !== 'chapter'
    if ((fresh && Math.abs(dy) < Math.abs(clientX-startX)) ||
        (touch === 'note' && dy && !main.inert && handlers.read(dy))) {
      touch = undefined
      return
    }
    if (!dy) return
    touch = 'chapter'
    e.preventDefault()
    handlers.move(dy, 'touch', fresh)
    lastY = clientY
  }

  // A same-origin LCD is its own event tree. Route its native events to
  // the same gesture owner, including momentum and cancellation.
  function listen(view: Window, frame?: HTMLIFrameElement) {
    // Only interaction with the live content dismisses a preview. The other
    // visible sheet can be clicked to open it or swiped to keep turning.
    const content = frame ? view.document.documentElement : main
    content.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'touch') handlers.dismiss()
    }, true)
    view.addEventListener('keydown', handlers.dismiss, true)
    content.addEventListener('click', handlers.dismiss, true)
    view.addEventListener('wheel', e => wheel(e, frame ?? e.target as Element), {passive:false})
    view.addEventListener('touchstart', e => start(e, frame ?? e.target as Element), {passive:true})
    view.addEventListener('touchmove', move, {passive:false})
    view.addEventListener('touchend', () => finishTouch(false))
    view.addEventListener('touchcancel', () => finishTouch(true))
  }
  listen(window)
  // Touch hit testing can snap a tap on a caption to the nearby link.
  // Check the actual contact point before the browser synthesizes a click.
  main.querySelector<HTMLElement>('.profile')?.addEventListener('touchend', event => {
    if (!event.cancelable || event.touches.length) return
    const {clientX,clientY} = event.changedTouches[0]
    if (!document.elementFromPoint(clientX,clientY)?.closest('a,button')) event.preventDefault()
  })
  main.addEventListener('load', e => {
    const frame = e.target
    if (frame instanceof HTMLIFrameElement && frame.closest('.lcd') && frame.contentDocument) {
      listen(frame.contentWindow!, frame)
    }
  }, true)
  return {
    consume() {
      if (owner) owner = 'spent'
      touch = undefined
    },
  }
}
