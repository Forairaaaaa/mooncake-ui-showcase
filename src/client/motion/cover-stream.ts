import {
  layoutNextRichInlineLineRange, materializeRichInlineLineRange, prepareRichInline,
  type RichInlineCursor,
} from '@chenglou/pretext/rich-inline'
import { gsap } from 'gsap'
import { Spring, wander } from './float'
import { reduced } from './preferences'

interface Piece {
  node: HTMLElement | SVGSVGElement
  y: number
  edge: number
  height: number
  clearance?: number
  alongside?: Piece
  push: Spring
  turn: Spring
  dx: number
}

// Each part of the page changes direction in its own time. A quadratic spline
// blends adjacent samples so a line and the illustration beside it move together.
function paperFlow() {
  const travel = wander(4.5)
  const points = Array.from({length:9}, () => ({
    sway:wander(1.4 + Math.random()*1.8), eddy:wander(.85 + Math.random()*.65),
    rise:wander(2 + Math.random()*1.5), x:0, y:0,
  }))
  let offset = 0
  return {
    advance(dt: number) {
      offset = 1 + .6 * travel(dt)
      for (const p of points) {
        p.x = 1.06 * p.sway(dt) + .2 * p.eddy(dt)
        p.y = .16 * p.rise(dt)
      }
    },
    at(fraction: number) {
      const position = offset + 5 * Math.min(1, Math.max(0,fraction))
      const i = Math.floor(position), t = position - i
      const a = points[i], b = points[i+1], c = points[i+2]
      const left = .5 * (1-t)**2, right = .5 * t**2
      return {
        x: left*a.x + (1-left-right)*b.x + right*c.x,
        y: left*a.y + (1-left-right)*b.y + right*c.y,
        slope: (1-t)*(b.x-a.x) + t*(c.x-b.x),
      }
    },
  }
}

export async function coverStream(strip: HTMLElement) {
  await document.fonts.ready
  // Measure at 100px so we can lay the same copy out in em at any viewport size.
  const font = '100px ' + getComputedStyle(strip).fontFamily
  const emphasis = 'italic 700 ' + font
  const accents = /(bottom edge|three springs|whole circle|A new sleeve|edge-on|a little crescent|twelve o’clock|A short arc|two bright dots)/
  function paragraph(body: string) {
    const runs = body.split(accents).map((text,i) => i % 2
      ? {text, font:emphasis, break:'never' as const}
      : {text, font})
    return {text:prepareRichInline(runs), runs}
  }
  const stories = Array.from(strip.querySelectorAll<HTMLElement>('[data-source]'), entry => {
    const chapter = document.getElementById(entry.dataset.source!)!
    const player = chapter.dataset.demo === 'ipod'
    // Take the stopwatch excerpt from “Around the rim”, excluding the image credit.
    const selector = player ? 'article > p' : 'article > h3 ~ p:not(:has(> em:only-child))'
    const copy = Array.from(chapter.querySelectorAll(selector), p => paragraph(p.textContent!))
    if (player) copy.unshift(paragraph(entry.textContent!))
    return {player,copy}
  })
  const ipod = strip.querySelector<SVGSVGElement>('.ipod-outline')!
  const stopwatch = strip.querySelector<SVGSVGElement>('.stopwatch-outline')!
  const flow = paperFlow()
  let pieces: Piece[] = []
  let em = 1, pageHeight = 1
  let cursor: {x:number, y:number, trail:Spring} | undefined
  function leave() { cursor = undefined }
  strip.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches) return
    const y = event.offsetY / em
    cursor = {x:event.offsetX / em, y, trail:cursor?.trail ?? new Spring(y)}
  })
  strip.addEventListener('pointerleave', leave)
  window.addEventListener('blur', leave)

  // Reserve the real panel proportions and a gutter for motion on either side.
  // Pretext only runs when the layout changes, never on pointer movement.
  function typeset(width: number, height: number) {
    const css = getComputedStyle(strip)
    em = parseFloat(css.fontSize)
    const leading = parseFloat(css.lineHeight) / em
    const w = width / em, h = height / em
    pageHeight = h
    const lines: Piece[] = [], plates: Piece[] = []
    let y = -leading / 2
    for (const {player,copy} of stories) {
      const node = player ? ipod : stopwatch
      const {width:panelWidth, height:panelHeight} = node.viewBox.baseVal
      const plateHeight = Math.min(w * (player ? .425 : .32), h * .21)
      const plateWidth = plateHeight * panelWidth / panelHeight
      const left = player ? w * .07 : w * .73 - plateWidth
      const top = Math.min(y + leading * (player ? 5 : 4), h - plateHeight - 1)
      const plate = {node, y:top + plateHeight/2, edge:left + plateWidth, height:plateHeight, clearance:left - .24,
        push:new Spring(0), turn:new Spring(0), dx:0}
      node.style.cssText = `left:${left}em; top:${top}em; width:${plateWidth}em; height:${plateHeight}em`
      plates.push(plate)

      for (const {text,runs} of copy) {
        // Leave room for the stopwatch and its opening paragraphs.
        if (y > h || (player && y > Math.max(h * .48, h - 26))) break
        const count = runs.length
        let start: RichInlineCursor | undefined
        while (y < h + leading) {
          const wraps = y > top - leading && y < top + plateHeight + leading
          const t = 2 * y/h - 1
          const margin = w * (.685 + t * (.1 - .08*t*t))
          const right = wraps ? (player ? w * .72 : left - 1.25) : margin
          const inset = !start || runs[start.itemIndex]?.font === emphasis
          const from = wraps ? (player ? plate.edge + 1.25 : .9) : inset ? 1.2 : -3.5
          if (wraps && player && right - from < 4.5) {
            y = top + plateHeight + leading
            continue
          }
          // On short screens let long words bleed left instead of splitting beside the dial.
          const measure = Math.max(wraps && !player ? 7 : 4.5, right - from)
          let range = layoutNextRichInlineLineRange(text, measure * 100, start)
          if (!range) break
          // Keep the last few words visible beyond the left trim.
          const tail = Math.min(9, measure / 2) * 100
          const next = layoutNextRichInlineLineRange(text, tail, range.end)
          const balance = !wraps && next?.end.itemIndex === count && range.width > tail
          if (balance) range = layoutNextRichInlineLineRange(text, range.width - tail + next.width, start)!
          const line = materializeRichInlineLineRange(text, range)
          const row = document.createElement('div')
          row.style.top = (y - leading/2) + 'em'
          for (const fragment of line.fragments) {
            if (fragment.gapBefore) row.append(' ')
            if (runs[fragment.itemIndex].font === font) row.append(fragment.text)
            else {
              const accent = document.createElement('i')
              accent.textContent = fragment.text
              row.append(accent)
            }
          }
          const last = line.end.itemIndex === count
          const unused = Math.max(0, measure - line.width / 100)
          const rag = Math.min(right * .65, unused * (last || (wraps && player) ? 1 : balance ? .75 : .28))
          lines.push({node:row, edge:right - rag, y, height:0, alongside:wraps ? plate : undefined,
            push:new Spring(0), turn:new Spring(0), dx:0})
          start = line.end
          y += leading
        }
        y += leading * 1.25
      }
    }
    pieces = [...plates,...lines]
    strip.replaceChildren(...pieces.map(piece => piece.node))
  }

  function tick(_now: number, delta: number) {
    // The media query can change before its change event reaches the ticker.
    if (reduced.matches) return sync()
    const dt = Math.min(delta, 40) / 1000
    flow.advance(dt)
    const pull = cursor ? Math.tanh((cursor.y - cursor.trail.advance(dt, cursor.y, 12)) / 4) : 0
    for (const part of pieces) {
      const {node,edge,y,height,clearance,alongside,push,turn} = part
      const current = flow.at(y / pageHeight)
      const d = cursor ? (y - cursor.y) / (4.4 + height*.35) : 0
      const near = cursor ? Math.max(0, Math.min(1, 1 - (cursor.x - edge) / 5, .42 + cursor.x / edge)) : 0
      const force = .44 * near * Math.exp(-d*d)
      let dx = current.x + push.advance(dt, force * (3.4*d*d - 3 - 4.6*pull*d), cursor ? 13 : 9)
      // Ease into the trim instead of clipping the wheel when a sweep pulls left.
      if (clearance && dx < 0) {
        dx = clearance * Math.tanh(dx / clearance)
      }
      // The type in a narrow gutter shares the plate's travel, but can still flex.
      part.dx = alongside ? .64 * alongside.dx + .36 * dx : dx
      const tilt = height ? -.02 * current.slope : 0
      const angle = tilt + turn.advance(dt, force * (d*.046 + pull*.032), 12)
      const x = height ? part.dx : edge + part.dx
      node.style.transform = (height ? '' : 'translateX(-100%) ') +
        `translate(${x}em,${current.y}em) rotate(${angle}rad)`
    }
  }

  function sync() {
    gsap.ticker.remove(tick)
    leave()
    if (document.hidden || !pieces.length) return
    if (reduced.matches) {
      for (const part of pieces) {
        part.push = new Spring(0)
        part.turn = new Spring(0)
        part.node.style.transform = part.height ? '' : `translateX(-100%) translateX(${part.edge}em)`
      }
    } else {
      tick(0,0)
      gsap.ticker.add(tick)
    }
  }

  new ResizeObserver(([{contentRect:{width,height}}]) => {
    if (width && height) typeset(width,height)
    else pieces = []
    sync()
  }).observe(strip)
  reduced.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
}
