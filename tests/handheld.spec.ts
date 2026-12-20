import { test, expect, type Locator, type Page } from '@playwright/test'

test.use({ reducedMotion: 'reduce', hasTouch: true })

async function openDevice(page: Page, name: string) {
  await page.goto('./#' + name)
  const device = page.locator('#' + name + ' .handheld')
  await expect(device).toHaveAttribute('data-ready', '')
  await page.evaluate(() => document.fonts.ready)
  return device
}

// Copy the presented frame so the same assertions cover WebGL and software.
function pixels(lcd: Locator, x: number, y: number, w: number, h: number) {
  return lcd.evaluate((c: HTMLCanvasElement, [x,y,w,h]) => {
    const sample = document.createElement('canvas')
    sample.width = w
    sample.height = h
    const ctx = sample.getContext('2d')!
    ctx.drawImage(c,x,y,w,h,0,0,w,h)
    return Array.from(ctx.getImageData(0,0,w,h).data)
  }, [x,y,w,h])
}

async function region(lcd: Locator, x: number, y: number, w: number, h: number) {
  let hash = 0
  for (const byte of await pixels(lcd,x,y,w,h)) hash = (hash * 31 + byte) | 0
  return hash
}

for (const mode of ['webgl2','cpu']) {
  test(mode + ' draws the full-colour sleeve and a working watch', async ({page}) => {
    if (mode === 'cpu') {
      await page.addInitScript(() => {
        const get = HTMLCanvasElement.prototype.getContext
        Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{
          value(kind:string,...args:unknown[]) {
            return kind === 'webgl2' ? null : Reflect.apply(get,this,[kind,...args])
          }
        })
      })
    }
    const player = await openDevice(page,'ipod')
    const gl = await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))
    test.skip(mode === 'webgl2' && !gl, 'This browser has no WebGL 2 context')
    await expect(player).toHaveAttribute('data-renderer',mode)
    const art = await pixels(player.locator('canvas'),220,90,165,46)
    // A 565 intermediate would leave at most 32, 64 and 32 different values.
    for (const [channel,levels] of [32,64,32].entries()) {
      expect(new Set(art.filter((_,i)=>i%4 === channel)).size).toBeGreaterThan(levels)
    }
    const watch = await openDevice(page,'stopwatch')
    await expect(watch).toHaveAttribute('data-renderer',mode)
    const dial = watch.locator('canvas')
    const timer = () => region(dial,72,174,320,48)
    const zero = await timer()
    await watch.locator('.pusher-b').click()
    await expect.poll(timer).not.toBe(zero)
  })
}

test('Click Wheel and keyboard browse the real track list and return to the shelf', async ({page}) => {
  const device = await openDevice(page, 'ipod')
  const lcd = device.locator('canvas')
  const wheel = device.locator('.wheel')
  const selectedRow = async () => {
    const column = await pixels(lcd,405,180,1,241)
    for (let row = 0; row < 6; row++) {
      const i = row*48*4
      const [r,g,b] = column.slice(i,i+3)
      if (b > r+100 && g > r+50) return row
    }
    return -1
  }
  const symbol = () => region(lcd, 540, 6, 34, 28)
  const paused = await symbol()
  await wheel.locator('.play-key').tap()
  await expect.poll(symbol).not.toBe(paused)
  await wheel.locator('.center-key').tap()
  await expect.poll(selectedRow).toBe(0)
  await lcd.focus()
  await page.keyboard.press('ArrowDown')
  await expect.poll(selectedRow).toBe(1)
  await wheel.locator('.prev-key').click()
  await expect.poll(selectedRow).toBe(0)

  // Trace a clockwise arc starting on MENU. Releasing after a turn must not tap MENU.
  const {x,y,width:w} = (await wheel.boundingBox())!
  for (let angle = 0; angle <= 55; angle += 5) {
    const t = angle * Math.PI / 180
    await page.mouse.move(x + w*(.5 + .35*Math.sin(t)), y + w*(.5 - .35*Math.cos(t)))
    if (!angle) await page.mouse.down()
  }
  await page.mouse.up()
  await expect.poll(selectedRow).toBe(2)
  await page.mouse.wheel(0,-60)
  await page.waitForTimeout(180)
  expect(await selectedRow()).toBe(2)
  await wheel.locator('.menu-key').click()
  await expect.poll(selectedRow).toBe(-1)
  await expect(page).toHaveURL(/#ipod$/)
  await page.mouse.wheel(0,-530)
  await expect(page).toHaveURL(/#stopwatch$/)
})

test('the watch touchscreen, pushers and keyboard share a timer and split list', async ({page}) => {
  await page.setViewportSize({width:390,height:844})
  const device = await openDevice(page, 'stopwatch')
  const lcd = device.locator('canvas')
  const timer = () => region(lcd, 72, 174, 320, 48)
  const laps = () => region(lcd, 70, 275, 100, 38)
  const running = async () => {
    const [r,g] = await pixels(lcd,275,73,1,1)
    return r > g
  }
  const zero = await timer()
  const empty = await laps()
  const {x,y,width:w} = (await lcd.boundingBox())!
  await page.touchscreen.tap(x + 305*w/466, y + 90*w/466)
  await expect.poll(running).toBe(true)
  await expect.poll(timer).not.toBe(zero)
  await device.locator('.pusher-a').tap()
  await expect.poll(laps).not.toBe(empty)
  await lcd.focus()
  for (let i=0; i<6; i++) await page.keyboard.press('a')
  const top = await laps()
  await page.mouse.move(x + w/2, y + .77*w)
  await page.mouse.down()
  await page.mouse.move(x + w/2, y + .54*w, {steps:10})
  await page.mouse.up()
  await expect.poll(laps).not.toBe(top)
  await page.keyboard.press('b')
  await expect.poll(running).toBe(false)
  await page.keyboard.press('a')
  await expect.poll(timer).toBe(zero)
  await expect.poll(laps).toBe(empty)
  await device.locator('.pusher-b').click()
  await expect.poll(running).toBe(true)
  await device.locator('.power').dblclick()
  await expect(lcd).toBeHidden()
  await expect(device.locator('.pusher-a')).toBeDisabled()
  await device.locator('.power').click()
  await expect(lcd).toBeVisible()
  await expect.poll(running).toBe(false)
  await expect.poll(timer).toBe(zero)
  await expect(page).toHaveURL(/#stopwatch$/)
})

test('only the active handheld loads, retries and accepts input', async ({page}) => {
  const wasm: string[] = []
  page.on('request', req => {
    if (req.url().includes('.wasm')) wasm.push(new URL(req.url()).pathname.split('/').pop()!)
  })
  // Emscripten attempts both streaming and buffer instantiation on a failed fetch.
  const binary = '**/mcui_example.wasm*'
  await page.route(binary, route => route.abort())
  await page.goto('./#ipod')
  const player = page.locator('#ipod .handheld')
  const retry = player.getByText('Retry')
  await expect(retry).toBeVisible()
  await page.unroute(binary)
  await retry.click()
  await expect(player).toHaveAttribute('data-ready','')
  expect([...new Set(wasm)]).toEqual(['mcui_example.wasm'])
  await page.locator('summary').click()
  await page.locator('nav [href="#stopwatch"]').click()
  await expect(page.locator('#stopwatch .handheld')).toHaveAttribute('data-ready','')
  await expect(player).not.toHaveAttribute('data-ready','')
  expect(wasm.at(-1)).toBe('stopwatch.wasm')
  await page.goBack()
  await expect(player).toHaveAttribute('data-ready','')
  await expect(page.locator('.handheld[data-ready]')).toHaveCount(1)
})

for (const name of ['ipod','stopwatch']) {
  test(name + ' steadies during a press and returns to floating after release outside', async ({page}) => {
    await page.emulateMedia({ reducedMotion:'no-preference' })
    const device = await openDevice(page, name)
    const face = device.locator('.housing')
    await expect(face).not.toHaveCSS('transform','none')
    const {x,y,width,height} = (await device.boundingBox())!
    await page.mouse.move(x + width/2, y + height/2)
    await expect(face).toHaveCSS('transform','none')
    const button = device.locator(name === 'ipod' ? '.center-key' : '.pusher-b')
    const box = (await button.boundingBox())!
    await page.mouse.move(box.x + box.width/2, box.y + box.height/2)
    await page.mouse.down()
    await page.mouse.move(40, 120, {steps:8})
    await expect(face).toHaveCSS('transform','none')
    await page.mouse.up()
    await expect(face).not.toHaveCSS('transform','none')
    await expect(device.locator('[data-down]')).toHaveCount(0)
  })

  test(name + ' case and controls clear the text and stay in view', async ({page}) => {
    const device = await openDevice(page, name)
    const section = page.locator('#' + name)
    for (const [width,height] of [[320,568],[390,844],[768,1024],[844,390],[1280,720],[1920,1080]]) {
      await page.setViewportSize({width,height})
      await section.evaluate(el => el.scrollTop = 0)
      const box = (await device.boundingBox())!
      const article = (await section.locator('article').boundingBox())!
      expect(box.y).toBeGreaterThan(48)
      expect(box.y+box.height).toBeLessThan(height-44)
      expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth+1)).toBe(true)
      if (width < height) expect(article.y).toBeGreaterThan(box.y+box.height)
      else if (name === 'ipod') expect(article.x).toBeGreaterThan(box.x+box.width)
      else expect(box.x).toBeGreaterThan(article.x+article.width)
    }
  })
}
