import { gsap } from 'gsap'
import { createGame } from './games'
import { cardMotion } from './card-motion'
import { reduced } from './motion'

const keys = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA']
const names = ['Stack', 'Trail']
const autoBeat = 1000
const burstDuration = 280
const idleTime = 60_000

export function deck() {
  const root = document.querySelector<HTMLElement>('.deck')!
  const cards = root.querySelector<HTMLElement>('.cards')!
  const boards = cards.querySelectorAll<HTMLElement>('.board')
  const canvas = cards.querySelector('canvas')!
  const score = root.querySelector<HTMLElement>('.score')!
  const cue = root.querySelector<HTMLElement>('.takeover')!
  const announce = root.querySelector<HTMLElement>('[role=status]')!
  const retry = root.querySelector<HTMLButtonElement>('.retry')!
  const held = new Map<number, number>()
  let game: Awaited<ReturnType<typeof createGame>> | undefined
  let generation = 0, face = 0, elapsed = 0
  const blocks = () => names[face] === 'Stack'
  let active = false, loading = false
  let manualUntil = 0, pulse = 0, flash = 0, intro = -1
  let previousScore = 0, burst = 0
  let hint: Animation | undefined
  const visible = () => active && !document.hidden && !document.documentElement.hasAttribute('data-busy')
  const enabled = () => visible() && !root.hasAttribute('data-moving')
  const motion = cardMotion(root, cards, swap, tap)

  function automatic() {
    manualUntil = pulse = 0
    held.clear()
    hint?.cancel()
    if (game) root.dataset.state = 'auto'
  }
  function takeover() {
    if (!manualUntil) {
      elapsed = 0
      root.dataset.state = 'manual'
      announce.textContent = names[face] + '. Your turn.'
      if (!reduced.matches) {
        pulse = 1
        hint = cue.animate([
          {opacity:0,transform:'translateY(6px) scale(.88) rotate(-5deg)'},
          {opacity:1,transform:'scale(1.09) rotate(3deg)', offset:.11},
          {opacity:1,transform:'none',offset:.24},
          {opacity:.95,transform:'none',offset:.79},
          {opacity:0,transform:'translateY(-5px)'},
        ],{duration:1350,easing:'linear'})
      }
    }
    manualUntil = performance.now() + idleTime
  }

  function endIntro() {
    intro = -1
    delete root.dataset.starting
  }
  function newRound() {
    if (!game) return
    held.clear()
    hint?.cancel()
    elapsed = flash = pulse = burst = previousScore = 0
    game.restart(blocks())
    if (reduced.matches) endIntro()
    else {
      intro = 0
      root.dataset.starting = ''
    }
    draw()
  }

  function draw() {
    if (!game) return
    const value = game.score()
    if (value > previousScore && !reduced.matches) burst = 1
    previousScore = value
    const amount = pulse && !reduced.matches ? Math.sin(pulse * .02) * 1.75 * Math.exp(-pulse / 130) : 0
    game.draw(amount, flash > 0 && Math.floor(flash / 9) % 2 === 0, intro, burst / burstDuration)
    const points = String(value)
    if (cards.dataset.score === points && cards.dataset.game === names[face]) return
    cards.dataset.score = points
    cards.dataset.game = names[face]
    cards.setAttribute('aria-label', names[face] + ', score ' + points)
    if (blocks()) {
      const total = points.padStart(3,'0')
      score.textContent = total
      score.style.fontSize = Math.min(7, 29 / total.length) + 'cqw'
    }
  }

  function frame(_time:number, delta:number) {
    if (!game || !visible()) return
    if (manualUntil && !held.size && performance.now() >= manualUntil) {
      automatic()
      newRound()
      return
    }
    if (intro >= 0) {
      intro += delta * .75
      if (intro >= 620) endIntro()
      draw()
      return
    }
    // Animate the marks between beats, including a last paint to erase them.
    const animating = burst > 0
    if (animating) {
      burst += delta
      if (burst >= burstDuration) burst = 0
    }
    if (!manualUntil && !game.ended()) {
      elapsed += delta
      if (elapsed >= autoBeat) {
        elapsed %= autoBeat
        game.step(true)
      } else if (!animating) return
      draw()
      return
    }
    if (pulse) {
      pulse += delta
      if (pulse > 510) pulse = 0
    }
    elapsed = Math.min(100, elapsed + delta)
    while (elapsed >= 20) {
      elapsed -= 20
      if (game.ended()) {
        // A new round doesn't revoke control or extend the inactivity deadline.
        if (reduced.matches || ++flash >= 36) return newRound()
        continue
      }
      if (blocks()) {
        for (const [dir, age] of held) {
          const ticks = age + 1
          held.set(dir, ticks)
          if ((dir === 2 && ticks % 3 === 0) || (dir % 2 && ticks >= 10 && ticks % 4 === 2)) {
            game.input(dir)
          }
        }
      }
      game.step(false)
    }
    draw()
  }

  function press(dir:number) {
    if (!enabled() || !game || game.ended()) return
    cards.focus({preventScroll:true})
    if (intro >= 0) endIntro()
    takeover()
    held.set(dir,0)
    game.input(dir)
    draw()
  }
  function tap(x:number,y:number) {
    if (Math.max(Math.abs(x),Math.abs(y)) < .15) return
    const dir = Math.abs(x) > Math.abs(y) ? (x < 0 ? 3 : 1) : (y < 0 ? 0 : 2)
    press(dir)
    held.delete(dir)
  }
  function swap() {
    automatic()
    face = 1-face
    root.dataset.face = String(face)
    boards[face].append(canvas,score,cue)
    announce.textContent = names[face] + (blocks() ? '. Up rotates. Down drops.' : '. Steer to the dot.')
    newRound()
  }
  function switchGame() {
    if (!enabled()) return
    cards.focus({preventScroll:true})
    motion.switchGame()
  }
  root.querySelector<HTMLButtonElement>('.switch')!.onclick = switchGame

  function failed() {
    root.dataset.state = 'failed'
    announce.textContent = 'Games unavailable'
    retry.hidden = false
  }
  async function load() {
    if (game || loading || !active) return
    const current = ++generation
    loading = true
    retry.hidden = true
    announce.textContent = ''
    root.dataset.state = 'loading'
    const timeout = window.setTimeout(() => {
      if (current !== generation || !loading) return
      ++generation
      loading = false
      failed()
    }, 15000)
    try {
      const src = document.querySelector('main')!.dataset.games!
      const instance = await createGame(src + '?attempt=' + current, canvas)
      if (current !== generation || !active) return instance.destroy()
      game = instance
      automatic()
      newRound()
      gsap.ticker.add(frame)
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
  retry.onclick = load

  document.addEventListener('keydown', e => {
    if (!enabled() || !game || e.ctrlKey || e.altKey || e.metaKey || e.isComposing ||
        e.defaultPrevented || document.querySelector('details[open]')) return
    const el = e.target
    if (el !== document.body && el !== cards && el !== root.closest('section')) return
    if (e.key === 'Escape') { cards.blur(); return }
    if (el === cards && e.code === 'Enter') {
      e.preventDefault()
      if (!e.repeat) switchGame()
      return
    }
    const key = keys.indexOf(e.code)
    if (key < 0) return
    e.preventDefault()
    if (!e.repeat) press(key%4)
  })
  document.addEventListener('keyup', e => {
    const i = keys.indexOf(e.code)
    if (i >= 0 && held.delete(i%4)) manualUntil = performance.now() + idleTime
  })
  cards.addEventListener('blur', () => held.clear())
  function resetInput() {
    motion.cancel()
    held.clear()
    elapsed = 0
  }
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return
    hint?.cancel()
    endIntro()
    pulse = burst = 0
    draw()
  })
  addEventListener('blur', resetInput)
  document.addEventListener('visibilitychange', () => { if (document.hidden) resetInput() })
  addEventListener('pagehide', e => {
    resetInput()
    if (!e.persisted) { ++generation; game?.destroy(); game = undefined }
  })
  return {
    resetInput,
    visit(show:boolean) {
      active = show
      gsap.ticker.remove(frame)
      if (show) {
        if (game) {
          newRound()
          gsap.ticker.add(frame)
        } else void load()
      } else {
        ++generation
        loading = false
        resetInput()
        automatic()
      }
    },
  }
}
