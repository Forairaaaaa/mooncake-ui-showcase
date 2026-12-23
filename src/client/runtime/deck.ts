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
type InputSource = number | Element

export function gamePlayer(root: HTMLElement, src: string) {
  const cards = root.querySelector<HTMLElement>('.cards')!
  const cover = root.closest('.cover-games')
  const boards = cards.querySelectorAll<HTMLElement>('.board')
  const playfield = cards.querySelector<HTMLElement>('.playfield')!
  const canvas = playfield.querySelector('canvas')!
  const score = playfield.querySelector<HTMLElement>('.score')!
  const hint = root.querySelector<HTMLElement>('.key-hint')!
  const cue = hint.querySelector<HTMLElement>('.takeover')
  const keyMap = hint.querySelector<SVGSVGElement>('.key-map')!
  const caps = keys.map(code=>keyMap.querySelector<SVGGElement>(`[data-code="${code}"]`)!)
  const pad = root.querySelector<HTMLElement>('.cover-controls')
  const directions = keys.slice(0,4).map(code=>pad?.querySelector<HTMLButtonElement>(`[aria-keyshortcuts="${code}"]`))
  const announce = root.querySelector<HTMLElement>('[role=status]')!
  const retry = root.querySelector<HTMLButtonElement>('.retry')!
  // Several sources can hold the same direction and release independently.
  const held = new Map<InputSource, {key:number, age:number}>()
  let game: Awaited<ReturnType<typeof createGame>> | undefined
  let face = Number(root.dataset.face)
  let generation = 0, elapsed = 0
  const blocks = () => games[face].name === 'Stack'
  const bricks = () => games[face].name === 'Bricks'
  const flight = () => games[face].name === 'Flight'
  const continuous = () => bricks() || flight()
  let active = false, loading = false
  let manualUntil = 0, pulse = 0, flash = 0, intro = -1
  let previousScore = 0, burst = 0
  let hintFade: Animation | undefined
  const visible = () => active && !document.hidden
  const motion = cover ? null : cardMotion(root, cards, swap, tap, holdSide)
  const enabled = () => visible() && !root.closest('[inert]') && (!motion || motion.canPlay())

  // Let the game load during typesetting, but show its opening moves only
  // once the cover frames start to appear.
  const entrance = cover?.getAnimations().find(a =>
    a instanceof CSSAnimation && a.animationName === 'frames-enter')
  const waiting = () => entrance?.effect?.getComputedTiming().progress === 0
  if (cover && entrance) {
    const reveal = () => {
      if (entrance.playState === 'running' || entrance.playState === 'paused') entrance.finish()
    }
    cover.addEventListener('focusin', reveal, {once:true})
    cover.addEventListener('pointerdown', reveal, {once:true})
  }

  function showKeys() {
    for (const cap of caps) cap.removeAttribute('data-down')
    for (const button of directions) button?.removeAttribute('data-down')
    for (const {key} of held.values()) {
      directions[key%4]?.setAttribute('data-down','')
      if (cover || hintFade?.playState === 'running') caps[key].setAttribute('data-down','')
    }
  }
  function releaseKeys() {
    held.clear()
    showKeys()
  }
  function lift(source:InputSource) {
    if (!held.delete(source)) return
    showKeys()
    manualUntil = performance.now() + idleTime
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
      if (!continuous()) elapsed = 0
      root.dataset.state = 'manual'
      announce.textContent = cue ? games[face].name + '. ' + cue.textContent : games[face].name
      if (!reduced.matches) {
        pulse = 1
        cue?.animate([
          {opacity:0,transform:'translateY(.6em) scale(.8) rotate(-5deg)'},
          {opacity:1,transform:'scale(1.09) rotate(3deg)',offset:.5},
          {opacity:1,transform:'none'},
        ],300)
        // Once faded, the cover keys must no longer receive pointer input.
        hintFade = hint.animate({opacity:[1,0], visibility:['visible','visible']},{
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
    if (!cover) keyMap.setAttribute('viewBox', bricks() ? '0 48 52 40' : '0 0 52 88')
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
    if (!continuous() && !manualUntil && !game.ended()) {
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
    // Simulate continuous movement at 10 ms intervals and paint once per frame.
    const step = continuous() ? 10 : 20
    // In Bricks the most recently held side wins, including A + ArrowRight.
    let axis = 0
    if (bricks()) for (const {key} of held.values()) axis = key%4 === 1 ? 1 : -1
    // Flight accepts diagonal movement and simultaneous WASD and arrow inputs.
    if (flight()) for (const {key} of held.values()) axis |= 1 << (key % 4)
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
        for (const state of held.values()) {
          state.age += step
          const {key,age:ms} = state
          const repeat = ms >= 200 && (ms - 200) % 80 === 0
          if (key % 2 && repeat) game.input(key%4)
        }
      }
      game.step(!manualUntil,axis)
    }
    draw()
  }

  function press(key?:number, source?:InputSource) {
    if (!enabled() || !game || game.ended()) return
    if (!pad?.contains(document.activeElement) || source instanceof HTMLButtonElement) {
      cards.focus({preventScroll:true})
    }
    if (intro >= 0) endIntro()
    takeover()
    if (key !== undefined) {
      const dir = key%4
      if (hintFade?.playState === 'paused') hintFade.play()
      if (source !== undefined) {
        held.set(source,{key,age:0})
        showKeys()
      }
      if (hintFade?.playState === 'running') {
        const cap = caps[key]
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
    press(key,cards)
    return () => lift(cards)
  }
  function swap() {
    automatic()
    face = (face + 1) % boards.length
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
    motion?.switchGame()
  }
  // Slots stay in reading order while the single live board changes shape.
  function selectSlot(slot: HTMLElement) {
    const previous = root.parentElement!
    if (slot !== previous) {
      const button = slot.querySelector<HTMLButtonElement>('.empty-frame')!
      previous.append(button)
      button.setAttribute('aria-label','Switch to ' + previous.dataset.slot)
      slot.append(root)
    }
    face = games.findIndex(game => game.name === slot.dataset.slot)
    const {name, hint} = games[face]
    root.dataset.face = String(face)
    cards.setAttribute('aria-label',name)
    pad!.setAttribute('aria-label',name+' controls')
    root.querySelector('#cover-help span')!.textContent = hint
    const mode = blocks() ? 'stack' : 'move'
    for (const button of pad!.querySelectorAll<HTMLButtonElement>('button[data-stack]')) {
      button.title = button.dataset[mode]!
      button.setAttribute('aria-label',button.title)
      const icon = button.querySelector('path')!
      icon.setAttribute('d',icon.dataset[mode]!)
    }
  }
  if (cover) {
    selectSlot(root.parentElement!)
    for (const button of cover.querySelectorAll<HTMLButtonElement>('button.empty-frame')) {
      button.setAttribute('aria-label','Switch to ' + button.parentElement!.dataset.slot)
      button.disabled = false
      button.onclick = () => {
        if (!enabled()) return
        automatic()
        selectSlot(button.parentElement!)
        newRound()
        cards.focus({preventScroll:true})
        announce.textContent = games[face].name + '. ' + games[face].hint
      }
    }
    cards.onclick = e => {
      if (e.target !== cards) return
      if (!e.detail) return press()
      const box = cards.getBoundingClientRect()
      tap((e.clientX - box.left) / box.width - .5, (e.clientY - box.top) / box.height - .5)
    }
  } else {
    root.querySelector<HTMLButtonElement>('.switch')!.onclick = switchGame
  }

  function bindButton(button:HTMLButtonElement | SVGGElement, direction:number) {
    let pointer: number
    button.onpointerdown = e => {
      if (e.button !== 0 || held.has(button)) return
      e.preventDefault()
      pointer = e.pointerId
      button.setPointerCapture(pointer)
      press(direction,button)
    }
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = e => {
      if (e.pointerId === pointer) lift(button)
    }
    // Browser activation from the keyboard or assistive technology has no pointerdown.
    button.onclick = e => { if (e.detail === 0) press(direction) }
  }
  directions.forEach((button,i) => { if (button) bindButton(button,i) })
  if (cover) caps.forEach(bindButton)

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
    const onCard = el instanceof HTMLElement && cards.contains(el)
    if (!onCard && el !== document.body && el !== root.closest('section')) return
    if (e.key === 'Escape') { if (onCard) el.blur(); return }
    if (el === cards && (e.code === 'Enter' || (cover && e.code === 'Space'))) {
      e.preventDefault()
      if (!e.repeat) {
        if (cover) press()
        else switchGame()
      }
      return
    }
    const key = keys.indexOf(e.code)
    if (key < 0 || (bricks() && key % 2 === 0)) return
    e.preventDefault()
    if (!e.repeat) press(key,key)
  })
  document.addEventListener('keyup', e => {
    const i = keys.indexOf(e.code)
    if (i < 0) return
    lift(i)
  })
  cards.addEventListener('focusout',releaseKeys)
  function resetInput() {
    motion?.cancel()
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
          if (cover || !resume) {
            automatic()
            newRound()
          }
          gsap.ticker.add(frame)
        } else void load()
      } else {
        ++generation
        loading = false
        resetInput()
        // Only a completed departure resets the cover. A cancelled turn keeps the round.
        if (cover) {
          announce.textContent = ''
          if (!blocks()) selectSlot(cover.querySelector<HTMLElement>('[data-slot=Stack]')!)
        }
      }
    },
  }
}
