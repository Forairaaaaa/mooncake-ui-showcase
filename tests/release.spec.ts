import { homeScreen, pixel } from './lcd'
import {test,expect} from '@playwright/test'

test('direct reload loads only the device and local project files',async ({page,baseURL}) => {
  const bad:string[] = []
  page.on('pageerror', error => bad.push(error.message))
  page.on('response', r => {
    if (!r.url().startsWith(baseURL!) || r.status() >= 400 || r.url().includes('games.wasm')) bad.push(r.url())
  })
  await page.goto('./#tab5')
  await expect(page.locator('#tab5 .device')).toHaveAttribute('data-ready','',{timeout:12000})
  await page.reload()
  await expect(page.locator('#tab5 .device')).toHaveAttribute('data-ready','',{timeout:12000})
  await expect(page.locator('#tab5 figure img')).toHaveCount(2)
  await expect(page.locator('#tab5 figure .illustration').first()).toHaveAttribute('data-ready','')
  expect(bad).toEqual([])
})

test('all published scenes expose their layers before device startup',async ({browser,baseURL}) => {
  const page = await browser.newPage({javaScriptEnabled:false})
  await page.goto(baseURL!)
  const layers = await page.locator('main > section').evaluateAll(sections => sections.map(section => ({
    id: section.id,
    title: section.querySelector('[data-layer="title"]')?.textContent?.trim(),
    panels: section.querySelectorAll('[data-layer="panel"]').length,
    articles: section.querySelectorAll('article[data-layer="body"]').length,
  })))
  expect(layers).toEqual([
    {id:'cover', title:'MooncakeUI showcase', panels:1, articles:0},
    {id:'ipod', title:'iPod', panels:1, articles:1},
    {id:'tab5', title:'Tab5', panels:1, articles:1},
    {id:'monica', title:'Monica', panels:1, articles:1},
    {id:'rachel', title:'Rachel', panels:1, articles:1},
    {id:'phoebe', title:'Phoebe', panels:1, articles:1},
    {id:'stopwatch', title:'Stopwatch', panels:1, articles:1},
    {id:'arcade', title:'Arcade', panels:1, articles:1},
    {id:'hello', title:'Hello', panels:1, articles:0},
  ])
  await page.close()
})

test('blocked screen, retry and departure',async ({page}) => {
  await page.route('**/app.wasm*', r=>r.abort())
  await page.goto('./#tab5')
  const retry = page.getByRole('button',{name:'Retry'})
  await expect(retry).toBeVisible({timeout:18000})
  await expect(page.locator('#tab5 article')).toBeVisible()
  await expect(page.locator('.screen-status a')).toHaveAttribute('href',/^https:/)
  await page.unroute('**/app.wasm*')
  await retry.click()
  await expect(page.locator('#tab5 .device')).toHaveAttribute('data-ready','',{timeout:12000})
  await page.locator('.brand').click()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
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
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
})

test('a cold chapter displays the initial LCD until its renderer paints',async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  for (const id of ['ipod','tab5','rachel','phoebe','stopwatch']) {
    let release!: () => void
    const gate = new Promise<void>(resolve => release = resolve)
    await page.route('**/*.wasm*',async route => { await gate; await route.continue() })
    await page.locator('summary').click()
    await page.locator('nav a[href="#'+id+'"]').click()
    const device = page.locator('#'+id+' .device')
    const status = device.locator('[role=status]')
    try {
      await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
      if (id === 'tab5') {
        await expect(device.locator('.lcd')).toHaveCSS('background-color','rgb(255, 255, 255)')
      } else {
        const frame = status.locator('img')
        await expect(frame).toBeVisible()
        // The first iPod visit comes straight from the cover, with no warmed poster.
        const width = await device.locator('canvas').evaluate((el:HTMLCanvasElement) => el.width)
        await expect(frame).toHaveJSProperty('naturalWidth',width)
      }
      await expect(status.locator('span')).toHaveCSS('opacity','1')
      await expect(status).toHaveAttribute('data-slow','')
    } finally {
      release()
    }
    await expect(device).toHaveAttribute('data-ready','')
    await expect(status).toBeHidden()
    await page.unroute('**/*.wasm*')
  }
})

for (const mode of ['touch','mouse','fallback']) {
  test('Tab5 opens a real panel with '+mode,async ({browser,baseURL}) => {
    const touch = mode === 'touch'
    const page = await browser.newPage({
      hasTouch:touch, reducedMotion:'reduce',
      viewport:touch ? {width:390,height:800} : {width:1366,height:768},
    })
    if (mode === 'fallback') await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = new Proxy(HTMLCanvasElement.prototype.getContext, {
        apply(target, canvas, args) {
          return args[0] === 'webgl2' ? null : Reflect.apply(target,canvas,args)
        },
      })
    })
    await page.goto(baseURL+'#tab5')
    const screen = await homeScreen(page)
    const backend = await screen.evaluate((canvas:HTMLCanvasElement) => {
      const supported = !!document.createElement('canvas').getContext('webgl2')
      const gl = canvas.getContext('webgl2')
      return {supported, active:!!gl, width:canvas.width}
    })
    expect(backend.active).toBe(backend.supported)
    if (mode === 'fallback') {
      expect(backend.active).toBe(false)
      expect(backend.width).toBeLessThan(1280)
    }
    const box = (await screen.boundingBox())!
    const x = box.x+box.width*1062/1280, y = box.y+box.height*132/720
    if (touch) await page.touchscreen.tap(x,y)
    else await page.mouse.click(x,y)
    await expect.poll(async ()=>Math.max(...await pixel(screen,644,240))).toBeLessThan(55)
    await expect(page).toHaveURL(/#tab5$/)
    expect(await page.locator('#tab5').evaluate(el=>el.scrollTop)).toBe(0)
    await page.close()
  })
}

test('a shallow wheel preview yields the first click to the live LCD',async ({page})=>{
  await page.goto('./#tab5')
  const screen = await homeScreen(page)
  const box = (await screen.boundingBox())!
  const x = box.x + box.width*1062/1280, y = box.y + box.height*132/720
  await page.mouse.move(x,y)
  await expect(page.locator('#tab5 .tablet')).toHaveCSS('transform','none')
  await page.mouse.wheel(0,115)
  await page.waitForTimeout(200)
  await page.mouse.wheel(0,115)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','preview')
  await page.mouse.click(x,y)
  await expect.poll(async ()=>Math.max(...await pixel(screen,644,240))).toBeLessThan(55)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  await expect(page.locator('#stopwatch')).toBeHidden()
  await expect(page).toHaveURL(/#tab5$/)
})

test('device steadies, releases outside, gives up focus and restarts cleanly',async ({page})=>{
  await page.goto('./#tab5')
  const device=page.locator('#tab5 .device')
  await expect(device).toHaveAttribute('data-ready','',{timeout:12000})
  const screen=page.frameLocator('iframe').locator('canvas')
  const tablet = page.locator('.tablet')
  const shade = page.locator('#tab5 .shadow')
  await expect(tablet).not.toHaveCSS('transform','none')
  await expect(shade).toHaveCSS('will-change',/transform/)
  const bounds = (await device.boundingBox())!
  await page.mouse.move(bounds.x+bounds.width/2, bounds.y+bounds.height/2)
  await expect(tablet).toHaveCSS('transform','none')
  await expect(shade).toHaveCSS('opacity','0.54')
  await expect(shade).toHaveCSS('will-change','auto')
  const b=(await screen.boundingBox())!
  await page.mouse.move(b.x+5,b.y+5)
  await page.mouse.down()
  await page.mouse.move(b.x+b.width+140,b.y+90,{steps:6})
  await page.mouse.up()
  expect(await screen.evaluate(()=>document.body.hasPointerCapture(1))).toBe(false)
  await expect(tablet).not.toHaveCSS('transform','none')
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
    await page.locator('summary').click()
    await page.locator('nav a[href="#tab5"]').click()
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
  await page.route('**/tab5-*/index.html',route=>route.fulfill({
    contentType:'text/html',body:'<output>Loading M5Tab5…</output>'
  }))
  await page.goto('./#tab5')
  await expect(page.locator('.screen-status button')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('#tab5 article')).toBeVisible()
})
