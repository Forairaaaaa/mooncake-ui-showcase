import { gsap } from 'gsap'
import { panelMotion } from '../motion/panel'
import { reduced } from '../motion/preferences'
import type { Scene, Transition } from '../scenes'
import { Travel } from './travel'
import { gestures } from './gestures'
import { reading } from './reading'

interface ChapterControls {
  mount(scene: Scene, resume: boolean): () => void
  resetInput(): void
  transition(from: Scene, to: Scene, count: HTMLElement): Transition
}

type Phase = 'settled' | 'preview' | 'scrubbing' | 'held' | 'jumping'

export function chapters(main: HTMLElement, scenes: Scene[], controls: ChapterControls) {
  const pages = scenes.map(scene => scene.root)
  const count = document.querySelector<HTMLElement>('.count')!
  const number = count.querySelector('span')!
  const brand = document.querySelector<HTMLAnchorElement>('.brand')!
  const menu = document.querySelector('details')!
  const links = [...menu.querySelectorAll('a')]
  const titles = menu.querySelectorAll<HTMLElement>('.chapter-label span')
  const root = document.documentElement
  const fromURL = () => Math.max(0, pages.findIndex(p => '#' + p.id === location.hash))
  const valid = (i: number) => i >= 0 && i < pages.length
  const label = (i: number) => (i + 1) + '/' + pages.length
  const travel = new Travel(pages.length)
  const panels = scenes.map(panelMotion)
  const mounted = new Map<number, () => void>()
  let index = fromURL(), displayed = -1
  const readers = scenes.map(scene=>reading(scene,count))
  let turn: {from: number, to: number, progress: number, transition: Transition} | undefined
  let jump: gsap.core.Tween | undefined
  let touching = false, reducedDistance = 0, wheelTimer = 0

  // During a turn the brand always leads back to the cover.
  function setBrandLink(onCover: boolean) {
    brand.href = onCover ? brand.dataset.repository! : '#cover'
    brand.target = onCover ? '_blank' : '_self'
    brand.title = onCover ? 'Open the MooncakeUI repository in a new tab' : 'Back to cover'
  }

  // Keep the two visible chapter indicators in sync. Focus and history
  // still belong to the committed chapter until the animation completes.
  function showLabel(next: number) {
    if (displayed === next) return
    displayed = next
    count.toggleAttribute('data-footer',pages[next].hasAttribute('data-scroll-page'))
    const text = label(next)
    if (number.textContent !== text) number.textContent = text
    menu.style.setProperty('--paper', pages[next].style.getPropertyValue('--paper') || 'white')
    titles.forEach((title, i) => {
      title.classList.toggle('current', i === next)
      title.ariaHidden = String(i !== next)
      if (i === next) links[i].setAttribute('aria-current', 'page')
      else links[i].removeAttribute('aria-current')
    })
  }

  // Catch clicks just underneath each sheet, outside the inert subtree.
  // A live page gets the real pointer event first, including inside its LCD.
  function turnTarget(side: 'from' | 'to') {
    const target = document.createElement('div')
    target.className = 'turn-target'
    target.ariaHidden = 'true'
    // The moving circle can pass under a stationary pointer before mouseup.
    target.onpointerdown = e => {
      if (e.isPrimary && e.button === 0) target.setPointerCapture(e.pointerId)
    }
    target.onclick = () => { if (turn) go(turn[side]) }
    return target
  }
  const lower = turnTarget('from'), upper = turnTarget('to')

  const active = () => main.dataset.navigation !== 'settled'
  function phase(next: Phase) {
    if (main.dataset.navigation === next) return
    if (!active() && next !== 'settled') {
      menu.open = false
      setBrandLink(false)
    }
    const busy = next !== 'settled' && next !== 'preview'
    if (busy && !main.inert) controls.resetInput()
    main.dataset.navigation = next
    main.inert = busy
    root.toggleAttribute('data-busy', busy)
  }

  function mount(i: number) {
    if (!mounted.has(i)) mounted.set(i, controls.mount(scenes[i], i === index))
  }

  // A neighbouring turn keeps the shared scene intact. Only leaving the
  // visible pair can release a renderer, never a change of direction.
  function show(first: number, second?: number) {
    pages.forEach((page, i) => {
      const visible = i === first || i === second
      if (!visible) panels[i]?.reset()
      // Leave the current line in place throughout a reversible turn.
      // Only rewind when the old chapter actually drops out of view.
      if (!visible && !page.hidden) readers[i].reset()
      if (page.hidden === visible) page.hidden = !visible
      if (!visible && mounted.has(i)) {
        // Replay only the game when returning to the cover.
        page.removeAttribute('data-entry')
        mounted.get(i)!()
        mounted.delete(i)
      }
    })
  }

  function settle(next: number, mode: 'init'|'history'|'user' = 'user') {
    const changed = index !== next
    if (mode === 'user' && changed) {
      history.pushState(null, '', '#' + pages[next].id)
    } else if (mode !== 'user' && location.hash && '#' + pages[next].id !== location.hash) {
      history.replaceState(null, '', '#cover')
    }
    turn?.transition.reset()
    turn = undefined
    lower.remove()
    upper.remove()
    menu.open = false
    show(next)
    const panel = panels[next]
    if (panel && mode === 'user' && !reduced.matches && !document.hidden) {
      panel.land(() => {
        if (!turn && !pages[next].hidden) mount(next)
      })
    } else {
      panel?.reset()
      mount(next)
    }
    pages.forEach((page, i) => { page.inert = i !== next })
    if (mode === 'history' && changed) hit()
    showLabel(next)
    setBrandLink(next === 0)
    phase('settled')
    index = next
    if (mode !== 'init' && (changed || mode === 'history')) {
      const page = pages[index]
      page.focus({preventScroll:true})
      document.querySelector('#announcement')!.textContent = page.dataset.title + ', ' + label(index)
    }
  }

  function nearest() {
    return turn ? (turn.progress < .5 ? turn.from : turn.to) : index
  }

  function draw(from: number, to: number, progress: number) {
    if (!turn || turn.from !== from || turn.to !== to) {
      const returning = nearest() >= to
      if (!turn) {
        main.before(lower)
        main.after(upper)
      }
      turn?.transition.reset()
      // Prepare the frame before measuring the circle.
      panels[to]?.prepare(returning)
      show(from, to)
      panels[from]?.reveal(true)
      // The pair is in document order even when the turn starts on the later page.
      turn = {from, to, progress, transition: controls.transition(scenes[from], scenes[to], count)}
      hit()
    }
    // Only expose the case here. A slow drag must not spend the boot sequence.
    turn.progress = progress
    turn.transition.draw(progress)
    // Use the exact visible clip for hit testing, even after a resize or a reversal.
    upper.style.clipPath = pages[to].style.clipPath
    // The upper panel enters late on arrival, but a small reverse gesture
    // must keep the live device visible for as long as it can be operated.
    const keepLive = to === index && travel.previewing(index)
    panels[to]?.reveal(keepLive || progress >= (turn.transition.entry ?? 1))
    showLabel(progress < .5 ? from : to)
  }

  function frame(_time: number, delta: number) {
    travel.advance(Math.min(40, delta))
    const page = travel.position
    if (Number.isInteger(page) && !touching && page === travel.destination) {
      if (turn) draw(turn.from, turn.to, page === turn.from ? 0 : 1)
      // The circle can finish well before the independent panel animation.
      // Keep input with the turn until the visible device has landed.
      if (panels[page]?.approaching) return
      if (!travel.moving) gsap.ticker.remove(frame)
      if (active() || page !== index) settle(page)
      return
    }
    if (!travel.moving) gsap.ticker.remove(frame)
    if (!active()) return
    const from = turn && (page === turn.from || page === turn.to)
      ? turn.from : Math.min(Math.floor(page), pages.length - 2)
    draw(from, from + 1, page - from)
    if (!touching && travel.previewing(index)) phase('preview')
    else if (!touching && !travel.moving) phase('held')
  }

  function stop() {
    clearTimeout(wheelTimer)
    gsap.ticker.remove(frame)
    jump?.kill()
    jump = undefined
    touching = false
    input.consume()
  }

  function go(next: number, mode: 'init'|'history'|'user' = 'user') {
    if (!valid(next)) return
    stop()
    travel.seek(next)
    const inTurn = turn && (next === turn.from || next === turn.to)
    if (mode !== 'user' || reduced.matches || (!inTurn && next === index)) return settle(next, mode)
    // Keyboard and menu navigation finish the visible turn or go directly to
    // the chosen pair without starting intermediate devices.
    phase('jumping')
    if (!inTurn) {
      const start = nearest()
      draw(Math.min(start, next), Math.max(start, next), start < next ? 0 : 1)
    }
    const {from, to, progress, transition} = turn!
    const end = next === to ? 1 : 0
    if (end === progress) {
      gsap.ticker.add(frame)
      return
    }
    const state = {progress}
    jump = gsap.to(state, {
      // Only drive the paper. The panel has its own reversible clock.
      progress: end, duration: transition.duration * Math.abs(end - progress), ease: 'none',
      onUpdate: () => draw(from, to, state.progress),
      onComplete: () => {
        jump = undefined
        gsap.ticker.add(frame)
      },
    })
  }

  function release(action: 'pause' | 'dismiss' = 'pause') {
    clearTimeout(wheelTimer)
    if (!active()) return
    travel.release(action)
    if (travel.previewing(index)) phase('preview')
    gsap.ticker.add(frame)
  }

  // One accent per new circle, plus one for a fresh gesture past either end.
  // Only the digits move. The box still anchors the circle.
  function hit() {
    if (reduced.matches) return
    if (count.hasAttribute('data-hit')) {
      for (const animation of count.getAnimations({subtree:true})) animation.currentTime = 0
    }
    count.setAttribute('data-hit','')
  }
  for (const event of ['animationend','animationcancel']) {
    number.addEventListener(event,() => count.removeAttribute('data-hit'))
  }
  const input = gestures(main, {
    read(dy) {
      if (!readers[index].canRead(dy)) return false
      if (active()) release('dismiss')
      return true
    },
    dismiss() {
      if (main.dataset.navigation !== 'preview') return
      input.consume()
      release('dismiss')
    },
    move(dy, source, fresh) {
      if (jump) return
      if (fresh && !active() && !valid(index + Math.sign(dy))) hit()
      clearTimeout(wheelTimer)
      touching = source === 'touch'
      if (reduced.matches) {
        reducedDistance = (fresh ? 0 : reducedDistance) + dy
        if (!touching && Math.abs(reducedDistance) >= 75) go(index + Math.sign(reducedDistance))
        return
      }
      travel.input(dy, innerHeight, source, fresh)
      if (turn || travel.destination !== index) {
        phase(!touching && travel.previewing(index) ? 'preview' : 'scrubbing')
      }
      if (!touching && active()) wheelTimer = window.setTimeout(release, 140)
      gsap.ticker.add(frame)
    },
    release(cancel) {
      if (jump) return
      touching = false
      if (reduced.matches) {
        if (!cancel && Math.abs(reducedDistance) >= 75) go(index + Math.sign(reducedDistance))
        return
      }
      if (!cancel) return release()
      travel.cancel()
      gsap.ticker.add(frame)
    },
  })

  document.querySelectorAll<HTMLAnchorElement>('header a').forEach(link => {
    link.onclick = e => {
      if (!link.hash || e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return
      e.preventDefault()
      go(pages.findIndex(p => '#' + p.id === link.hash))
    }
  })
  document.addEventListener('pointerdown', e => {
    if (!menu.contains(e.target as Node)) menu.open = false
  })
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (menu.open) {
        menu.open = false
        menu.querySelector('summary')!.focus()
      } else if (turn) go(index)
    }
    const target = e.target as Element
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.defaultPrevented ||
        target.closest('input,select,textarea,[contenteditable],nav')) return
    const dir = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : 0
    if (!dir || document.querySelector('[data-moving]')) return
    if (!main.inert && readers[index].canRead(dir)) {
      if (pages[index].hasAttribute('data-scroll-page')) {
        // A direct hash visit may still have focus on the document.
        e.preventDefault()
        const page = pages[index]
        page.scrollBy(0, dir * page.clientHeight * .8)
        return
      }
      if (target.closest('article')) return
    }
    e.preventDefault()
    if (!e.repeat) {
      if (!turn && !valid(index + dir)) hit()
      go(turn ? (dir > 0 ? turn.to : turn.from) : index + dir)
    }
  })
  addEventListener('popstate', () => go(fromURL(), 'history'))
  addEventListener('hashchange', () => {
    if (fromURL() !== index || (location.hash && location.hash !== '#' + pages[index].id)) {
      go(fromURL(), 'history')
    }
  })
  addEventListener('resize', () => {
    turn?.transition.measure()
    if (turn) draw(turn.from, turn.to, turn.progress)
  })
  reduced.addEventListener('change', () => {
    if (reduced.matches) count.removeAttribute('data-hit')
    pages[index].removeAttribute('data-entry')
    if (turn) go(nearest())
    else if (reduced.matches) {
      panels[index]?.reset()
      mount(index)
    }
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (active() || travel.moving)) {
      stop()
      travel.seek(index)
      settle(index)
    }
  })
  root.classList.add('enhanced')
  // Enabling motion later must not start an entrance we skipped on load.
  if (reduced.matches) pages[index].removeAttribute('data-entry')
  go(index, 'init')
}
