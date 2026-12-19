import { chromium, webkit } from '@playwright/test'

const origin = 'http://127.0.0.1:4321/mooncake-ui-showcase/'
const quick = [200,190,180,170,160]
const inertia = [...quick,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]

async function sample(page, deltas) {
  await page.goto(origin)
  await page.waitForSelector('.deck[data-state=ready]')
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
    for (let i = 0; i < deltas.length || !painted; ++i) {
      if (now() > 6000) throw Error('Chapter or device failed to settle')
      if (i < deltas.length) {
        const deltaY = deltas[i]
        total += deltaY
        if (total >= .8 * innerHeight) saturated ??= now()
        document.body.dispatchEvent(new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
      }
      frames.push(await next())
    }
    observer.disconnect()
    if (!unlocked || changes.length < 2) throw Error('Missing timing samples')
    const gaps = frames.slice(1).map((t,i) => t-frames[i]).sort((a,b)=>a-b)
    const median = gaps[Math.floor(gaps.length/2)]
    const ms = n => Math.round(n * 10) / 10
    return {
      firstChange:ms(changes[0]-initial), firstGap:ms(changes[1]-changes[0]),
      usable:ms(unlocked-initial), afterFullInput:saturated == null ? null : ms(unlocked-saturated),
      devicePaint:ms(painted-initial), countWrites:writes,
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
