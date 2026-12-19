import {test,expect} from '@playwright/test'

test('direct reload loads only the device and local project files',async ({page,baseURL}) => {
  const bad:string[] = []
  page.on('response', r => {
    if (!r.url().startsWith(baseURL!) || r.status() >= 400 || r.url().includes('games.wasm')) bad.push(r.url())
  })
  await page.goto('./#tab5')
  await page.reload()
  await expect(page.locator('.device')).toHaveAttribute('data-ready','',{timeout:12000})
  await expect(page.locator('#tab5 article :is(figure,img)')).toHaveCount(0)
  expect(bad).toEqual([])
})

test('blocked screen, retry and departure',async ({page}) => {
  await page.route('**/app.wasm*', r=>r.abort())
  await page.goto('./#tab5')
  const retry = page.getByRole('button',{name:'Retry'})
  await expect(retry).toBeVisible({timeout:18000})
  await expect(page.locator('article')).toBeVisible()
  await expect(page.locator('.screen-status a')).toHaveAttribute('href',/^https:/)
  await page.unroute('**/app.wasm*')
  await retry.click()
  await expect(page.locator('.device')).toHaveAttribute('data-ready','',{timeout:12000})
  await page.locator('.brand').click()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('.deck')).toHaveAttribute('data-state','ready')
})

test('abandoned startup cannot reactivate the previous chapter',async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  let release!:()=>void
  const gate = new Promise<void>(resolve => release=resolve)
  await page.route('**/app.wasm*',async r=>{ await gate; await r.continue().catch(()=>{}) })
  const requested = page.waitForRequest('**/app.wasm*')
  await page.goto('./#tab5',{waitUntil:'domcontentloaded'})
  await requested
  await page.locator('.brand').click()
  release()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('.deck')).toHaveAttribute('data-state','ready')
})

for (const touch of [true,false]) {
  test('Tab5 opens a real panel with '+(touch ? 'touch' : 'mouse'),async ({browser,baseURL}) => {
    const page = await browser.newPage({
      hasTouch:touch, reducedMotion:'reduce',
      viewport:touch ? {width:390,height:800} : {width:1366,height:768},
    })
    await page.goto(baseURL+'#tab5')
    const screen = page.frameLocator('iframe').locator('canvas')
    await expect(screen).toBeVisible({timeout:12000})
    const pixel = (x:number,y:number) => screen.evaluate((c:HTMLCanvasElement,pt:number[]) =>
      Array.from(c.getContext('2d')!.getImageData(pt[0],pt[1],1,1).data).slice(0,3),[x,y])
    await expect.poll(async ()=>(await pixel(1253,43))[0] > 120 &&
      (await pixel(1253,43))[1] < 140,{timeout:10000}).toBe(true)
    const box = (await screen.boundingBox())!
    const x = box.x+box.width*1062/1280, y = box.y+box.height*132/720
    if (touch) await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    await expect.poll(async ()=>Math.max(...await pixel(644,240))).toBeLessThan(55)
    await expect(page).toHaveURL(/#tab5$/)
    expect(await page.locator('#tab5').evaluate(el=>el.scrollTop)).toBe(0)
    await page.close()
  })
}

test('device steadies, releases outside, gives up focus and restarts cleanly',async ({page})=>{
  await page.goto('./#tab5')
  const device=page.locator('.device')
  await expect(device).toHaveAttribute('data-ready','',{timeout:12000})
  const screen=page.frameLocator('iframe').locator('canvas')
  await screen.hover()
  await page.waitForTimeout(380)
  const pose = await page.locator('.tablet').evaluate(el=>getComputedStyle(el).transform)
  await page.waitForTimeout(120)
  await expect(page.locator('.tablet')).toHaveCSS('transform',pose)
  const b=(await screen.boundingBox())!
  await page.mouse.move(b.x+5,b.y+5)
  await page.mouse.down()
  await page.mouse.move(b.x+b.width+140,b.y+90,{steps:6})
  await page.mouse.up()
  expect(await screen.evaluate(el=>el.hasPointerCapture(1))).toBe(false)
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('iframe').focus()
  await page.keyboard.press('Tab')
  if (await page.evaluate(()=>document.activeElement?.tagName==='IFRAME')) {
    await page.keyboard.press('Tab')
  }
  expect(await page.evaluate(()=>document.activeElement?.tagName)).not.toBe('IFRAME')
  await page.emulateMedia({reducedMotion:'reduce'})
  for(let i=0;i<2;i++){
    const old=page.frames().find(f=>f!==page.mainFrame())!
    await page.locator('.brand').click()
    await expect(page.locator('iframe')).toHaveCount(0)
    await expect.poll(()=>old.isDetached()).toBe(true)
    await page.locator('.count').click()
    await expect(device).toHaveAttribute('data-ready','',{timeout:12000})
    await expect(page.locator('iframe')).toHaveCount(1)
  }
})

test('a silent device times out and stale work is removed',async ({page})=>{
  await page.addInitScript(()=>{
    const timer=window.setTimeout
    window.setTimeout=((fn:TimerHandler,ms:number,...args:unknown[]) =>
      timer(fn,ms===15000 ? 350 : ms,...args)) as typeof window.setTimeout
  })
  await page.route('**/tab5-*/',route=>route.fulfill({
    contentType:'text/html',body:'<output>Loading M5Tab5…</output>'
  }))
  await page.goto('./#tab5')
  await expect(page.locator('.screen-status button')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('article')).toBeVisible()
})
