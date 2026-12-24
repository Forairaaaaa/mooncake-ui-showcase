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

// Like the Stopwatch fade, remove individual flecks of ink rather than fading
// the whole letter. Keep their thresholds fixed to the paper as the edge moves.
function stipple(radius: number) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  const scale = Math.min(devicePixelRatio, 160 / radius)
  const half = Math.round(radius * scale)
  const size = canvas.width = canvas.height = half * 2
  canvas.style.width = size / scale + 'px'
  let frame: ImageData
  // Only the alpha changes while the brush moves. Reuse the same fibres and
  // take the paper colour from the current spread, including its tinted pages.
  let paper = ''
  function setPaper(colour: string) {
    if (colour === paper) return
    paper = colour
    context.fillStyle = colour
    context.fillRect(0,0,size,size)
    frame = context.getImageData(0,0,size,size)
  }
  const grain = Float32Array.from({length:256*256}, Math.random)
  const fibres = grain.map((_,i) => {
    const u = i % 256, v = Math.floor(i/256)
    return paperFibre(grain,u,v,64,32) + .55*paperFibre(grain,u,v,32,8)
  })
  const drift = wander(.89), rise = wander(.95), curl = wander(.75), flutter = wander(.43)

  function draw(dt: number, x: number, y: number, strength: number, dx: number, dy: number, pull: number) {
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
  return {canvas, draw, setPaper, reset: () => context.clearRect(0,0,size,size)}
}

// Keep the original text in flow. Splitting it into boxes would lose kerning
// (especially the Ta pair in Tab5) and could change the title alignment.
function positionLetters(line: HTMLElement) {
  const text = line.firstChild!
  const range = document.createRange()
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

export function printInk(main: HTMLElement) {
  const cover = main.querySelector<HTMLElement>('#cover')!
  const sheet = cover.querySelector<HTMLElement>('.composition')!
  const layer = document.createElement('i')
  layer.className = 'ink-dust'
  layer.ariaHidden = 'true'
  const game = sheet.querySelector<HTMLElement>('.cover-game')!
  const type = brushType()
  let letters: HTMLElement[] = []
  const x = new Spring(0), y = new Spring(0), slip = new Spring(0), loss = new Spring(0)
  let brush: ReturnType<typeof stipple> | undefined
  let lines: {node:HTMLElement, box:DOMRect}[] = []
  let band: HTMLElement | null = null
  let scrolledTitle: HTMLElement | null = null
  let bounds: DOMRect, radius = 0, px = 0, py = 0, age = 0, depth = 0, card = false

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
    letters = []
    layer.remove()
    releaseType()
    band = null
    loss.value = loss.speed = slip.value = slip.speed = 0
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
    const playing = game.dataset.state === 'manual' && game.parentElement === band
    const amount = loss.advance(dt,band && age > .11 ? (playing ? .1 : depth) : 0,band ? 9 : 7.5)
    if (!band && amount < .002 && Math.abs(drag) < .002) return clear()
    for (const {node,box} of lines) {
      node.style.setProperty('--ink-x', cx + .35*(px-cx) - box.left + 'px')
      node.style.setProperty('--ink-y', cy + .35*(py-cy) - box.top + 'px')
      node.style.setProperty('--slip', drag * radius * .23 + 'px')
      node.style.setProperty('--pressure', Math.min(1,Math.abs(drag)*1.8).toString())
    }
    const pull = lines.length || playing ? 0 : drag * (card ? .23 : 1)
    brush!.draw(dt,cx-bounds.left,cy-bounds.top,amount,dx,dy,pull)
  }

  function enter(next: HTMLElement, host: HTMLElement) {
    // Keep the chapter effect inside the word, underneath devices and the
    // Stopwatch mask. On the cover it spans the full height of the column.
    const stream = next.matches('.cover-stream, .project-stream, .bio')
    if (layer.parentElement !== host) {
      clear()
      if (!stream && host !== cover && !host.matches('.portrait, .drawing')) letters = positionLetters(next)
      host.append(layer)
      bounds = layer.getBoundingClientRect()
      const width = host === cover ? sheet.clientWidth : host.closest('.spread, .profile')!.clientWidth
      const reach = host === cover ? width * .078 : Math.min(width * .1, bounds.height)
      const r = Math.round(Math.max(42, Math.min(148,reach)))
      if (!brush || radius !== r) {
        radius = r
        brush = stipple(radius)
        layer.replaceChildren(brush.canvas)
      }
      const colour = getComputedStyle(host).getPropertyValue('--paper').trim() || 'white'
      brush.setPaper(colour)
      brush.reset()
      x.value = px
      y.value = py
      x.speed = y.speed = age = 0
    }
    releaseType()
    band = next
    // Keep the fine project type legible even in the strongest part of a sweep.
    layer.style.opacity = next.matches('.project-stream') ? '.28' : ''
    const box = next.getBoundingClientRect()
    card = next.matches('[data-slot], .portrait, .drawing')
    if (card) {
      depth = .28
    } else if (stream) {
      depth = .61
    } else {
      type.enter(next,box)
      const nodes = next.matches('.overprint') ? [...next.querySelectorAll('span')] : [next]
      lines = nodes.map(node => ({node,box:node.getBoundingClientRect()}))
      depth = Math.max(.62, Math.min(.96, .45 + .38 * box.height / radius))
      // Keep the smaller italic labels legible under the brush.
      if (next.matches('.profile a span')) depth = .36
      if (next.matches('.signature')) depth = .54
    }
    slip.speed = px < box.left + box.width/2 ? 23 : -23
    for (const {node} of lines) node.dataset.ink = node.textContent!
    gsap.ticker.add(tick)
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
    if (!next) { band = null; return }
    px = event.clientX
    py = event.clientY
    if (next === band) return
    if (area === sheet) enter(next,cover)
    else if (next.matches('.drawing')) enter(next,next)
    else if (next.matches('.project-stream, .bio')) enter(next,next.closest<HTMLElement>('.spread')!)
    else enter(next,event.currentTarget as HTMLElement)
  }
  for (const area of main.querySelectorAll<HTMLElement>('.composition, .display > span, .signature, .profile-label span, .portrait, .project-stream, .bio')) {
    const hit = area.closest<HTMLElement>('.social,.byline') ?? area
    hit.addEventListener('pointermove', event => move(event,area))
    hit.addEventListener('pointerleave', () => { band = scrolledTitle = null })
  }
  main.addEventListener('scroll', event => {
    if (layer.parentElement !== cover && (event.target as Element).contains(layer)) {
      scrolledTitle = layer.parentElement
      band = null
    }
  },true)
  window.addEventListener('blur',clear)
  window.addEventListener('resize',() => { clear(); brush = undefined })
  reduced.addEventListener('change',clear)
  document.addEventListener('visibilitychange',clear)
}
