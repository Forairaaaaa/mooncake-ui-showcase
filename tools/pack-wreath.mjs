// Offline only. Evaluate the artist's keyframes with lottie-web, then keep
// just the cubic paths, colours and round strokes that MooncakeUI needs.
import {chromium} from 'playwright'
import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const source = readFileSync(process.argv[2])
assert.equal(createHash('sha256').update(source).digest('hex'),
  'a1165fd3a2f6aa7cd7067c05b3abb9ec53c0e986b687299d715bb22989cefea8')
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent('<div style="width:700px;height:700px"></div>')
  await page.addScriptTag({path:process.argv[3]})
  const frames = await page.evaluate(animationData=>{
    const player = window.lottie.loadAnimation({
      container:document.querySelector('div'),animationData,renderer:'svg',loop:false,autoplay:false,
    })
    player.setSubframe(true)
    // The original watch crops a 366 x 360 window around the growing wreath.
    const scale = .675
    return Array.from({length:61},(_,i)=>{
      player.goToAndStop(1 + i * 26 / 60,true)
      const paths = []
      for (const path of document.querySelectorAll('svg g path')) {
        const d = path.getAttribute('d')
        if (!d || !d.includes('C') || !path.getClientRects().length) continue
        const m = path.getCTM()
        const width = Math.hypot(m.a,m.b) * scale
        const stroke = path.getAttribute('stroke')
        const color = (stroke || path.getAttribute('fill')).match(/\d+/g).map(Number)
        const pen = stroke ? Math.round(+path.getAttribute('stroke-width') * width * 64) : 0
        if (stroke && !pen) continue
        for (const part of d.split('M').slice(1)) {
          if (!part.includes('C')) continue
          if (/[^Cz0-9e., +\-]/.test(part)) throw Error('Unexpected path')
          const xy = part.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/g).map(Number)
          if (xy.length%6 !== 2) throw Error('Expected a cubic contour')
          for (let j=0;j<xy.length;j+=2) {
            const {x,y} = new DOMPoint(xy[j],xy[j+1]).matrixTransform(m)
            xy[j] = Math.round((184+(x-337)*scale)*64)
            xy[j+1] = Math.round((224+(y-360)*scale)*64)
          }
          paths.push([...color,pen,part.includes('z'),xy])
        }
      }
      return paths
    })
  },JSON.parse(source))
  console.log('Path counts',frames.map(f=>f.length))
  writeFileSync('devices/monica/wreath.json.gz',gzipSync(JSON.stringify(frames),{level:9}))
} finally {
  await browser.close()
}
