import { gsap } from 'gsap'
import { Spring, wander } from './float'
import { reduced } from './preferences'

// Sample the same paper at two scales. Longer fibres run across the sheet,
// so neighbouring rows of print break apart in different places.
function paperFibre(grain: Float32Array, x: number, y: number, w: number, h: number) {
  const left = x - x % w, top = y - y % h
  const t = (x-left)/w, s = (y-top)/h
  const row = (v: number) => {
    const start = (v & 255) * 256
    return (1-t)*grain[start + left] + t*grain[start + ((left+w) & 255)]
  }
  return (1-s)*row(top) + s*row(top+h) - .5
}

function paperTexture() {
  const grain = Float32Array.from({length:256*256}, Math.random)
  const fibres = grain.map((_,i) => {
    const u = i % 256, v = Math.floor(i/256)
    return paperFibre(grain,u,v,64,32) + .55*paperFibre(grain,u,v,32,8)
  })
  return {grain,fibres}
}

// Like the Stopwatch fade, remove individual flecks of ink rather than fading
// the whole letter. Keep their thresholds fixed to the paper as the edge moves.
function stipple(radius: number, colour: string, {grain,fibres}: ReturnType<typeof paperTexture>) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const scale = Math.min(devicePixelRatio, 160 / radius)
  const half = Math.round(radius * scale)
  const size = canvas.width = canvas.height = half * 2
  canvas.style.width = size / scale + 'px'
  context.fillStyle = colour
  context.fillRect(0,0,size,size)
  const frame = context.getImageData(0,0,size,size)
  context.clearRect(0,0,size,size)
  const drift = wander(.89), rise = wander(.95), curl = wander(.75), flutter = wander(.43)

  function draw(dt: number, x: number, y: number, strength: number, dx: number, dy: number, pull: number) {
    if (!strength && !pull) return context.clearRect(0,0,size,size)
    const left = Math.round(x * scale) - half, top = Math.round(y * scale) - half
    canvas.style.transform = `translate(${left/scale}px,${top/scale}px)`
    const ox = .17 * drift(dt), oy = .12 * rise(dt)
    const slope = .28 * curl(dt) - .17
    const height = 1 + 1.4 * (1-strength)
    const flicker = .4 * flutter(dt)
    let alpha = 3
    for (let j = 0; j < size; j++) {
      const row = ((top + j) & 255) * 256
      const v = j / half - 1
      // On fine rules, outlines and pixels the leading streaks lift paper-thin
      // strips of ink. Their lengths follow the sweep without moving the board.
      const streak = Math.abs(v) < .18 ? Math.abs(pull) * Math.max(0,grain[row] - .69) * 2.8 : 0
      for (let i = 0; i < size; i++) {
        const u = i / half - 1
        const index = row + ((left + i) & 255)
        const fibre = fibres[index]
        // Finer patches release sooner, leaving interrupted streaks along a sweep.
        const across = u - ox - fibre * (.29 + .53*dx)
        const along = (v - oy - slope*u - fibre * (.48 + .32*dy)) * height
        const strip = Math.max(0,1 - 1.18*across*across) * Math.max(0,1 - 2.85*along*along)
        const edge = Math.min(1, (1-Math.max(Math.abs(u), Math.abs(v))) * 5)
        const loss = edge * (strength * strip * (.91 + fibre * .88)
          + streak * Math.max(0,1 - 2.1*(u - pull*.24)**2))
        // A second sample changes which flecks lift without reseeding the paper.
        const threshold = grain[index] * (1 + flicker * (grain[index ^ 127] - .5))
        frame.data[alpha] = (loss - threshold) * 2400
        alpha += 4
      }
    }
    context.putImageData(frame,0,0)
  }
  return {canvas, draw}
}

// Keep the original text in flow. Splitting it into boxes would lose kerning
// (especially the Ta pair in Tab5) and could change the title alignment.
function positionLetters(line: HTMLElement) {
  const text = line.firstChild!
  const range = document.createRange()
  // The letters inherit the mark's tilt. Don't bake it into their offsets too.
  const mark = line.closest<HTMLElement>('.profile-mark')?.style
  const pose = mark && {transform:mark.transform, rotate:mark.rotate, scale:mark.scale}
  if (mark) mark.transform = mark.rotate = mark.scale = ''
  const box = line.getBoundingClientRect()
  const padding = parseFloat(getComputedStyle(line).paddingTop)
  const segments = new Intl.Segmenter().segment(text.textContent!)
  let firstTop = 0
  const letters = Array.from(segments, ({segment, index}) => {
    range.setStart(text,index)
    range.setEnd(text,index + segment.length)
    const rect = range.getBoundingClientRect()
    if (!index) firstTop = rect.top
    const letter = document.createElement('i')
    letter.dataset.letter = segment
    letter.style.left = rect.left - box.left + 'px'
    letter.style.top = padding + rect.top - firstTop + 'px'
    return letter
  })
  if (mark) Object.assign(mark,pose)
  line.append(...letters)
  return letters
}

// Each line keeps its own springs so it can settle while the pointer brushes
// the next one. Measure the resting positions only on the first pass.
function brushType() {
  function measure(line: HTMLElement, box: DOMRect) {
    const title = line.matches('h1 span, .display span, .profile span')
    const reach = title ? box.height * .74 : box.width * .2
    const lift = title ? Math.min(6,Math.max(2,box.height * .03)) : Math.min(2.5,box.height * .1)
    const icon = line.closest('.profile-label')?.querySelector('svg')
    const nodes: (HTMLElement | SVGSVGElement)[] = [...line.querySelectorAll<HTMLElement>('i:not(.ink-dust)')]
    if (icon) nodes.unshift(icon)
    const pieces = nodes.map(node => {
      const rect = node.getBoundingClientRect()
      return {node, icon:node === icon, cx:rect.left + rect.width/2, cy:rect.top + rect.height/2, x:new Spring(0), y:new Spring(0)}
    })
    return {pieces, reach, lift, height:box.height}
  }
  const lines = new Map<HTMLElement, ReturnType<typeof measure>>()
  return {
    enter(line: HTMLElement, box: DOMRect) {
      if (!lines.has(line)) lines.set(line,measure(line,box))
    },
    tick(dt: number, active: HTMLElement | null, px: number, py: number, dx: number, dy: number) {
      for (const [line,{pieces,reach,lift,height}] of lines) {
        let moving = false
        for (const {node,icon,cx,cy,x,y} of pieces) {
          // Neighbouring words can overlap. Let the nearer row take more of the pull.
          const d = (cx - px) / reach, v = (cy - py) / height
          const force = active === line ? lift * Math.exp(-d*d - 1.6*v*v) : 0
          // Lift the mark with the whole link, then pull it further as the brush passes over it.
          const rise = icon && active === line ? 2 + force : 0
          const tx = x.advance(dt,force * (.35*d + .45*v + .65*dx),13)
          const ty = y.advance(dt,icon ? -rise : force * (d * (1.25*d - .65*dx) - 1 + .48*dy),15)
          if (tx || ty) moving = true
          const turn = icon ? ` rotate(${ty * 2 + tx * 3}deg)` : ''
          node.style.transform = tx || ty ? `translate(${tx}px,${ty}px)` + turn : ''
        }
        if (!moving && line !== active) lines.delete(line)
      }
    },
    reset() {
      for (const {pieces} of lines.values()) {
        for (const {node} of pieces) node.style.transform = ''
      }
      lines.clear()
    },
  }
}

const helloText = '.project-stream, .bio'

// A sweep can leave a raised title or icon and reach another surface in one
// frame. Let each surface settle on its own springs, sharing the paper texture.
function inkLayer(host: HTMLElement, first: HTMLElement, texture: ReturnType<typeof paperTexture>, done: () => void) {
  const cover = host.id === 'cover'
  const game = cover ? host.querySelector<HTMLElement>('.cover-game') : null
  const letters = cover || first.matches(helloText + ', .portrait, .drawing') ? [] : positionLetters(first)
  const layer = document.createElement('i')
  layer.className = 'ink-dust'
  layer.ariaHidden = 'true'
  host.append(layer)
  let bounds = layer.getBoundingClientRect()
  const width = cover ? host.querySelector<HTMLElement>('.composition')!.clientWidth : host.closest('.spread, .profile')!.clientWidth
  const reach = cover ? width * .078 : Math.min(width * .1, bounds.height)
  const radius = Math.round(Math.max(42, Math.min(148,reach)))
  const colour = getComputedStyle(host).getPropertyValue('--paper').trim() || 'white'
  const brush = stipple(radius,colour,texture)
  layer.append(brush.canvas)
  const type = brushType()
  const x = new Spring(0), y = new Spring(0), slip = new Spring(0), loss = new Spring(0)
  let lines: {node:HTMLElement, box:DOMRect}[] = []
  let band: HTMLElement | null = null
  let px = 0, py = 0, age = 0, depth = 0, card = false

  function releaseType() {
    for (const {node} of lines) {
      delete node.dataset.ink
      node.style.removeProperty('--ink-x')
      node.style.removeProperty('--ink-y')
      node.style.removeProperty('--slip')
      node.style.removeProperty('--pressure')
    }
    lines = []
  }

  function clear() {
    gsap.ticker.remove(tick)
    type.reset()
    for (const letter of letters) letter.remove()
    layer.remove()
    releaseType()
    done()
  }

  function leave() {
    band = null
    // A target crossed between frames has no visible movement to settle.
    if (!age) clear()
  }

  function tick(_time: number, delta: number) {
    if (reduced.matches || layer.closest('[hidden],[inert]')) return clear()
    const dt = Math.min(delta,40) / 1000
    age += dt
    const cx = x.advance(dt,px,13), cy = y.advance(dt,py,11)
    const dx = Math.tanh((px-cx) / (.42*radius)), dy = Math.tanh((py-cy) / (.42*radius))
    // A few displaced slices of the real type lead the eroding edge.
    const drag = slip.advance(dt,band ? dx : 0,16)
    type.tick(dt,band,px,py,dx,dy)
    const playing = game?.dataset.state === 'manual' && game.parentElement === band
    const amount = loss.advance(dt,band && age > .11 ? (playing ? .1 : depth) : 0,band ? 9 : 7.5)
    if (!band && amount < .002 && Math.abs(drag) < .002) return clear()
    for (const {node,box} of lines) {
      node.style.setProperty('--ink-x', cx + .35*(px-cx) - box.left + 'px')
      node.style.setProperty('--ink-y', cy + .35*(py-cy) - box.top + 'px')
      node.style.setProperty('--slip', drag * radius * .23 + 'px')
      node.style.setProperty('--pressure', Math.min(1,Math.abs(drag)*1.8).toString())
    }
    const pull = lines.length || playing ? 0 : drag * (card ? .23 : 1)
    brush.draw(dt,cx-bounds.left,cy-bounds.top,amount,dx,dy,pull)
  }

  function move(next: HTMLElement, event: PointerEvent) {
    px = event.clientX
    py = event.clientY
    if (next === band) return
    const helloCopy = next.matches(helloText)
    const stream = helloCopy || next.matches('.cover-stream')
    if (!age) {
      x.value = px
      y.value = py
    } else if (!band) {
      bounds = layer.getBoundingClientRect()
    }
    releaseType()
    band = next
    const social = next.matches('.profile-label span')
    layer.style.opacity = helloCopy || social ? '.28' : ''
    // Measure both passages against the sheet. The bio's own box is only 1em wide.
    const box = helloCopy ? bounds : next.getBoundingClientRect()
    card = next.matches('[data-slot], .portrait, .drawing')
    if (card) depth = .28
    else if (stream || social) depth = .61
    else if (next.matches('.signature')) depth = .54
    else depth = Math.max(.62, Math.min(.96, .45 + .38 * box.height / radius))
    if (!card && !stream) {
      type.enter(next,box)
      const nodes = next.matches('.overprint') ? [...next.querySelectorAll('span')] : [next]
      lines = nodes.map(node => ({node,box:node.getBoundingClientRect()}))
    }
    if (!age || cover) slip.speed = px < box.left + box.width/2 ? 23 : -23
    for (const {node} of lines) node.dataset.ink = node.textContent!
  }
  gsap.ticker.add(tick)
  return {host, move, clear, leave}
}

export function printInk(main: HTMLElement) {
  const cover = main.querySelector<HTMLElement>('#cover')!
  const sheet = cover.querySelector<HTMLElement>('.composition')!
  const layers = new Map<HTMLElement,ReturnType<typeof inkLayer>>()
  let texture: ReturnType<typeof paperTexture> | undefined
  let active: ReturnType<typeof inkLayer> | undefined
  let scrolledTitle: HTMLElement | null = null
  let px = 0, py = 0

  function leave() {
    active?.leave()
    active = undefined
  }

  function clear() {
    for (const layer of layers.values()) layer.clear()
    scrolledTitle = null
  }

  function move(event: PointerEvent, area: HTMLElement) {
    if (event.pointerType !== 'mouse' || reduced.matches) return
    // WebKit can replay the stationary pointer after a wheel gesture.
    if (scrolledTitle?.contains(area) && event.clientX === px && event.clientY === py) return
    scrolledTitle = null
    const target = event.target as Element
    let next: HTMLElement | null = area
    if (area === sheet) {
      next = target.closest('.cover-controls') ? null
        : target.closest<HTMLElement>('h1 span, .cover-copy > *, .cover-stream, [data-slot]')
    } else if (area.matches('.project-stream')) {
      next = target.closest<HTMLElement>('.drawing') ?? area
    }
    if (!next) return leave()
    px = event.clientX
    py = event.clientY
    let host = event.currentTarget as HTMLElement
    if (area === sheet) host = cover
    else if (next.matches('.drawing')) host = next
    else if (next.matches(helloText)) host = next.closest<HTMLElement>('.spread')!
    if (active?.host !== host) {
      leave()
      active = layers.get(host)
      if (!active) {
        active = inkLayer(host,next,texture ??= paperTexture(),()=>{
          layers.delete(host)
          if (active?.host === host) active = undefined
        })
        layers.set(host, active)
      }
    }
    active.move(next,event)
  }
  for (const area of main.querySelectorAll<HTMLElement>('.composition, .display > span, .signature, .profile-label span, .portrait, .project-stream, .bio')) {
    const hit = area.closest<HTMLElement>('.social,.byline') ?? area
    hit.addEventListener('pointermove', event => move(event,area))
    hit.addEventListener('pointerleave',leave)
  }
  main.addEventListener('scroll', event => {
    if (active && active.host !== cover && (event.target as Element).contains(active.host)) {
      scrolledTitle = active.host
      leave()
    }
  },true)
  window.addEventListener('blur',clear)
  window.addEventListener('resize',clear)
  reduced.addEventListener('change',clear)
  document.addEventListener('visibilitychange',clear)
}
