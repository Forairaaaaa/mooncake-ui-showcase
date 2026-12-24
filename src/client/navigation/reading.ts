import type { Scene } from '../scenes'
import { articleCopy } from '../article-copy'

const hover = matchMedia('(hover:hover)')

export function reading({root, body, title, panel}: Scene, count: HTMLElement) {
  // On the closing page the portrait, title and projects scroll together.
  const page = root.querySelector<HTMLElement>(':scope[data-scroll-page] > .spread')
  const scrollbar = body && readingBar(root, body)
  const resetCopy = body && articleCopy(root, body)
  const fade = body && titleFade(root, title, body, panel)
  if (page) {
    // The page number follows the end of the sheet, including after reflow.
    const position = () => {
      if (root.hidden) return
      const remaining = root.scrollHeight - root.clientHeight - root.scrollTop
      count.style.setProperty('--remaining', Math.max(0, remaining) + 'px')
    }
    const resize = new ResizeObserver(position)
    resize.observe(root)
    resize.observe(page)
    root.addEventListener('scroll', position)
  } else if (body) {
    root.addEventListener('scroll', () => {
      if (root.hidden) return
      scrollbar?.scroll()
      fade?.(root.scrollTop)
    })
  }

  function reset() {
    root.scrollTop = 0
    fade?.(0)
    scrollbar?.hide()
    resetCopy?.()
  }

  // Read live bounds on the first delta. Fonts, zoom and expanded figures
  // can change the range without a window resize.
  function canRead(dy: number) {
    if (!body && !page) return false
    const limit = root.scrollHeight - root.clientHeight
    if (limit <= 1) return false
    return dy < 0 ? root.scrollTop > 1 : root.scrollTop < limit - 1
  }

  return {reset, canRead}
}

// The article starts just inside the title line on desktop, but below the
// device on narrow screens. Measure both layouts without reading boxes on scroll.
function titleFade(root: HTMLElement, title: HTMLElement, body: HTMLElement, panel: HTMLElement) {
  let end = 0, distance = 0, previous = 1
  function paint(offset: number) {
    const opacity = distance ? Math.max(0, Math.min(1, (end - offset) / distance)) : 1
    if (opacity === previous) return
    previous = opacity
    title.style.opacity = opacity === 1 ? '' : String(opacity)
    title.toggleAttribute('data-covered', opacity === 0)
  }
  const resize = new ResizeObserver(() => {
    if (root.hidden) return
    const box = title.getBoundingClientRect()
    end = body.getBoundingClientRect().top + root.scrollTop - box.top
    distance = Math.min(end, box.height)
    paint(root.scrollTop)
  })
  for (const element of [root, title, panel, body]) resize.observe(element)
  return paint
}

// Mirror the native scroll position without reserving a gutter in the note.
function readingBar(root: HTMLElement, body: HTMLElement) {
  const rail = document.createElement('div')
  const thumb = document.createElement('div')
  rail.className = 'reading-bar'
  rail.ariaHidden = 'true'
  thumb.className = 'reading-thumb'
  rail.append(thumb)
  root.append(rail)

  let limit = 0, travel = 0, timer = 0
  let drag: {y: number, top: number} | undefined
  function position() {
    const progress = Math.min(1, Math.max(0, root.scrollTop / limit))
    thumb.style.transform = `translateY(${travel * progress}px)`
  }
  function scroll() {
    if (!travel) return
    position()
    // CSS keeps the grip visible for the whole hover. Briefly show it for
    // keyboard and touch readers too, even without a pointer over the note.
    if (hover.matches && !drag && !body.matches(':focus-visible, :has(:focus-visible)')) return
    thumb.toggleAttribute('data-visible', true)
    clearTimeout(timer)
    if (!drag) timer = window.setTimeout(() => thumb.removeAttribute('data-visible'), 850)
  }

  const resize = new ResizeObserver(() => {
    const height = rail.clientHeight
    limit = root.scrollHeight - root.clientHeight
    if (height <= 28 || limit <= 1) {
      travel = 0
      thumb.hidden = true
      thumb.removeAttribute('data-visible')
      return
    }
    // The rail only spans the reading band, below the display title.
    const length = Math.min(128, Math.max(28, height * .4 * root.clientHeight / root.scrollHeight))
    travel = height - length
    thumb.style.height = length + 'px'
    thumb.hidden = false
    position()
  })
  resize.observe(rail)
  resize.observe(body.parentElement!)

  thumb.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !e.isPrimary || !travel) return
    e.preventDefault()
    thumb.setPointerCapture(e.pointerId)
    drag = {y:e.clientY, top:root.scrollTop}
    scroll()
  })
  thumb.addEventListener('pointermove', e => {
    if (drag && travel && thumb.hasPointerCapture(e.pointerId)) {
      root.scrollTop = drag.top + (e.clientY - drag.y) * limit / travel
    }
  })
  thumb.addEventListener('lostpointercapture', () => {
    drag = undefined
    if (hover.matches) hide()
    else scroll()
  })
  function hide() {
    clearTimeout(timer)
    thumb.removeAttribute('data-visible')
  }
  return {scroll, hide}
}
