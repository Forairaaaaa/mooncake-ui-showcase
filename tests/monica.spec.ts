import { test, expect, type Locator } from '@playwright/test'

test.use({ timezoneId:'UTC', reducedMotion:'reduce', hasTouch:true })

// Separate the centre from the wreath so a change of digit can't count as a new frame.
function pixels(face: Locator) {
  return face.evaluate((canvas:HTMLCanvasElement) => {
    const {data} = canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height)
    let leaves = 0, digits = 0
    for (let i=0; i<data.length; i+=4) {
      const x = i / 4 % canvas.width, y = Math.floor(i / 4 / canvas.width)
      if (x >= 78 && x < 290 && y >= 150 && y < 278) {
        if (y < 225 && data[i] > 150) digits++
      } else if (data[i+1] > data[i] + 20 && data[i+1] > data[i+2]) leaves++
    }
    return {leaves, digits}
  })
}

async function foliage(face: Locator) {
  return (await pixels(face)).leaves
}

test('two wheel notches leave the watch live and the first click replays the wreath', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#monica')
  const main = page.locator('main')
  const watch = page.locator('#monica .device')
  const face = watch.locator('canvas')
  await expect(watch).toHaveAttribute('data-ready','')
  for (const dy of [135,-135]) {
    await page.mouse.move(10,400)
    await page.mouse.wheel(0,dy)
    await page.waitForTimeout(220)
    await page.mouse.wheel(0,dy)
    // 270px is 37.5% of this turn, beyond the automatic arrival range.
    await expect(main).toHaveAttribute('data-navigation','preview')
    await expect.poll(()=>foliage(face)).toBeGreaterThan(8000)
    const box = (await watch.boundingBox())!
    const x = box.x+box.width/2, y = box.y+box.height/2
    await page.mouse.move(x,y)
    await expect(watch.locator('.housing')).toHaveCSS('transform','none')
    await expect(watch).toHaveCSS('opacity','1')
    await page.mouse.click(x,y)
    await expect.poll(()=>foliage(face)).toBeLessThan(4000)
    await expect(main).toHaveAttribute('data-navigation','settled')
    await expect(page).toHaveURL(/#monica$/)
  }
})

test('Monica keeps local time across midnight and allows keyboard replay under reduced motion', async ({page})=>{
  const modules: string[] = []
  page.on('request',r=>{ if (r.url().includes('.wasm')) modules.push(r.url()) })
  await page.clock.install({time:new Date('2026-12-31T23:59:40Z')})
  await page.clock.pauseAt(new Date('2026-12-31T23:59:50Z'))
  await page.goto('./#monica')
  const watch = page.locator('#monica .device')
  await expect(watch).toHaveAttribute('data-ready','')
  const face = watch.locator('canvas')
  const time = watch.getByRole('img')
  await expect(time).toHaveAccessibleName('23:59, 12/31 Thur. 2,333 sample steps.')
  const {leaves:full, digits} = await pixels(face)
  expect(full).toBeGreaterThan(8000)
  await page.clock.fastForward(10000)
  await page.clock.runFor(16)
  await expect(time).toHaveAccessibleName('00:00, 1/1 Fri. 2,333 sample steps.')
  const midnight = await pixels(face)
  expect(Math.abs(midnight.digits - digits)).toBeGreaterThan(100)
  // WebKit can vary a handful of antialiased edge pixels when the clock changes.
  expect(Math.abs(midnight.leaves - full)).toBeLessThan(30)
  await watch.getByRole('button',{name:'Replay Spring Wreath'}).press('Enter')
  await page.clock.runFor(16)
  expect(await foliage(face)).toBeLessThan(full / 10)
  await page.clock.runFor(300)
  const growing = await foliage(face)
  expect(growing).toBeGreaterThan(100)
  expect(growing).toBeLessThan(full)
  await page.clock.runFor(800)
  expect(await foliage(face)).toBe(midnight.leaves)
  expect(modules.map(url=>new URL(url).pathname.split('/').pop())).toEqual(['monica.wasm'])
})

test('the wreath blooms once on wake, replays on demand and sleeps off screen', async ({page})=>{
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.clock.install({time:new Date('2026-03-07T08:00:00Z')})
  await page.clock.pauseAt(new Date('2026-03-07T08:00:05Z'))
  await page.goto('./#monica')
  const watch = page.locator('#monica .device')
  await expect(watch).toHaveAttribute('data-ready','')
  const face = watch.locator('canvas')
  const first = await foliage(face)
  // Step through a second of 16 ms refreshes, counting actual changes to the bloom.
  const samples = new Set<number>()
  for (let i=0; i<64; i++) {
    await page.clock.runFor(16)
    samples.add(await foliage(face))
  }
  expect(samples.size).toBeGreaterThan(50)
  const full = await foliage(face)
  expect(full).toBeGreaterThan(first + 8000)
  await page.clock.runFor(450)
  expect(await foliage(face)).toBe(full)
  await watch.locator('.wreath').evaluate((el:HTMLButtonElement)=>el.click())
  await page.clock.runFor(16)
  expect(await foliage(face)).toBe(first)
  await page.clock.runFor(310)
  const partial = await foliage(face)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.clock.fastForward(60000)
  expect(await foliage(face)).toBe(partial)
  await page.evaluate(()=>{
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.clock.runFor(16)
  await expect(watch.getByRole('img')).toHaveAccessibleName(/^08:01,/)
  expect(Math.abs(await foliage(face) - first)).toBeLessThan(30)
  await page.clock.runFor(1100)
  expect(Math.abs(await foliage(face) - full)).toBeLessThan(30)
})

test('the face loads only on its own page and can recover from a missing WASM module', async ({page})=>{
  const wasm = '**/monica.wasm*'
  let attempts = 0
  await page.route(wasm, route=>{ attempts++; return route.abort() })
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .stack-game[data-state=auto]')
  await page.keyboard.press('PageDown')
  await page.waitForSelector('#ipod .device[data-ready]')
  expect(attempts).toBe(0)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#tab5$/)
  expect(attempts).toBe(0)
  await page.keyboard.press('PageDown')
  await expect(page.locator('.count')).toHaveText('4/8')
  const watch = page.locator('#monica .device')
  const retry = watch.getByRole('button',{name:'Retry'})
  await expect(retry).toBeVisible()
  await expect(page.locator('#monica figure img')).toHaveAttribute('alt',/peephole/)
  await page.unroute(wasm)
  await retry.tap()
  await expect(watch).toHaveAttribute('data-ready','')
  await expect(retry).toBeHidden()
  const face = watch.locator('canvas')
  const full = await foliage(face)
  await watch.locator('.wreath').tap()
  await expect.poll(()=>foliage(face)).toBeLessThan(full)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#rachel$/)
  await expect(watch).not.toHaveAttribute('data-ready','')
  expect(await foliage(watch.locator('canvas'))).toBe(0)
})
