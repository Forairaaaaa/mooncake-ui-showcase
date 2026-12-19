import { gsap } from 'gsap'
import { reduced, reveal } from './motion'
import { idle } from './idle'
import { Travel } from './travel'
import { gestures } from './gestures'

export function chapters(activate: (el: HTMLElement) => void, pause: () => void) {
  const pages = [...document.querySelectorAll<HTMLElement>('main > section')]
  const count = document.querySelector<HTMLButtonElement>('.count')!
  const menu = document.querySelector('details')!
  const links = [...menu.querySelectorAll('a')]
  const steps = [...menu.querySelectorAll('button')]
  const root = document.documentElement
  const fromURL = () => Math.max(0, pages.findIndex(p => '#' + p.id === location.hash))
  let index = fromURL(), target = index, scrollTimer = 0
  let turn: Travel | undefined
  let scene: ReturnType<typeof reveal> | undefined
  let stopIdle = () => {}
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
    scene?.reset()
    scene = undefined
    delete root.dataset.busy
    menu.open = false
    target = index = next
    pages.forEach((page, i) => {
      page.inert = page.hidden = i !== index
      if (i === index) links[i].setAttribute('aria-current', 'page')
      else links[i].removeAttribute('aria-current')
    })
    const page = active()
    const last = index === pages.length - 1
    root.style.setProperty('--active-paper', getComputedStyle(page).getPropertyValue('--paper') || 'white')
    count.style.setProperty('--next', pages[last ? index-1 : index+1]?.style.getPropertyValue('--paper') || '#eeeaf7')
    setCount(index)
    count.setAttribute('aria-label', last ? 'Previous chapter' : 'Next chapter')
    steps[0].disabled = index === 0
    steps[1].disabled = last
    document.title = index ? page.dataset.title + ' · MooncakeUI showcase' : 'MooncakeUI showcase'
    if (changed || mode !== 'user') {
      page.scrollTop = history.state?.offset ?? 0
      if (mode !== 'init') {
        page.focus({preventScroll:true})
        document.querySelector('#announcement')!.textContent = page.dataset.title + ', ' + label(index)
      }
      stopIdle()
      activate(page)
      stopIdle = idle(page)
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
    scene?.draw(target > index ? position : 1 - position)
    setCount(position < .5 ? index : target)
  }

  function frame(_time: number, delta: number) {
    if (!turn) return
    const end = turn.advance(Math.min(40,delta))
    if (end !== undefined) {
      settle(end ? target : index)
    } else if (scene) draw(turn.position)
  }

  function start(next: number) {
    if (!valid(next) || next === index) return
    if (turn) settle(index)
    clearTimeout(scrollTimer)
    menu.open = false
    pause()
    target = next
    turn = new Travel()
    if (!reduced.matches) {
      root.dataset.busy = ''
      const low = pages[Math.min(index,target)], high = pages[Math.max(index,target)]
      pages[target].hidden = false
      pages[target].scrollTop = 0
      scene = reveal(low, high, count)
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
  count.onclick = () => go(index + (index === pages.length - 1 ? -1 : 1))
  steps.forEach(button => button.onclick = () => go(index + Number(button.dataset.step)))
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
    if (!turn || !scene) return
    scene.measure()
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
