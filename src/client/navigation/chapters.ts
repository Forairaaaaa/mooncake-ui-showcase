import { gsap } from 'gsap'
import { reduced } from '../motion/preferences'
import type { Scene, Transition } from '../scenes'
import { Travel } from './travel'
import { gestures } from './gestures'
import { reading } from './reading'

interface ChapterControls {
  activate(scene: Scene, resume: boolean): void
  resetInput(): void
  transition(from: Scene, to: Scene, count: HTMLElement): Transition
}

type Phase = 'settled' | 'scrubbing' | 'held' | 'jumping'

export function chapters(main: HTMLElement, scenes: Scene[], controls: ChapterControls) {
  const pages = scenes.map(scene => scene.root)
  const count = document.querySelector<HTMLElement>('.count')!
  const menu = document.querySelector('details')!
  const links = [...menu.querySelectorAll('a')]
  const titles = menu.querySelectorAll<HTMLElement>('.chapter-label span')
  const root = document.documentElement
  const fromURL = () => Math.max(0, pages.findIndex(p => '#' + p.id === location.hash))
  const valid = (i: number) => i >= 0 && i < pages.length
  const label = (i: number) => (i + 1) + '/' + pages.length
  const travel = new Travel(pages.length)
  let index = fromURL(), mounted = -1, scrollTimer = 0
  const readers = scenes.map(scene => reading(scene, () => {
    if (scene.index !== index) return
    clearTimeout(scrollTimer)
    scrollTimer = window.setTimeout(save, 70)
  }))
  let turn: {from: number, to: number, progress: number, transition: Transition} | undefined
  let jump: gsap.core.Tween | undefined
  let touching = false, reducedDistance = 0
  history.scrollRestoration = 'manual'

  function save() {
    history.replaceState({offset: readers[index].offset}, '')
  }

  function setCount(i: number) {
    const text = label(i)
    if (count.textContent !== text) count.textContent = text
  }

  // A stopped ticker can still be halfway through the timeline. Keep both
  // scenes out of hit testing and focus until the entire turn has ended.
  function phase(next: Phase) {
    if (main.dataset.navigation === next) return
    if (!main.inert && next !== 'settled') {
      menu.open = false
      controls.resetInput()
    }
    main.dataset.navigation = next
    main.inert = next !== 'settled'
    root.toggleAttribute('data-busy', main.inert)
  }

  function mount(next: number) {
    if (mounted === next) return
    controls.activate(scenes[next], next === index && mounted !== -1)
    mounted = next
  }

  function settle(next: number, mode: 'init'|'history'|'user' = 'user') {
    clearTimeout(scrollTimer)
    const changed = index !== next
    if (mode === 'user' && changed) {
      save()
      history.pushState({offset: readers[next].offset}, '', '#' + pages[next].id)
    } else if (mode !== 'user' && location.hash && '#' + pages[next].id !== location.hash) {
      history.replaceState({offset: 0}, '', '#cover')
    }
    turn?.transition.reset()
    turn = undefined
    menu.open = false
    pages.forEach((page, i) => {
      page.inert = page.hidden = i !== next
      if (i === next) links[i].setAttribute('aria-current', 'page')
      else links[i].removeAttribute('aria-current')
    })
    menu.style.setProperty('--paper', pages[next].style.getPropertyValue('--paper') || 'white')
    titles.forEach((title, i) => {
      title.classList.toggle('current', i === next)
      title.ariaHidden = String(i !== next)
    })
    readers[next].restore(mode === 'user' ? undefined : history.state?.offset ?? 0)
    setCount(next)
    phase('settled')
    mount(next)
    index = next
    if (mode !== 'init' && (changed || mode === 'history')) {
      const page = pages[index]
      page.focus({preventScroll:true})
      document.querySelector('#announcement')!.textContent = page.dataset.title + ', ' + label(index)
    }
  }

  function draw(from: number, to: number, progress: number) {
    if (!turn || turn.from !== from || turn.to !== to) {
      turn?.transition.reset()
      pages.forEach((page, i) => {
        const visible = i === from || i === to
        const entering = visible && page.hidden
        page.hidden = !visible
        if (entering) readers[i].restore()
      })
      turn = {from, to, progress, transition: controls.transition(scenes[from], scenes[to], count)}
    }
    turn.progress = progress
    turn.transition.draw(progress)
    setCount(progress < .5 ? from : to)
  }

  function frame(_time: number, delta: number) {
    travel.advance(Math.min(40, delta))
    if (!travel.moving) gsap.ticker.remove(frame)
    const page = travel.position
    if (Number.isInteger(page) && !touching && page === travel.destination) {
      if (turn) turn.transition.draw(page === turn.from ? 0 : 1)
      if (main.inert || page !== index) settle(page)
      return
    }
    if (!main.inert) return
    const from = Math.min(Math.floor(page), pages.length - 2)
    draw(from, from + 1, page - from)
    if (!travel.moving && !touching) {
      phase('held')
      mount(Math.round(page))
    }
  }

  function stop() {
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
      const start = turn ? (turn.progress < .5 ? turn.from : turn.to) : index
      draw(Math.min(start, next), Math.max(start, next), start < next ? 0 : 1)
    }
    const {from, to, progress, transition} = turn!
    const end = next === to ? 1 : 0
    if (end === progress) return settle(next)
    const state = {progress}
    jump = gsap.to(state, {
      progress: end, duration: transition.duration * Math.abs(end - progress), ease: 'power1.out',
      onUpdate: () => draw(from, to, state.progress),
      onComplete: () => {
        jump = undefined
        settle(next)
      },
    })
  }

  const input = gestures(main, {
    canRead: dy => readers[index].canRead(dy),
    move(dy, source, fresh) {
      if (jump) return
      touching = source === 'touch'
      if (reduced.matches) {
        reducedDistance = (fresh ? 0 : reducedDistance) + dy
        if (!touching && Math.abs(reducedDistance) >= 75) go(index + Math.sign(reducedDistance))
        return
      }
      travel.input(dy, innerHeight, source, fresh)
      if (turn || travel.destination !== index) phase('scrubbing')
      gsap.ticker.add(frame)
    },
    release(cancel) {
      if (jump) return
      touching = false
      if (reduced.matches) {
        if (!cancel && Math.abs(reducedDistance) >= 75) go(index + Math.sign(reducedDistance))
        return
      }
      if (cancel) travel.cancel()
      gsap.ticker.add(frame)
    },
  })

  document.querySelectorAll<HTMLAnchorElement>('header a').forEach(link => {
    link.onclick = e => {
      if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return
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
    if (!main.inert && target.closest('article') && readers[index].canRead(dir)) return
    e.preventDefault()
    if (!e.repeat) go(turn && !jump ? (dir > 0 ? turn.to : turn.from) : index + dir)
  })
  addEventListener('popstate', () => go(fromURL(), 'history'))
  addEventListener('hashchange', () => {
    if (fromURL() !== index || (location.hash && location.hash !== '#' + pages[index].id)) {
      go(fromURL(), 'history')
    }
  })
  addEventListener('resize', () => {
    readers.forEach(reader => reader.resize())
    turn?.transition.measure()
  })
  reduced.addEventListener('change', () => {
    if (turn) go(turn.progress < .5 ? turn.from : turn.to)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && (main.inert || travel.moving)) {
      stop()
      travel.seek(index)
      settle(index)
    }
  })
  root.classList.add('enhanced')
  go(index, 'init')
}
