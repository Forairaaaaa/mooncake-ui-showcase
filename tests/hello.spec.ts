import { test, expect } from '@playwright/test'

test('Hello closes the issue and opens both profiles from their icons and labels',async ({page, context})=>{
  const downloads:string[] = []
  page.on('request', request => {
    if (request.url().includes('.wasm')) downloads.push(request.url())
  })
  await page.goto('./#hello')
  const hello = page.locator('#hello')
  await expect(page.locator('.current')).toHaveText('Hello')
  await expect(page.locator('.count')).toHaveText('9/9')
  await expect(hello.getByRole('heading')).toHaveText('Hello')
  await expect(hello.locator('p')).toHaveText('Forairaaaaa')
  await expect(hello.locator('img')).toHaveJSProperty('naturalWidth',886)
  expect(downloads).toEqual([])
  for (const [name,href] of [['GitHub','https://github.com/Forairaaaaa'],['BiliBili','https://space.bilibili.com/35053144']]) {
    const link = hello.getByRole('link',{name})
    await expect(link).toHaveAttribute('href',href)
    await context.route(href, route=>route.fulfill({body:'Profile', contentType:'text/html'}))
    for (const part of ['svg','span']) {
      const opened = page.waitForEvent('popup')
      await link.locator(part).click()
      const profile = await opened
      await expect(profile).toHaveURL(href)
      await profile.close()
    }
  }
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/#arcade$/)
  await page.keyboard.press('PageDown')
  await expect(hello).toBeFocused()
  await expect(page).toHaveURL(/#hello$/)
})

test('the portrait lifts, tilts and shows the paper grain even at its centre',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#hello')
  const frame = page.locator('.portrait')
  const img = frame.locator('img')
  await expect(img).not.toHaveCSS('translate','none')
  const box = (await frame.boundingBox())!
  const yaw = () => img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)
  await frame.hover()
  await expect.poll(()=>img.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeGreaterThan(1.03)
  const dust = frame.locator('.ink-dust canvas')
  await expect.poll(()=>dust.evaluate((canvas: HTMLCanvasElement)=>{
    const {width,height} = canvas
    const {data} = canvas.getContext('2d')!.getImageData(0,0,width,height)
    return data.some((value,i)=>i%4 === 3 && value > 127)
  })).toBe(true)
  await frame.hover({position:{x:12,y:12}})
  await expect.poll(yaw).toBeGreaterThan(.05)
  await frame.hover({position:{x:box.width-12,y:12}})
  await expect.poll(yaw).toBeLessThan(-.05)
  expect(await frame.boundingBox()).toEqual(box)
  await page.mouse.move(20,80)
  await expect(img).toHaveCSS('transform','none')
  await expect(img).toHaveCSS('scale','none')
  await expect(dust).toHaveCount(0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(img).toHaveCSS('translate','none')
  await frame.hover({position:{x:12,y:12}})
  await expect(img).toHaveCSS('transform','none')
  await expect(img).toHaveCSS('scale','none')
  await expect(dust).toHaveCount(0)
})

test('profile icons and letters share the brush and return to rest',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#hello')
  await page.waitForSelector('.enhanced:not(.typesetting) .profile')
  for (const word of await page.locator('#hello .display > span, .profile span').all()) {
    const before = await word.boundingBox()
    await word.hover()
    await expect(word.locator('..').locator('.ink-dust canvas')).toHaveCount(1)
    await expect.poll(()=>word.locator('[data-letter]').evaluateAll(nodes=>
      Math.max(...nodes.map(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)))).toBeGreaterThan(1)
    expect(await word.boundingBox()).toEqual(before)
  }
  for (const link of await page.locator('.profile a').all()) {
    const icon = link.locator('svg')
    const lift = () => icon.evaluate(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)
    const box = await link.boundingBox()
    await link.locator('span').hover()
    await expect.poll(lift).toBeGreaterThan(1.5)
    const mark = (await icon.boundingBox())!
    await page.mouse.move(mark.x+mark.width/2,mark.y+mark.height/2)
    await expect.poll(lift).toBeGreaterThan(3)
    expect(await link.boundingBox()).toEqual(box)
    await page.mouse.move(20,80)
    await expect(icon).toHaveCSS('transform','none')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('.profile a').first().hover()
  await expect(page.locator('.profile a svg').first()).toHaveCSS('transform','none')
  await expect(page.locator('#hello [data-letter], .ink-dust')).toHaveCount(0)
})

test('Hello keeps the portrait, name and links clear of each other in both orientations',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#hello')
  await page.waitForSelector('.enhanced:not(.typesetting) .profile')
  for (const [width,height] of [[1920,1080],[1440,900],[820,1024],[390,844],[320,568],[568,320]]) {
    await page.setViewportSize({width,height})
    const fits = await page.locator('#hello .display > span, .profile > *').evaluateAll(items=>{
      const rects = items.map(el=>el.getBoundingClientRect())
      return rects.every((r,i)=> r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
        rects.slice(i+1).every(s=>r.left>=s.right || r.right<=s.left || r.top>=s.bottom || r.bottom<=s.top))
    })
    expect(fits,width+' × '+height).toBe(true)
  }
})
