import {
  layoutNextRichInlineLineRange, materializeRichInlineLineRange, prepareRichInline,
  type RichInlineCursor,
} from '@chenglou/pretext/rich-inline'
import { gsap } from 'gsap'
import { Spring } from './float'
import { paperBrush, type PrintedPiece } from './paper-brush'
import { reduced } from './preferences'

// Desktop art direction, in hundredths of the sheet width. The first drawings
// sit around the profile. Further down, each drawing travels with its paragraph
// as the length of the preceding copy changes.
const drawings: Record<string, {column:number, x:number, width:number, top?:number}> = {
  'Chappie-Core': {column:0, x:1.4, width:10.9, top:13.9},
  Monica: {column:1, x:45, width:12, top:12.2},
  Rachel: {column:2, x:64.7, width:14.2, top:26},
  Phoebe: {column:3, x:86.3, width:8.7, top:22.7},
  Rebecca: {column:0, x:3.6, width:13.1, top:36.8},
  Regina: {column:1, x:29.4, width:14.1, top:36.85},
  'E-pico': {column:2, x:48.7, width:8.85, top:29.2},
  'Chappie-II': {column:3, x:85.8, width:8.3, top:37.5},
  'A-Pocket': {column:0, x:14.2, width:12.5},
  'Peak-T2': {column:1, x:30.25, width:8.6},
  'E-LCD2': {column:3, x:86.9, width:8.7},
  Lucy: {column:0, x:4.5, width:9.75},
  Ruby: {column:2, x:47.45, width:30.1},
  RidgeDash: {column:0, x:29.4, width:16.6},
}

interface Obstacle {
  x: number
  y: number
  w: number
  h: number
  drawing?: boolean
}

export async function helloStream(page: HTMLElement) {
  await document.fonts.ready
  const sheet = page.querySelector<HTMLElement>('.spread')!
  const bio = sheet.querySelector<HTMLElement>('.bio')!
  const font = '100px ' + getComputedStyle(bio).fontFamily
  function prepare(node: HTMLElement) {
    const runs = Array.from(node.childNodes, part => ({
      text:part.textContent!, font:part instanceof HTMLElement ? 'italic 700 ' + font : font,
      break:part instanceof HTMLElement ? 'never' as const : 'normal' as const,
    }))
    return {node, runs, text:prepareRichInline(runs), source:node.textContent!}
  }
  const intro = prepare(bio)
  const projects = Array.from(sheet.querySelectorAll<HTMLElement>('[data-project]'), item => ({
    name:item.dataset.project!, image:item.querySelector('img')!, copy:prepare(item.querySelector('p')!),
  }))
  const brush = paperBrush()
  let lines: PrintedPiece[] = []
  let em = 1, origin = 0

  function typeset() {
    const css = getComputedStyle(bio)
    const unit = sheet.clientWidth / 100
    em = parseFloat(css.fontSize)
    origin = sheet.offsetTop
    const size = em / unit
    const leading = parseFloat(css.lineHeight) / unit
    const columns = size < .98 ? 4 : size < 2.7 ? 2 : 1
    const trim = Math.min(94.4,100 - 34/unit)
    lines = []
    // Each line uses the wider free interval beside the portrait, a link,
    // a plate or the end of an earlier passage.
    const spread = sheet.getBoundingClientRect()
    const obstacles: Obstacle[] = Array.from(sheet.querySelectorAll<HTMLElement>('.display span, .profile > *'), el => {
      const r = el.getBoundingClientRect()
      // Reserve the printed word or icon, independent of the larger hit area.
      const h = el.querySelector<HTMLElement>('.profile-mark')?.offsetHeight ?? r.height
      const pad = el.closest('.display') ? h*.135 : 0
      return {x:(r.x-spread.x)/unit, y:(r.y+pad-spread.y)/unit, w:r.width/unit, h:(h-2*pad)/unit}
    })
    // Reserve the note beside the portrait using its resting position.
    const portrait = sheet.querySelector<HTMLElement>('.portrait')!
    const note = portrait.querySelector<HTMLElement>('.portrait-note')!
    obstacles.push({
      x:(portrait.offsetLeft+note.offsetLeft)/unit, y:(portrait.offsetTop+note.offsetTop)/unit,
      w:note.offsetWidth/unit, h:note.offsetHeight/unit,
    })
    const profileEnd = Math.max(...obstacles.map(box=>box.y+box.h))
    let end = profileEnd
    function plate(image: HTMLImageElement, x:number, y:number, w:number) {
      const h = w * Number(image.getAttribute('height')) / Number(image.getAttribute('width'))
      image.closest<HTMLElement>('.drawing')!.style.cssText = `left:${x}%;top:${y}cqw;width:${w}%`
      obstacles.push({x,y,w,h,drawing:true})
      end = Math.max(end,y+h)
      return y+h
    }
    // Adjacent columns share an edge. Move it gently with the depth of the
    // page to vary the measure without leaving gaps between passages.
    function margins(column:number, y:number) {
      const bend = Math.sin(y/size*.34)
      if (columns === 1) return [4.5+2*bend,trim+1.6*bend]
      const lower = Math.min(1,Math.max(0,(y-47.4)/5.3))
      const edges = columns === 4
        ? [2.9+1.2*bend, 29+1.8*Math.sin(y*.19),
           51+2.3*Math.sin(Math.min(y,44)*.21)*(1-lower)-3.45*lower, 74+3.2*Math.sin(y*.18-2.4)*(1-lower)+3.6*lower, trim-1+bend]
        : [3.5+1.6*bend, 49+3.3*Math.sin(y*.08), trim-1+bend]
      return [edges[column] + (column ? 1.37*size : 0), edges[column+1] - (column+1 < columns ? 1.37*size : 0)]
    }

    function passage({node,runs,text,source}:ReturnType<typeof prepare>, column:number, top:number) {
      const content = document.createDocumentFragment()
      let start: RichInlineCursor | undefined
      let y = top, previous = 0, offset = 0
      while (start?.itemIndex !== runs.length) {
        let [a,b] = margins(column,y)
        let align = .5
        for (const box of obstacles) {
          if (y + leading + size*.38 <= box.y || y >= box.y+box.h+size*.38) continue
          const space = size * (box.drawing ? 1.28 : 1.5)
          if (box.x >= b+space || box.x+box.w <= a-space) continue
          if (box.x - a > b - box.x - box.w) {
            b = box.x - space
            align = .84
          } else {
            a = box.x + box.w + space
            align = .12
          }
        }
        const width = (b-a)/size
        if (width < 3.2 && y < end+leading) { y += leading; continue }
        let range = layoutNextRichInlineLineRange(text,Math.max(2,width)*100,start)
        if (!range) break
        if ((range.end.graphemeIndex || range.width > width*100) && y < end+leading) { y += leading; continue }
        const tail = Math.min(6,width*.45)*100
        const next = layoutNextRichInlineLineRange(text,tail,range.end)
        if (next?.end.itemIndex === runs.length && range.width > tail) {
          range = layoutNextRichInlineLineRange(text,range.width-tail+next.width,start)!
        }
        const row = document.createElement('span')
        row.className = 'stream-line'
        const line = materializeRichInlineLineRange(text,range)
        for (const part of line.fragments) {
          if (part.gapBefore) row.append(' ')
          if (runs[part.itemIndex].font === font) row.append(part.text)
          else {
            const accent = document.createElement('em')
            accent.textContent = part.text
            row.append(accent)
          }
        }
        const w = line.width * size / 100
        const rag = align === .5 ? .4 + .36*Math.sin(y/size*.46+column*2) : align
        let x = a + (b-a-w) * (start ? rag : .54)
        if (start && line.end.itemIndex === runs.length) {
          // Keep a short last line on the same side of the picture.
          x = Math.min(b-w,Math.max(a,previous))
        }
        previous = x
        row.style.cssText = `left:${x}%;top:${y}cqw`
        // A wrap at a hyphen keeps the original word intact for readers.
        if (source[offset] === ' ') {
          content.append(' ')
          offset++
        }
        offset += row.textContent.length
        content.append(row)
        end = Math.max(y + leading, end)
        lines.push({node:row, left:x/size, edge:(x+w)/size, y:(y+leading/2)/size,
          push:new Spring(0), turn:new Spring(0)})
        start = line.end
        y += leading
      }
      node.replaceChildren(content)
      return y + .48*size
    }

    if (columns === 4) {
      const starts = [8,8.5,18.3,18.6]
      const feet = [0,0,0,0]
      for (const {name,image} of projects) {
        const {top,x,width,column} = drawings[name]
        if (top != null) feet[column] = plate(image,x,top,width)
      }
      for (const {name,copy,image} of projects) {
        const {column,x,width,top} = drawings[name]
        if (name === 'RidgeDash') {
          // Start the caption between the two software windows, just after Lucy.
          plate(image,x,Math.max(starts[1],starts[column]-leading*4),width)
        } else if (top == null && name !== 'Ruby') {
          starts[column] = Math.max(starts[column],feet[column]+size*.55)
          feet[column] = plate(image,x,starts[column]+leading*1.9,width)
        }
        starts[column] = passage(copy,column,starts[column])
        if (name === 'Ruby') plate(image,x,starts[column]+size*.38,width)
        if (name === 'Chappie-Core') starts[column] = passage(intro,column,Math.max(24,starts[column]))
      }
    } else {
      const single = columns === 1
      const first = passage(intro,columns-1,size > 5 ? profileEnd+size : single ? 27 : 24)
      const starts = single ? [first] : [profileEnd+size,first]
      const bottoms = [0,0]
      for (const [i,{name,image,copy}] of projects.entries()) {
        const column = single ? 0 : (i+1)%2
        const besideRuby = name === 'RidgeDash' && !single
        const top = besideRuby ? Math.max(starts[column],bottoms[column]+size*.65) : starts[column]
        if (single && !i && size < 5) {
          const w = Math.min(40,trim-48)
          bottoms[column] = plate(image,trim-w,top+.36*size,w)
          starts[column] = passage(copy,column,profileEnd+size)
          continue
        }
        // A tall facing column leaves space for the software windows to
        // span their column below the text, alongside Ruby's full drawing.
        const linesBehind = single ? 0 : (starts[1]-top)/leading
        const wideWindow = (name === 'Lucy' && linesBehind > 5) || (name === 'RidgeDash' && linesBehind > 10)
        if (name === 'Ruby' || wideWindow) {
          const y = Math.max(passage(copy,column,top),bottoms[column])+size*.62
          const [a,b] = margins(column,y)
          bottoms[column] = plate(image,a+.06*(b-a),y,(b-a)*.9)
          starts[column] = bottoms[column]+size
          continue
        }
        const y = besideRuby ? top+size*.5 : Math.max(top+leading*(i%3+1),bottoms[column]+leading*1.6)
        const [a,b] = margins(column,y)
        const fraction = Math.max(i < 4 ? .4 : .31,drawings[name].width/29)
        // Leave room for whole words at large text sizes.
        const w = Math.min((b-a)*fraction, Math.max((b-a)*.25, b-a-9.5*size))
        const side = single ? i%2 === 0 : Math.floor(i/columns)%2 === column
        const x = side ? b-w-.5*size : a+.5*size
        bottoms[column] = plate(image,x,y,w)
        starts[column] = passage(copy,column,top)
      }
    }
    sheet.style.height = (end+size*6)*unit + 'px'
  }

  let moving = false
  const leave = brush.leave
  page.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || reduced.matches || e.buttons) return leave()
    brush.point((e.clientX-sheet.offsetLeft)/em,(e.clientY+page.scrollTop-origin)/em)
    if (!moving) {
      moving = true
      gsap.ticker.add(tick)
    }
  })
  page.addEventListener('pointerleave',leave)
  page.addEventListener('scroll',leave)
  window.addEventListener('blur',leave)

  function tick(_time: number, delta: number) {
    const dt = Math.min(delta,40) / 1000
    if (reduced.matches) return stop()
    brush.advance(dt)
    moving = false
    for (const line of lines) {
      const {dx,angle} = brush.bend(line,dt)
      if (Math.abs(dx) < .001 && Math.abs(angle) < .0001) {
        if (line.node.style.transform) line.node.style.transform = ''
        continue
      }
      // Leave the drawn contours clear even when a sweep pulls the type left.
      line.node.style.transform = `translateX(${.84*Math.tanh(dx)}em) rotate(${angle}rad)`
      moving = true
    }
    if (!moving) gsap.ticker.remove(tick)
  }

  function stop() {
    gsap.ticker.remove(tick)
    moving = false
    leave()
    for (const part of lines) {
      part.node.style.transform = ''
      part.push = new Spring(0)
      part.turn = new Spring(0)
    }
  }
  let metrics = ''
  function layout() {
    if (page.hidden || !sheet.offsetWidth) return stop()
    const css = getComputedStyle(bio)
    const next = [sheet.clientWidth,sheet.offsetTop,css.fontSize,css.fontFamily].join('/')
    if (next === metrics) return
    metrics = next
    stop()
    typeset()
  }
  sheet.dataset.flow = ''
  let frame = 0
  const resize = new ResizeObserver(() => {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(layout)
  })
  layout()
  resize.observe(page)
  resize.observe(bio)
  document.fonts.addEventListener('loadingdone',layout)
  reduced.addEventListener('change',stop)
  document.addEventListener('visibilitychange',stop)
}
