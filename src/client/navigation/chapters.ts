import { gsap } from 'gsap'
import { reduced } from '../motion/preferences'
import type { Scene, Transition } from '../scenes'
import { Travel } from './travel'
import { gestures } from './gestures'

interface ChapterControls {
  activate(scene: Scene): void
  resetInput(): void
  transition(from: Scene, to: Scene, count: HTMLElement): Transition
}

export function chapters(scenes: Scene[], controls: ChapterControls) {
  const pages = scenes.map(scene => scene.root)
  const count = document.querySelector<HTMLElement>('.count')!
  const menu = document.querySelector('details')!
  const links = [...menu.querySelectorAll('a')]
  const titles = menu.querySelectorAll<HTMLElement>('.chapter-label span')
  const root = document.documentElement
  const fromURL = () => Math.max(0, pages.findIndex(p => '#' + p.id === location.hash))
  let index = fromURL(), target = index, scrollTimer = 0
  let turn: Travel | undefined
  let transition: Transition | undefined
  let restored = false
  const active = () => pages[index]
  const valid = (i: number) => i >= 0 && i < pages.length
  const label = (i: number) => (i + 1) + '/' + pages.length
  history.scrollRestoration = 'manual'

  function save() {
    history.replaceState({offset: active().scrollTop}, '')
  }

  function settle(next: number, mode: 'init'|'history'|'user' = 'user') {
    clearTimeout(scrollTimer)
    gsap.ticker.remove(frame)
    if (turn) input.consume()
    turn = undefined
    const changed = index !== next
    if (mode === 'user' && changed) {
      save()
      history.pushState({offset: 0}, '', '#' + pages[next].id)
    } else if (mode !== 'user' && location.hash && '#' + pages[next].id !== location.hash) {
      history.replaceState({offset: 0}, '', '#cover')
    }
    transition?.reset()
    transition = undefined
    delete root.dataset.busy
    menu.open = false
    target = index = next
    pages.forEach((page, i) => {
      page.inert = page.hidden = i !== index
      if (i === index) links[i].setAttribute('aria-current', 'page')
      else links[i].removeAttribute('aria-current')
    })
    const page = active()
    menu.style.setProperty('--paper', page.style.getPropertyValue('--paper') || 'white')
    titles.forEach((title, i) => {
      title.classList.toggle('current', i === index)
      title.ariaHidden = String(i !== index)
    })
    setCount(index)
    if (changed || mode !== 'user') {
      page.scrollTop = history.state?.offset ?? 0
      if (mode !== 'init') {
        page.focus({preventScroll:true})
        document.querySelector('#announcement')!.textContent = page.dataset.title + ', ' + label(index)
      }
      controls.activate(scenes[index])
    }
    restored = true
  }
  pages.forEach(page => page.addEventListener('scroll', () => {
    if (page !== active() || turn || !restored) return
    clearTimeout(scrollTimer)
    scrollTimer = window.setTimeout(save, 70)
  }))

  function setCount(i: number) {
    const text = label(i)
    if (count.textContent !== text) count.textContent = text
  }

  function draw(position: number) {
    transition?.draw(position)
    setCount(position < .5 ? index : target)
  }

  function frame(_time: number, delta: number) {
    if (!turn) return
    const end = turn.advance(Math.min(40,delta))
    if (end !== undefined) {
      settle(end ? target : index)
    } else if (transition) draw(turn.position)
  }

  function start(next: number) {
    if (!valid(next) || next === index) return
    if (turn) settle(index)
    clearTimeout(scrollTimer)
    menu.open = false
    controls.resetInput()
    target = next
    turn = new Travel()
    if (!reduced.matches) {
      root.dataset.busy = ''
      pages[target].hidden = false
      pages[target].scrollTop = 0
      transition = controls.transition(scenes[index], scenes[target], count)
      draw(0)
    }
    gsap.ticker.add(frame)
    return turn
  }

  function go(i: number) {
    if (!valid(i)) return
    if (reduced.matches) return settle(i)
    if (turn && (i === index || i === target)) {
      turn.finish(i === target ? 1 : 0)
    } else if (i !== index) start(i)?.finish(1,570)
    else menu.open = false
  }

  const input = gestures(active, (dy,source) => {
    const travel = turn ?? start(index + Math.sign(dy))
    if (!travel) return
    travel.input(Math.sign(target-index) * dy, innerHeight, source)
    if (reduced.matches && source === 'wheel' && travel.commits) settle(target)
  }, (flick,cancel) => {
    if (!turn) return
    if (reduced.matches) return settle(!cancel && (flick || turn.commits) ? target : index)
    turn.release(flick,cancel)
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
    if (e.key === 'Escape' && menu.open) {
      menu.open = false
      menu.querySelector('summary')!.focus()
    }
    if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.defaultPrevented ||
        (e.target as Element).closest('input,select,textarea,[contenteditable],nav')) return
    const dir = e.key === 'PageDown' ? 1 : e.key === 'PageUp' ? -1 : 0
    if (!dir || input.canRead(dir) || document.querySelector('[data-moving]')) return
    e.preventDefault()
    if (!e.repeat) go(index+dir)
  })
  addEventListener('popstate', () => settle(fromURL(), 'history'))
  addEventListener('hashchange', () => {
    if (fromURL() !== index || (location.hash && location.hash !== '#' + active().id)) {
      settle(fromURL(), 'history')
    }
  })
  addEventListener('resize', () => {
    if (!turn || !transition) return
    transition.measure()
    draw(turn.position)
  })
  reduced.addEventListener('change', () => {
    if (turn) settle(turn.position < .5 ? index : target)
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && turn) settle(index)
  })
  root.classList.add('enhanced')
  settle(index, 'init')
}
