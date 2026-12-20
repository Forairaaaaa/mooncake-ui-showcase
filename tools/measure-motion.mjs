import { chromium, webkit } from '@playwright/test'
import { origin, ready } from './measure-config.mjs'

const quick = [200,190,180,170,160]
const inertia = [...quick,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]

async function sample(page, deltas) {
  await page.goto(origin)
  await page.waitForSelector(ready.cover)
  await page.evaluate(() => document.fonts.ready)
  return page.evaluate(async deltas => {
    const next = () => new Promise(resolve => requestAnimationFrame(resolve))
    const root = document.documentElement
    const page = document.querySelector('#tab5')
    const device = page.querySelector('.device')
    const count = document.querySelector('.count')
    const frames = [], changes = []
    let writes = 0, radius = '', unlocked, painted, saturated, total = 0
    const start = await next()
    const now = () => performance.now() - start
    const observer = new MutationObserver(records => {
      const time = now()
      for (const change of records) if (change.target === count) writes++
      const clip = page.style.clipPath
      if (clip && !clip.startsWith('circle(0px') && clip !== radius) {
        changes.push(time)
        radius = clip
      }
      if (!root.hasAttribute('data-busy') && location.hash === '#tab5') unlocked ??= time
      if (device.hasAttribute('data-ready')) painted ??= time
    })
    observer.observe(root,{attributes:true,childList:true,subtree:true,
      attributeFilter:['style','data-busy','data-ready']})
    const initial = now()
    // Reading unlocks at chapter arrival. Keep sampling until the settled
    // case starts its screen, or the short preview stops moving without booting.
    for (let i = 0; ; ++i) {
      if (now() > 6000) throw Error('Chapter or device failed to settle')
      if (i >= deltas.length && (saturated == null
        ? changes.length > 1 && now() - changes.at(-1) > 120
        : unlocked != null && painted != null)) break
      if (i < deltas.length) {
        const deltaY = deltas[i]
        total += deltaY
        if (total >= .8 * innerHeight) saturated ??= now()
        document.body.dispatchEvent(new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
      }
      frames.push(await next())
    }
    observer.disconnect()
    if (changes.length < 2) throw Error('Missing timing samples')
    if (saturated == null && (document.querySelector('main').dataset.navigation !== 'preview' ||
        !page.style.clipPath || location.hash || painted != null || unlocked != null)) {
      throw Error('A small preview failed to hold')
    }
    if (saturated != null && !unlocked) throw Error('The chapter did not become interactive')
    if (painted < unlocked) throw Error('The screen started during the turn')
    const intervals = frames.slice(1).map((t,i) => t-frames[i])
    const gaps = [...intervals].sort((a,b)=>a-b)
    const before = intervals.filter((_,i) => unlocked == null || frames[i+1]-start <= unlocked)
    const after = intervals.filter((_,i) => unlocked != null && frames[i]-start >= unlocked)
    const median = gaps[Math.floor(gaps.length/2)]
    const ms = n => Math.round(n * 10) / 10
    return {
      firstChange:ms(changes[0]-initial), firstGap:ms(changes[1]-changes[0]),
      preview: saturated == null, usable:unlocked == null ? null : ms(unlocked-initial),
      afterFullInput:saturated == null ? null : ms(unlocked-saturated),
      devicePaint:painted == null ? null : ms(painted-initial), countWrites:writes,
      worstBeforeArrival:before.length ? ms(Math.max(...before)) : null,
      worstAfterArrival:after.length ? ms(Math.max(...after)) : null,
      median:ms(median), p95:ms(gaps[Math.ceil(gaps.length*.95)-1]), worst:ms(gaps.at(-1)),
      longFrames:gaps.filter(gap=>gap > 1.5*median).length
    }
  },deltas)
}

for (const engine of [chromium,webkit]) {
  const browser = await engine.launch()
  try {
    for (const [name,deltas] of Object.entries({step:[100],quick,inertia})) {
      const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:2})
      const result = await sample(page,deltas)
      console.log(engine.name(),name,JSON.stringify(result))
      await page.close()
    }
  } finally {
    await browser.close()
  }
}
