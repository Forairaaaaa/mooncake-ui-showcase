import { chromium, webkit } from '@playwright/test'

const origin = 'http://127.0.0.1:4321/mooncake-ui-showcase/'
for (const engine of [chromium, webkit]) {
  const browser = await engine.launch()
  try {
    for (const chapter of ['cover', 'tab5']) {
      const samples = []
      for (let i = 0; i < 5; i++) {
        const page = await browser.newPage({viewport:{width:1920,height:1080}})
        await page.addInitScript(() => {
          if (window !== window.top) return
          const observer = new MutationObserver(() => {
            const target = location.hash === '#tab5' ? '.device[data-ready]' : '.deck[data-state=ready]'
            if (document.querySelector(target)) {
              performance.mark('interactive-frame')
              observer.disconnect()
            }
          })
          observer.observe(document, {subtree:true, attributes:true, attributeFilter:['data-state','data-ready']})
        })
        await page.goto(origin + '#' + chapter)
        await page.waitForFunction(() => performance.getEntriesByName('interactive-frame').length)
        await page.evaluate(() => document.fonts.ready)
        await page.waitForTimeout(300)
        samples.push(await page.evaluate(() => {
          const frame = document.querySelector('iframe')
          const entries = [window, frame?.contentWindow].filter(Boolean).flatMap(w => [
            ...w.performance.getEntriesByType('navigation'),
            ...w.performance.getEntriesByType('resource').filter(r => r.initiatorType !== 'iframe')
          ])
          return {
            firstContentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
            runtimeReadyMs: performance.getEntriesByName('interactive-frame')[0].startTime,
            transferBytes: entries.reduce((sum, r)=>sum+r.transferSize,0),
            wasmEncodedBytes: entries.find(r=>r.name.includes('.wasm'))?.encodedBodySize
          }
        }))
        await page.close()
      }
      const median = Object.fromEntries(Object.keys(samples[0]).map(key => {
        const sorted = samples.map(s=>s[key]).sort((a,b)=>a-b)
        return [key,sorted[2] === undefined ? null : Math.round(sorted[2])]
      }))
      console.log(engine.name(),chapter,median)
    }
  } finally {
    await browser.close()
  }
}
