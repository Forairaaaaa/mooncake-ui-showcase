import { gsap } from 'gsap'
import { createGames } from './games'
import { reduced } from './motion'

const keys = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA']
const states = ['ready','playing','paused','ended','ended']
const names = ['Trail', 'Stack']

export function deck() {
  const root = document.querySelector<HTMLElement>('.deck')!
  const cards = root.querySelector<HTMLElement>('.cards')!
  const canvases = [...cards.querySelectorAll('canvas')]
  const hint = root.querySelector<HTMLElement>('#hint')!
  const announce = root.querySelector<HTMLElement>('[role=status]')!
  const control = (name:string) => root.querySelector<HTMLButtonElement>('.'+name)!
  const retry = control('retry'), restart = control('restart'), pauseButton = control('pause')
  const swap = control('switch')
  const held = new Map<number, number>()
  let game: Awaited<ReturnType<typeof createGames>> | undefined
  let generation = 0, face = 0, elapsed = 0, ticking = false
  let active = false, loading = false, firstFrame = true
  let drag: {id:number, x:number, y:number, lastX:number, time:number, velocity:number} | undefined
  const enabled = () => active && !root.hasAttribute('data-moving') &&
    !document.documentElement.hasAttribute('data-busy') && !document.hidden

  function update() {
    if (!game) return
    const phase = game.status()
    const state = states[phase]
    const name = names[face]
    const score = game.score()
    cards.setAttribute('aria-label', name + ', score ' + score)
    const result = phase === 4 ? 'You won' : 'Game over'
    hint.textContent = phase >= 3 ? result + ' · ' + score :
      phase === 1 ? name + ' · ' + score : phase === 2 ? 'Paused · ' + score : 'WASD or arrows'
    if (root.dataset.state !== state && phase >= 3) announce.textContent = hint.textContent
    root.dataset.state = state
    pauseButton.hidden = phase === 0 || phase >= 3
    pauseButton.textContent = phase === 2 ? 'Resume' : 'Pause'
    restart.hidden = phase === 0
    if (phase >= 3) held.clear()
    cards.dataset.score = String(score)
  }

  function pause() {
    gsap.ticker.remove(frame)
    ticking = false
    elapsed = 0
    held.clear()
    game?.pause()
    update()
  }

  function startGame() {
    if (ticking) return
    ticking = true
    firstFrame = true
    gsap.ticker.add(frame)
  }

  function frame(_time:number, delta:number) {
    if (!enabled() || !game) return pause()
    if (firstFrame) {
      firstFrame = false
      return
    }
    elapsed = Math.min(100, elapsed + delta)
    while (elapsed >= 20) {
      elapsed -= 20
      if (face === 1) {
        for (const [dir, age] of held) {
          const ticks = age + 1
          held.set(dir, ticks)
          if ((dir === 2 && ticks % 3 === 0) || (dir % 2 && ticks >= 10 && ticks % 4 === 2)) {
            game.input(dir,true)
          }
        }
      }
      game.step()
    }
    game.draw()
    if (game.status() !== 1 || cards.getAttribute('data-score') !== String(game.score())) {
      update()
    }
    if (game.status() !== 1) {
      gsap.ticker.remove(frame)
      ticking = false
    }
  }

  function press(dir:number) {
    if (!enabled() || !game || game.status() >= 3) return
    cards.focus({preventScroll:true})
    held.set(dir,0)
    game.input(dir,true)
    game.draw()
    update()
    startGame()
  }
  function release(dir:number) {
    if (held.delete(dir)) game?.input(dir,false)
  }

  function failed() {
    root.dataset.state = 'failed'
    hint.textContent = announce.textContent = 'Games unavailable'
    retry.hidden = false
  }

  async function load() {
    if (game || loading || !active) return
    const current = ++generation
    loading = true
    retry.hidden = true
    announce.textContent = ''
    root.dataset.state = 'loading'
    hint.textContent = 'Loading games…'
    const timeout = window.setTimeout(() => {
      if (current !== generation || !loading) return
      ++generation
      loading = false
      failed()
    }, 15000)
    try {
      const src = document.querySelector('main')!.dataset.games!
      const boards = await createGames(src + '?attempt=' + current, canvases)
      if (current !== generation || !active) return boards.destroy()
      game = boards
      game.select(1-face)
      game.select(face)
      update()
    } catch {
      if (current !== generation) return
      game?.destroy()
      game = undefined
      failed()
    } finally {
      clearTimeout(timeout)
      if (current === generation) loading = false
    }
  }

  let releaseTrack: gsap.core.Timeline | undefined

  function switchCard(commit: boolean, dx: number) {
    if (releaseTrack) return
    pause()
    root.dataset.moving = 'switch'
    const card = canvases[face], back = canvases[1-face]
    function swapDepth() {
      face = 1-face
      root.dataset.face = String(face)
      game?.select(face)
      announce.textContent = names[face] + (face ? '. Up rotates. Down drops.' : '. Steer to the dot.')
      update()
    }
    function clear() {
      card.style.transform = back.style.transform = ''
      delete root.dataset.moving
      releaseTrack = undefined
    }
    if (reduced.matches) {
      if (commit) swapDepth()
      clear()
      return
    }
    const direction = Math.sign(dx) || -1
    const width = cards.offsetWidth
    const pose = {x:dx, angle:dx ? tilt(dx) : angle(card)}
    const rear = {x:offset(back)*width, angle:angle(back)}
    const paint = () => {
      card.style.transform = 'translateX('+pose.x+'px) rotate('+pose.angle+'deg)'
      back.style.transform = 'translateX('+rear.x+'px) rotate('+rear.angle+'deg)'
    }
    releaseTrack = gsap.timeline({onUpdate:paint, onComplete:clear})
    if (commit) {
      const out = direction * Math.max(Math.abs(dx), width * 1.15)
      releaseTrack.to(pose,{x:out,angle:direction*12,duration:.16,ease:'power1.out'})
        .call(swapDepth)
        .to(rear,{x:0,angle:angle(back,true),duration:.24,ease:'power2.out'},0)
    }
    releaseTrack.to(pose,{
      x:commit ? offset(card)*width : 0, angle:angle(card,!commit),
      duration:.26,ease:'power2.out',
    },commit ? .16 : 0)
  }

  function finishMotion() {
    releaseTrack?.progress(1)
    if (!drag) return
    const id = drag.id
    drag = undefined
    if (cards.hasPointerCapture(id)) cards.releasePointerCapture(id)
    canvases[face].style.transform = ''
    delete root.dataset.moving
  }
  reduced.addEventListener('change',finishMotion)

  const tilt = (x:number) => Math.max(-12,Math.min(12,x/9))
  const angle = (card:HTMLCanvasElement, front = card === canvases[face]) =>
    card === canvases[0] ? (front ? -3.27 : -4) : .06
  const offset = (card:HTMLCanvasElement) => card === canvases[0] ? -.06 : .1055

  cards.onpointerdown = e => {
    if (!enabled() || !e.isPrimary || e.button !== 0) return
    drag = {id:e.pointerId,x:e.clientX,y:e.clientY,lastX:e.clientX,time:e.timeStamp,velocity:0}
    cards.setPointerCapture(e.pointerId)
  }
  cards.onpointermove = e => {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX-drag.x
    if (!root.dataset.moving) {
      if (Math.hypot(dx,e.clientY-drag.y) < 8) return
      if (Math.abs(dx) < Math.abs(e.clientY-drag.y)) { drag = undefined; return }
      root.dataset.moving = 'drag'
      pause()
    }
    drag.velocity = (e.clientX-drag.lastX)/Math.max(1,e.timeStamp-drag.time)
    drag.time = e.timeStamp
    drag.lastX = e.clientX
    const rotation = reduced.matches ? 0 : tilt(dx)
    canvases[face].style.transform = 'translateX('+dx+'px) rotate('+rotation+'deg)'
  }
  function finish(e:PointerEvent) {
    if (drag?.id !== e.pointerId) return
    const dx = e.clientX-drag.x
    const share = Math.abs(dx) / cards.offsetWidth
    const fling = share >= .12 && Math.abs(drag.velocity) > .6 && e.timeStamp-drag.time < 90
    drag = undefined
    if (root.dataset.moving === 'drag') {
      switchCard(e.type === 'pointerup' && (share >= .28 || fling), dx)
    }
  }
  cards.onpointerup = cards.onpointercancel = cards.onlostpointercapture = finish
  swap.onclick = () => {
    if (!enabled()) return
    cards.focus({preventScroll:true})
    switchCard(true,0)
  }
  restart.onclick = () => { pause(); game?.restart(); update(); cards.focus({preventScroll:true}) }
  pauseButton.onclick = () => { if (game?.status() === 1) pause(); else {
    cards.focus({preventScroll:true})
    game?.resume()
    update()
    startGame()
  } }
  retry.onclick = load

  for (const b of root.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    const dir = keys.indexOf('Arrow'+b.dataset.key)
    b.onpointerdown = e => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      press(dir)
    }
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => release(dir)
    b.onclick = e => { if (!e.detail) { press(dir); release(dir) } }
  }
  document.addEventListener('keydown', e => {
    if (!enabled() || !game || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
        e.defaultPrevented || document.querySelector('details[open]')) return
    const el = e.target
    if (el !== document.body && el !== cards && el !== root.closest('section')) return
    if (e.key === 'Escape') { pause(); cards.blur(); return }
    const key = keys.indexOf(e.code)
    if (key < 0 || game.status() >= 3) return
    e.preventDefault()
    if (!e.repeat) press(key%4)
  })
  document.addEventListener('keyup', e => {
    const i = keys.indexOf(e.code)
    if (i >= 0) release(i%4)
  })
  cards.addEventListener('blur', e => {
    if (e.relatedTarget !== pauseButton && e.relatedTarget !== restart) pause()
  })
  root.addEventListener('focusout', e => {
    if (!root.contains(e.relatedTarget as Node)) pause()
  })
  function suspend() {
    finishMotion()
    pause()
  }
  addEventListener('blur', suspend)
  document.addEventListener('visibilitychange', () => { if (document.hidden) suspend() })
  addEventListener('pagehide', e => {
    suspend()
    if (!e.persisted) { ++generation; game?.destroy(); game = undefined }
  })
  return {
    pause:suspend,
    visit(show:boolean) {
      active = show
      if (show) void load()
      else {
        ++generation
        loading = false
        suspend()
      }
    },
  }
}
