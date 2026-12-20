import { gsap } from 'gsap'
import { games } from '../../games'
import { createGame } from './games'
import { cardMotion } from '../motion/card-motion'
import { reduced } from '../motion/preferences'

const keys = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft','KeyW','KeyD','KeyS','KeyA']
const autoBeat = 1000
const burstDuration = 280
const idleTime = 60_000
const hintDelay = 8000
const hintFadeDuration = 250

export function deck(root: HTMLElement, src: string) {
  const cards = root.querySelector<HTMLElement>('.cards')!
  const boards = cards.querySelectorAll<HTMLElement>('.board')
  const playfield = cards.querySelector<HTMLElement>('.playfield')!
  const canvas = playfield.querySelector('canvas')!
  const score = playfield.querySelector<HTMLElement>('.score')!
  const hint = root.querySelector<HTMLElement>('.key-hint')!
  const cue = hint.querySelector<HTMLElement>('.takeover')!
  const rays = hint.querySelector<SVGSVGElement>('.hint-rays')!
  const keyMap = hint.querySelector<SVGSVGElement>('.key-map')!
  const caps = keys.map(code=>keyMap.querySelector<SVGGElement>(`[data-code="${code}"]`)!)
  const announce = root.querySelector<HTMLElement>('[role=status]')!
  const retry = root.querySelector<HTMLButtonElement>('.retry')!
  const held = new Map<number, number>()
  let game: Awaited<ReturnType<typeof createGame>> | undefined
  let generation = 0, face = Number(root.dataset.face), elapsed = 0
  const blocks = () => games[face].name === 'Stack'
  const bricks = () => games[face].name === 'Bricks'
  let active = false, loading = false
  let manualUntil = 0, pulse = 0, flash = 0, intro = -1
  let previousScore = 0, burst = 0
  let hintFade: Animation | undefined
  const visible = () => active && !document.hidden
  const motion = cardMotion(root, cards, swap, tap, holdSide)
  const enabled = () => visible() && !root.closest('[inert]') && motion.canPlay()

  // The cover can load the game during typesetting. Follow the actual card
  // entrance so the opening moves are still visible after a slow font load.
  const entrance = cards.querySelector('.faces')!.getAnimations().find(a =>
    a instanceof CSSAnimation && a.animationName === 'deck-enter')
  const waiting = () => entrance?.effect?.getComputedTiming().progress === 0
  if (entrance) {
    const reveal = () => {
      if (entrance.playState === 'running' || entrance.playState === 'paused') entrance.finish()
    }
    root.addEventListener('focusin', reveal, {once:true})
    root.addEventListener('pointerdown', reveal, {once:true})
  }

  function releaseKeys() {
    held.clear()
    for (const cap of caps) cap.removeAttribute('data-down')
  }
  function lift(key:number) {
    caps[key].removeAttribute('data-down')
    if (held.delete(key)) manualUntil = performance.now() + idleTime
  }
  function cancelFeedback() {
    hintFade = undefined
    for (const animation of hint.getAnimations({subtree:true})) animation.cancel()
  }
  function automatic() {
    manualUntil = pulse = 0
    releaseKeys()
    cancelFeedback()
    if (game) root.dataset.state = 'auto'
  }
  function takeover() {
    if (!manualUntil) {
      if (!bricks()) elapsed = 0
      root.dataset.state = 'manual'
      announce.textContent = games[face].name + '. ' + cue.textContent
      if (!reduced.matches) {
        pulse = 1
        cue.animate([
          {opacity:0,transform:'translateY(.6em) scale(.8) rotate(-5deg)'},
          {opacity:1,transform:'scale(1.09) rotate(3deg)',offset:.5},
          {opacity:1,transform:'none'},
        ],300)
        rays.animate([
          {opacity:0,transform:'translateX(50%) scale(.65)'},
          {opacity:1,transform:'scale(1.06)',offset:.32},
          {opacity:1,transform:'none',offset:.6},
          {opacity:0,transform:'translateX(-20%) scale(1.05)'},
        ],{duration:520,easing:'ease-out'})
        hintFade = hint.animate({opacity:[1,0]},{
          delay:hintDelay, duration:hintFadeDuration, fill:'backwards',
        })
        // The first direction starts the shared timer, even after a centre tap.
        hintFade.pause()
        keyMap.animate([
          {opacity:0,transform:'scale(.88)'},
          {opacity:1,transform:'scale(1.04)',offset:.5},
          {opacity:1,transform:'none'},
        ],{duration:300,easing:'ease-out'})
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
    releaseKeys()
    elapsed = flash = pulse = burst = previousScore = 0
    game.restart(games[face].id)
    keyMap.setAttribute('viewBox', bricks() ? '0 48 52 40' : '0 0 52 88')
    // On a committed return the deck mounts before navigation releases input.
    // A cancelled turn resumes the current round without calling newRound.
    if (reduced.matches) endIntro()
    else {
      intro = 0
      root.dataset.starting = waiting() ? 'waiting' : ''
    }
    draw()
  }

  function draw() {
    if (!game) return
    const value = game.score()
    if (value > previousScore && !reduced.matches) burst = 1
    previousScore = value
    const amount = pulse && !reduced.matches ? Math.sin(pulse * .02) * 1.75 * Math.exp(-pulse / 130) : 0
    game.draw(amount, flash > 0 && Math.floor(flash / 180) % 2 === 0, intro, burst / burstDuration)
    const points = String(value)
    const name = games[face].name
    if (cards.dataset.score === points && cards.dataset.game === name) return
    cards.dataset.score = points
    cards.dataset.game = name
    cards.setAttribute('aria-label', name + ', score ' + points)
    if (blocks() || bricks()) {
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
      if (root.dataset.starting === 'waiting') {
        if (waiting()) return
        root.dataset.starting = ''
      }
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
    if (!bricks() && !manualUntil && !game.ended()) {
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
    // Bricks travels a pixel every 10 ms in both modes. Simulate the
    // intervening contacts, then paint once per display frame.
    const step = bricks() ? 10 : 20
    // In Bricks the most recently held side wins, including A + ArrowRight.
    let axis = 0
    if (bricks()) for (const key of held.keys()) axis = key%4 === 1 ? 1 : -1
    elapsed = Math.min(100, elapsed + delta)
    while (elapsed >= step) {
      elapsed -= step
      if (game.ended()) {
        // A new round doesn't revoke control or extend the inactivity deadline.
        flash += step
        if (reduced.matches || flash >= 720) return newRound()
        continue
      }
      if (blocks()) {
        for (const [key, age] of held) {
          const ms = age + step
          held.set(key, ms)
          const repeat = ms >= 200 && (ms - 200) % 80 === 0
          if (key % 2 && repeat) game.input(key%4)
        }
      }
      game.step(!manualUntil,axis)
    }
    draw()
  }

  function press(key?:number, hold = false) {
    if (!enabled() || !game || game.ended()) return
    cards.focus({preventScroll:true})
    if (intro >= 0) endIntro()
    takeover()
    if (key !== undefined) {
      const dir = key%4
      if (hold) held.set(key,0)
      if (hintFade?.playState === 'paused') hintFade.play()
      if (hintFade?.playState === 'running') {
        const cap = caps[key]
        if (hold) cap.setAttribute('data-down','')
        for (const animation of cap.getAnimations({subtree:true})) animation.cancel()
        cap.animate([
          {transform:'scale(1)'},
          {transform:'scale(.82)',offset:.2},
          {transform:'scale(1.09)',offset:.62},
          {transform:'scale(1)'},
        ],{duration:260,easing:'ease-out'})
        cap.querySelector('rect')!.animate([{fillOpacity:'.58'},{fillOpacity:'.58',offset:.3},{}],240)
      }
      game.input(dir)
    }
    draw()
  }
  function tap(x:number,y:number) {
    const center = Math.max(Math.abs(x),Math.abs(y)) < .15
    if (bricks()) return press(Math.abs(x) < .15 ? undefined : x < 0 ? 3 : 1)
    const dir = Math.abs(x) > Math.abs(y) ? (x < 0 ? 3 : 1) : (y < 0 ? 0 : 2)
    press(center ? undefined : dir)
  }
  function holdSide(x:number) {
    if (!bricks() || Math.abs(x) < .15 || !enabled() || !game || game.ended()) return
    const key = x < 0 ? 3 : 1
    press(key,true)
    return () => lift(key)
  }
  function swap() {
    automatic()
    face = (face + 1) % games.length
    root.dataset.face = String(face)
    boards.forEach((board, i) => {
      board.dataset.depth = String((i - face + boards.length) % boards.length)
    })
    boards[face].append(playfield,hint)
    announce.textContent = games[face].name + '. ' + games[face].hint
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
      const instance = await createGame(src + '?attempt=' + current, canvas, root.hasAttribute('data-mono'))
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
    if (key < 0 || (bricks() && key % 2 === 0)) return
    e.preventDefault()
    if (!e.repeat) press(key,true)
  })
  document.addEventListener('keyup', e => {
    const i = keys.indexOf(e.code)
    if (i < 0) return
    lift(i)
  })
  cards.addEventListener('blur',releaseKeys)
  function resetInput() {
    motion.cancel()
    releaseKeys()
  }
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return
    cancelFeedback()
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
    visit(show:boolean, resume: boolean) {
      active = show
      gsap.ticker.remove(frame)
      if (show) {
        if (game) {
          if (!resume) {
            automatic()
            newRound()
          }
          gsap.ticker.add(frame)
        } else void load()
      } else {
        ++generation
        loading = false
        resetInput()
      }
    },
  }
}
