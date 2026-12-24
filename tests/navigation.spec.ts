import { test, expect } from '@playwright/test'

test('chapter history returns to the opening and restores focus', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#missing')
  await expect(page.locator('#cover')).toBeVisible()
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#ipod$/)
  await expect(page.locator('.count')).toHaveText('2/9')
  const reader = page.locator('#ipod')
  await reader.evaluate(el => el.scrollTop = 130)
  await expect(reader).toHaveJSProperty('scrollTop',130)
  await page.locator('.brand').click()
  await page.goBack()
  await expect(reader).toBeFocused()
  await expect(reader).toHaveJSProperty('scrollTop',0)
  await page.goForward()
  await expect(page.locator('#cover')).toBeVisible()
  await page.locator('summary').click()
  await page.keyboard.press('Escape')
  await expect(page.locator('summary')).toBeFocused()
})

test('wheel reversal and reduced motion during reveal', async ({page}) => {
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  const history = await page.evaluate(() => window.history.length)
  await page.mouse.wheel(0, 185)
  await expect(page.locator('#ipod')).toHaveCSS('clip-path', /circle/)
  await page.setViewportSize({width:1100,height:720})
  await page.mouse.wheel(0,-185)
  await expect(page.locator('#ipod')).toBeHidden()
  expect(await page.evaluate(() => window.history.length)).toEqual(history)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#ipod$/)
  await page.locator('.brand').click()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
})

for (const compact of [false, true]) {
  test('only a fresh outward gesture leaves the ' + (compact ? 'stacked note' : 'desktop article'), async ({page}) => {
    await page.setViewportSize(compact ? {width:375,height:690} : {width:1280,height:720})
    await page.goto('./#tab5')
    await page.waitForSelector('.enhanced')
    const section = page.locator('#tab5')
    const offset = () => section.evaluate(el => el.scrollTop)
    const max = await section.evaluate(el => el.scrollHeight - el.clientHeight)
    expect(max).toBeGreaterThan(100)
    const title = section.locator('.display')
    const titleY = (await title.boundingBox())!.y
    const note = section.locator('article')
    const noteY = (await note.boundingBox())!.y
    await page.mouse.move(compact ? 75 : 1010, compact ? 510 : 420)
    for (const dy of [max+150,-max-150,max+150]) {
      await page.mouse.wheel(0,dy)
      await expect.poll(offset).toBe(dy > 0 ? max : 0)
      await page.waitForTimeout(210)
      await expect(page).toHaveURL(/#tab5$/)
      await expect(page.locator('section:not([hidden])')).toHaveCount(1)
      expect((await title.boundingBox())!.y).toBeCloseTo(titleY, 0)
      expect((await note.boundingBox())!.y).toBeCloseTo(noteY - await offset(), 0)
      await expect(title).toHaveCSS('opacity',dy > 0 ? '0' : '1')
    }
    await page.mouse.wheel(0,650)
    await expect(page).toHaveURL(/#monica$/)
    await page.goBack()
    await expect(section).toBeFocused()
    await expect(section.locator('article')).toBeInViewport()
    await expect.poll(offset).toBe(0)
    await page.waitForTimeout(220)
    await page.mouse.wheel(0,-650)
    await expect(page).toHaveURL(/#ipod$/)
    await page.goBack()
    await expect.poll(offset).toBe(0)
  })
}

test('the reading thumb follows the title tint on each page', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#ipod')
  const chapters = await page.locator('section[data-side]').evaluateAll(nodes=>nodes.map(el=>el.id))
  expect(chapters.length).toBeGreaterThan(0)
  for (const [index,slug] of chapters.entries()) {
    if (index) await page.keyboard.press('PageDown')
    const section = page.locator('#'+slug)
    await expect(section).toBeVisible()
    const thumb = section.locator('.reading-thumb')
    const color = () => thumb.evaluate(el=>getComputedStyle(el,'::before').backgroundColor)
    const original = await color()
    await section.evaluate(el=>el.style.setProperty('--tint','#000'))
    expect(await color(),slug).not.toBe(original)
  }
})

test('the reading thumb follows keyboard scrolling and fades out at rest', async ({page}) => {
  await page.goto('./#tab5')
  await page.waitForSelector('.enhanced')
  const section = page.locator('#tab5')
  const note = section.locator('article')
  const thumb = section.locator('.reading-thumb')
  const offset = () => section.evaluate(el => el.scrollTop)
  for (const size of [{width:1280,height:720}, {width:390,height:844}]) {
    await page.setViewportSize(size)
    await expect(thumb).toHaveCSS('opacity','0')
    await expect(thumb).toHaveCSS('pointer-events','none')
    await expect(section).toHaveCSS('scrollbar-width','none')
    await note.evaluate(el => el.focus({preventScroll:true}))
    // WebKit samples held arrow keys on a frame. A zero-duration press
    // can release the key before native scrolling sees it.
    await page.keyboard.press('ArrowDown', {delay:85})
    await expect.poll(offset).toBeGreaterThan(0)
    await expect(thumb).toHaveAttribute('data-visible','')
    await expect(thumb).toHaveCSS('pointer-events','auto')
    const box = (await thumb.boundingBox())!
    const column = (await note.boundingBox())!
    expect(box.x + box.width/2).toBeGreaterThan(column.x + column.width)
    expect(box.x + box.width).toBeLessThanOrEqual(size.width)
    await page.keyboard.press('Home')
    await expect.poll(offset).toBe(0)
    await expect(thumb).toHaveCSS('opacity','0')
    expect((await thumb.boundingBox())!.y).toBeLessThan(box.y)
    await expect(page).toHaveURL(/#tab5$/)
  }
})

test('hovering the text shows the grip across the gap, even before scrolling', async ({page}) => {
  await page.setViewportSize({width:1600,height:900})
  await page.goto('./#stopwatch')
  const section = page.locator('#stopwatch')
  const thumb = section.locator('.reading-thumb')
  await expect(thumb).toHaveCSS('opacity','0')
  const note = (await section.locator('article').boundingBox())!
  const bar = (await thumb.boundingBox())!
  const y = bar.y + bar.height / 2
  await page.mouse.move(note.x + note.width - 8,y)
  await expect(thumb).toHaveCSS('opacity','0.38')
  await page.waitForTimeout(1000)
  await expect(thumb).toHaveCSS('opacity','0.38')
  await page.mouse.move((note.x+note.width+bar.x)/2,y)
  await expect(thumb).toHaveCSS('pointer-events','auto')
  await page.mouse.move(bar.x + bar.width/2,y)
  await expect(thumb).toHaveCSS('opacity','0.38')
  await page.mouse.move(5,5)
  await expect(thumb).toHaveCSS('opacity','0')
  await expect(section).toHaveJSProperty('scrollTop',0)
})

test('the reading thumb adapts to expanded figures and can drag to the last line', async ({page}) => {
  await page.setViewportSize({width:1280,height:720})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#arcade')
  const section = page.locator('#arcade')
  const thumb = section.locator('.reading-thumb')
  await expect(thumb).toBeVisible()
  await page.evaluate(()=>document.fonts.ready)
  const length = (await thumb.boundingBox())!.height
  await section.locator('figure button').first().click()
  await expect.poll(async ()=>(await thumb.boundingBox())!.height).toBeLessThan(length)
  await section.evaluate(el=>el.scrollTop = 60)
  await section.locator('article p').first().hover()
  await expect(thumb).toHaveCSS('pointer-events','auto')
  await thumb.hover()
  const grip = (await thumb.boundingBox())!
  await page.mouse.down()
  await page.mouse.move(grip.x,680,{steps:6})
  await page.mouse.up()
  await expect.poll(()=>section.evaluate(el=>el.scrollHeight - el.clientHeight - el.scrollTop)).toBeLessThanOrEqual(1)
  await expect(page).toHaveURL(/#arcade$/)
  await expect(thumb).toHaveCSS('opacity','0')
})

test('each title stays behind the article and fades only as the note crosses it',async ({page})=>{
  for (const slug of ['ipod','tab5','monica','rachel','phoebe','stopwatch','arcade']) {
    await page.goto('./#'+slug)
    await page.waitForSelector('.enhanced')
    await page.evaluate(()=>document.fonts.ready)
    const section = page.locator('#'+slug)
    for (const size of [{width:1280,height:720},{width:390,height:730}]) {
      await page.setViewportSize(size)
      const result = await section.evaluate(async el=>{
        const title = el.querySelector('.display')!
        const note = el.querySelector('article')!
        el.scrollTop = 0
        const {top, height} = title.getBoundingClientRect()
        const start = note.getBoundingClientRect().top
        const end = start - top
        async function sample(offset:number) {
          el.scrollTop = offset
          await new Promise(requestAnimationFrame)
          await new Promise(requestAnimationFrame)
          const box = note.getBoundingClientRect()
          const word = title.querySelector('span')!.getBoundingClientRect()
          const x = (Math.max(box.left,word.left)+Math.min(box.right,word.right))/2
          const hit = document.elementFromPoint(x, top + height*.75)
          return {shift:title.getBoundingClientRect().top - top,
            scrollError:start-box.top-el.scrollTop, opacity:Number(getComputedStyle(title).opacity),
            onTop:note.contains(hit)}
        }
        return [
          await sample(Math.max(0,end-height-5)), await sample(end-height/2),
          await sample(end+5), await sample(end-height/2), await sample(0),
        ]
      })
      for (const [index,sample] of result.entries()) {
        expect(sample.shift,slug).toBeCloseTo(0,0)
        expect(sample.scrollError,slug).toBeCloseTo(0,0)
        expect(sample.opacity,slug).toBeCloseTo([1,.5,0,.5,1][index],1)
      }
      expect(result[1].onTop,slug).toBe(true)
    }
  }
})

test('a wheel gesture over the title reads the note',async ({page})=>{
  await page.goto('./#arcade')
  await page.waitForSelector('.enhanced')
  await page.locator('#arcade .display span').hover()
  await page.mouse.wheel(0,90)
  await expect.poll(()=>page.locator('#arcade').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  await expect(page).toHaveURL(/#arcade$/)
})

test('a note keeps the wheel tail at its boundary and releases a fresh navigation key', async ({page}) => {
  await page.goto('./#tab5')
  await page.waitForSelector('.enhanced')
  const reader = page.locator('#tab5')
  const events = await reader.evaluate(el => {
    const wheel = (target: Element) => target.dispatchEvent(
      new WheelEvent('wheel', {deltaY:700,cancelable:true,bubbles:true}))
    const first = wheel(el.querySelector('h2')!)
    el.scrollTop = el.scrollHeight
    return [first,wheel(el.querySelector('article')!),wheel(document.body)]
  })
  expect(events).toEqual([true,true,false])
  await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  await reader.locator('article').evaluate(el=>el.focus({preventScroll:true}))
  const end = await reader.evaluate(el=>el.scrollTop)
  await page.keyboard.press('PageUp')
  await expect.poll(() => reader.evaluate(el => el.scrollTop)).toBeLessThan(end)
  // A longer illustrated article can span several native page lengths.
  await page.keyboard.press('Home')
  await expect.poll(() => reader.evaluate(el => el.scrollTop)).toBe(0)
  await expect(page.locator('section:not([hidden])')).toHaveCount(1)
  await expect(page).toHaveURL(/#tab5$/)
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/#ipod$/)
})

test('a short note sends the first wheel gesture directly to the page', async ({page}) => {
  await page.goto('./#stopwatch')
  await page.waitForSelector('.enhanced')
  const note = page.locator('#stopwatch article')
  await note.evaluate(el => el.replaceChildren(el.querySelector('h2')!))
  expect(await page.locator('#stopwatch').evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0)
  await expect(page.locator('#stopwatch .reading-thumb')).toBeHidden()
  await note.locator('h2').hover()
  await page.mouse.wheel(0,680)
  await expect(page).toHaveURL(/#arcade$/)
  await page.goBack()
  await expect(page).toHaveURL(/#stopwatch$/)
  await page.mouse.wheel(0,-680)
  await expect(page).toHaveURL(/#phoebe$/)
})

test('a short stacked viewport can bring an offscreen article into view', async ({page}) => {
  await page.setViewportSize({width:568,height:320})
  await page.goto('./#tab5')
  await page.waitForSelector('.enhanced')
  await page.evaluate(() => document.fonts.ready)
  const section = page.locator('#tab5')
  const heading = section.locator('h2')
  await expect(heading).not.toBeInViewport()
  await page.mouse.move(90,92)
  await page.mouse.wheel(0,260)
  await expect(heading).toBeInViewport()
  await expect(page.locator('section:not([hidden])')).toHaveCount(1)
  await expect(page).toHaveURL(/#tab5$/)
})

test('the counter hits once for each turn and on a fresh scroll past the last line', async ({page})=>{
  await page.goto('./#stopwatch')
  await page.waitForSelector('.enhanced')
  const count = page.locator('.count')
  const main = page.locator('main')
  const box = await count.boundingBox()
  await count.evaluate(counter=>{
    counter.addEventListener('animationstart',event=>{
      if (event instanceof AnimationEvent && event.animationName === 'number-hit') {
        counter.dataset.starts = String(Number(counter.dataset.starts || 0)+1)
      }
    })
  })
  await page.keyboard.press('PageDown')
  await expect(count).toHaveAttribute('data-starts','1')
  await expect(page).toHaveURL(/#arcade$/)
  const games = page.locator('#arcade')
  await games.locator('article p').first().hover()
  await page.mouse.wheel(0,90)
  await expect.poll(()=>games.evaluate(e=>e.scrollTop)).toBeGreaterThan(0)
  await games.evaluate(e=>e.scrollTop=e.scrollHeight)
  await page.waitForTimeout(200)
  await expect(count).toHaveAttribute('data-starts','1')
  await page.mouse.wheel(0,680)
  await expect(count).toHaveAttribute('data-starts','2')
  await expect(page).toHaveURL(/#hello$/)
  // Hello has no device entrance, so the turn can end before the number settles.
  await expect(count).not.toHaveAttribute('data-hit','')
  await page.locator('#hello').evaluate(el => el.scrollTop = el.scrollHeight)
  await page.mouse.wheel(0,95)
  await expect(count).toHaveAttribute('data-starts','3')
  expect(await count.boundingBox()).toEqual(box)
  await expect(main).toHaveAttribute('data-navigation','settled')
  await expect(count).not.toHaveAttribute('data-hit','')
  await page.locator('#hello').evaluate(el => el.scrollTop = 0)
  await page.mouse.move(12,300)
  await page.mouse.wheel(0,-680)
  await expect(count).toHaveAttribute('data-starts','4')
  await expect(page).toHaveURL(/#arcade$/)
  await expect(games).toHaveJSProperty('scrollTop',0)
  await page.locator('summary').click()
  await page.locator('nav a[href="#hello"]').click()
  await expect(count).toHaveAttribute('data-starts','5')
  await expect(page).toHaveURL(/#hello$/)
  await page.emulateMedia({reducedMotion:'reduce'})
  // WebKit can deliver the media query change on the following rendering frame.
  await expect(page.locator('#hello .portrait-mark')).toHaveCSS('translate','none')
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/#arcade$/)
  await expect(count).not.toHaveAttribute('data-hit','')
  await expect(count).toHaveAttribute('data-starts','5')
})

test('a new circle starts near the number and keeps its point on resize and reversal', async ({page}) => {
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  const main = page.locator('main')
  const overlay = page.locator('section:not([hidden])').last()
  const offset = () => overlay.evaluate(el=>{
    const count = document.querySelector('.count')!.getBoundingClientRect()
    const [,x,y] = getComputedStyle(el).clipPath.match(/at ([\d.]+)px ([\d.]+)px/)!
    const cx = count.x + count.width/2, cy = count.y + count.height/2
    return [Number(x)-cx, Number(y)-cy]
  })
  await page.mouse.move(35,420)
  await page.mouse.wheel(0,300)
  await expect(main).toHaveAttribute('data-navigation','held')
  const first = await offset()
  const delta = async () => {
    const [x,y] = await offset()
    return Math.hypot(x-first[0],y-first[1])
  }
  await page.setViewportSize({width:390,height:844})
  await expect.poll(delta).toBeLessThan(.02)
  await page.mouse.wheel(0,-65)
  await expect(main).toHaveAttribute('data-navigation','preview')
  expect(await delta()).toBeLessThan(.02)
  const preview = async (dy:number)=>{
    await page.mouse.wheel(0,dy)
    await expect(main).toHaveAttribute('data-navigation','preview')
    await expect(overlay).toHaveCSS('clip-path',/circle/)
    const point = await offset()
    await page.waitForTimeout(180)
    await page.keyboard.press('Escape')
    await expect(main).toHaveAttribute('data-navigation','settled')
    return point
  }
  await page.keyboard.press('Escape')
  await expect(main).toHaveAttribute('data-navigation','settled')
  const retry = await preview(140)
  // Use the desktop margin so a tall stacked note can't claim the wheel.
  await page.setViewportSize({width:1280,height:750})
  await page.mouse.move(10,420)
  const points = [first,retry]
  const ids = ['cover','ipod','tab5','monica','rachel','phoebe','stopwatch','arcade','hello']
  // Retries and out-of-order visits should all sample close to the number.
  for (const i of [8,1,7,2,6,3,5,4]) {
    await page.goto('./#'+ids[i])
    await expect(page.locator('.count')).toHaveText((i+1)+'/'+ids.length)
    points.push(await preview(i===ids.length-1 ? -140 : 140))
  }
  points.push(await preview(-140))
  for (const point of points) expect(Math.hypot(...point)).toBeLessThanOrEqual(16.1)
  expect(new Set(points.map(p=>p.join(','))).size).toBeGreaterThan(4)
})

test('clicks on either side of the visible circle choose that page in both directions', async ({page}) => {
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./')
  const game = page.locator('.cover-game')
  await expect(game).toHaveAttribute('data-state','auto')
  const main = page.locator('main')
  const edge = page.locator('#ipod')
  const entries = await page.evaluate(()=>history.length)
  const pick = async (dy:number, inside:boolean) => {
    await page.mouse.move(12,410)
    await page.mouse.wheel(0,dy)
    await expect(main).toHaveAttribute('data-navigation','held')
    const [r,x,y] = await edge.evaluate(el=>getComputedStyle(el).clipPath.match(/[\d.]+(?=px)/g)!.map(Number))
    // Sample either side of the same arc, only a few pixels apart.
    await page.mouse.click(x-r+(inside ? 5 : -5),y)
    await expect(main).toHaveAttribute('data-navigation','settled')
    await expect(page.locator('section:not([hidden])')).toHaveAttribute('id',inside ? 'ipod' : 'cover')
  }
  await pick(325,false)
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(page.locator('.count')).toHaveText('1/9')
  expect(await page.evaluate(()=>history.length)).toBe(entries)
  await pick(325,true)
  await expect(page).toHaveURL(/#ipod$/)
  await expect(edge.locator('.device')).toHaveAttribute('data-ready','')
  const player = await edge.locator('canvas').elementHandle()
  await pick(-325,true)
  expect(await player.evaluate(el=>el.isConnected)).toBe(true)
  expect(await page.evaluate(()=>history.length)).toBe(entries+1)
  await pick(-325,false)
  await expect(page).toHaveURL(/#cover$/)
  expect(await page.evaluate(()=>history.length)).toBe(entries+2)
})

test('a click can follow a small preview, even before the page number changes', async ({browser,baseURL}) => {
  const page = await browser.newPage({viewport:{width:1280,height:750},hasTouch:true})
  await page.goto(baseURL+'#monica')
  const main = page.locator('main')
  await page.waitForSelector('#monica .device[data-ready]')
  await page.mouse.move(12,410)
  await page.mouse.wheel(0,160)
  await expect(main).toHaveAttribute('data-navigation','preview')
  const count = page.locator('.count')
  const box = (await count.boundingBox())!
  await expect.poll(()=>page.locator('#rachel').evaluate(el=>parseFloat(el.style.clipPath.slice(7)))).toBeGreaterThan(50)
  await expect(count).toHaveText('4/9')
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  await expect(page).toHaveURL(/#rachel$/)
  await page.mouse.move(12,410)
  await page.mouse.wheel(0,-220)
  await expect(main).toHaveAttribute('data-navigation','preview')
  await expect.poll(()=>page.locator('#rachel').evaluate(el=>parseFloat(el.style.clipPath.slice(7)))).toBeLessThan(1280)
  await expect(count).toHaveText('5/9')
  await page.touchscreen.tap(32,45)
  await expect(page).toHaveURL(/#monica$/)
  await page.close()
})

test('a moving circle crossing the pointer before mouseup keeps the pressed page', async ({page})=>{
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./#monica')
  const main = page.locator('main')
  await page.waitForSelector('#monica .device[data-ready]')
  for (const dy of [370,-370]) {
    await page.mouse.move(10,400)
    await page.mouse.wheel(0,dy)
    const sheet = page.locator(dy>0 ? '#rachel' : '#monica')
    await expect(main).toHaveAttribute('data-navigation','scrubbing')
    await expect(sheet).toHaveCSS('clip-path',/circle/)
    // This spot is about 680px from the number. Let the mask pass right
    // through the press while both chapters are still on screen.
    await page.mouse.move(550,700)
    await page.mouse.down()
    const radius = () => sheet.evaluate(el=>parseFloat(el.style.clipPath.slice(7)))
    if (dy>0) await expect.poll(radius).toBeGreaterThan(750)
    else await expect.poll(radius).toBeLessThan(600)
    await page.mouse.up()
    await expect(main).toHaveAttribute('data-navigation','settled')
    await expect(page).toHaveURL(/#monica$/)
  }
})

test('a held transition keeps the wheel over the incoming note and reverses without losing the round', async ({page}) => {
  await page.goto('./')
  const game = page.locator('.cover-game')
  await expect(game).toHaveAttribute('data-state','auto')
  await game.locator('.cover-board').click()
  await expect(game).toHaveAttribute('data-state','manual')
  await page.keyboard.press('d')
  const entries = await page.evaluate(() => history.length)
  await page.mouse.move(35,420)
  await page.mouse.wheel(0,300)
  await expect(page.locator('#ipod')).toHaveCSS('clip-path',/circle/)
  const main = page.locator('main')
  await expect(main).toHaveAttribute('data-navigation','held')
  await expect(main).toHaveJSProperty('inert',true)
  await expect(page.locator('#ipod .device-anchor')).not.toHaveAttribute('data-started','')
  const clip = () => page.locator('#ipod').evaluate(el => el.style.clipPath)
  const before = await clip()
  await page.mouse.move(950,420)
  await page.mouse.wheel(0,90)
  await expect.poll(clip).not.toBe(before)
  await expect(main).toHaveAttribute('data-navigation','held')
  expect(await page.locator('#ipod').evaluate(el => el.scrollTop)).toBe(0)
  await page.mouse.wheel(0,-390)
  await expect(page.locator('#ipod')).toBeHidden()
  await expect(main).toHaveAttribute('data-navigation','settled')
  await expect(main).toHaveJSProperty('inert',false)
  await expect(game).toHaveAttribute('data-state','manual')
  await expect(page.locator('#ipod .device-anchor')).not.toHaveAttribute('data-started','')
  expect(await page.evaluate(() => history.length)).toBe(entries)
})

test('near misses in both directions settle and restore input without another gesture', async ({page}) => {
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./#stopwatch')
  const main = page.locator('main')
  await expect(main).toHaveAttribute('data-navigation','settled')
  await page.mouse.move(10,430)
  // Include the narrow strip where the device was fully visible but inert.
  for (const dy of [520,-520,448,-448]) {
    await page.mouse.wheel(0,dy)
    await expect(page).toHaveURL(dy > 0 ? /#arcade$/ : /#stopwatch$/)
    await expect(main).toHaveJSProperty('inert',false)
    await expect(page.locator('section:not([hidden])')).toHaveCount(1)
    await expect(page.locator('section:not([hidden])')).toBeFocused()
  }
})

test('small reverse notches add up across pauses while the device stays interactive',async ({page})=>{
  await page.setViewportSize({width:1280,height:720})
  await page.goto('./#ipod')
  await page.waitForSelector('#ipod .device[data-ready]')
  const main = page.locator('main')
  await page.mouse.move(30,420)
  for (let i=0;i<3;i++) {
    await page.mouse.wheel(0,-35)
    await page.waitForTimeout(240)
    await expect(main).toHaveAttribute('data-navigation','preview')
    await expect(main).toHaveJSProperty('inert',false)
  }
  await expect(page).toHaveURL(/#ipod$/)
  await page.mouse.wheel(0,-310)
  await expect(page).toHaveURL(/#cover$/)
})

test('a fresh wheel reads the live note during a preview and turns the page past halfway', async ({page}) => {
  await page.goto('./#tab5')
  const section = page.locator('#tab5')
  await section.evaluate(el => el.scrollTop = 85)
  await expect(section).toHaveJSProperty('scrollTop',85)
  await page.mouse.move(20,420)
  await page.mouse.wheel(0,85)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','preview')
  await expect(page.locator('#monica')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  await expect(section).toHaveJSProperty('scrollTop',85)
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,220)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','preview')
  await page.mouse.move(950,420)
  await page.waitForTimeout(240)
  await page.mouse.wheel(0,70)
  await expect.poll(()=>section.evaluate(el=>el.scrollTop)).toBeGreaterThan(85)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  const line = await section.evaluate(el=>el.scrollTop)
  await page.mouse.move(20,420)
  await page.mouse.wheel(0,310)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','scrubbing')
  await page.mouse.move(950,420)
  await page.waitForTimeout(240)
  await page.mouse.wheel(0,60)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','held')
  expect(await section.evaluate(el => el.scrollTop)).toBe(line)
  await page.mouse.wheel(0,400)
  await expect(page).toHaveURL(/#monica$/)
  await page.goBack()
  await expect(section.locator('article')).toBeInViewport()
  await expect.poll(() => section.evaluate(el => el.scrollTop)).toBe(0)
})

test('touch uses the initial direction and requires another swipe to leave a note', async ({page}) => {
  await page.setViewportSize({width:390, height:844})
  await page.goto('./#tab5')
  await page.waitForSelector('.enhanced')
  const section = page.locator('#tab5')
  for (const down of [true,false]) {
    const native = await section.evaluate((el,down) => {
      el.scrollTop = down ? 0 : el.scrollHeight
      const p = el.querySelector('article p')!
      function send(name:string,clientY:number) {
        const e = new Event(name, {bubbles:true,cancelable:true})
        Object.defineProperty(e,'touches',{value:[{clientY,clientX:145}]})
        return p.dispatchEvent(e)
      }
      send('touchstart',down ? 735 : 100)
      const reading = send('touchmove',down ? 610 : 220)
      el.scrollTop = down ? el.scrollHeight : 0
      const tail = send('touchmove',down ? 100 : 735)
      send('touchend',down ? 100 : 735)
      send('touchstart',down ? 735 : 100)
      const next = send('touchmove',down ? 100 : 735)
      send('touchend',down ? 100 : 735)
      return [reading,tail,next]
    },down)
    expect(native).toEqual([true,true,false])
    await expect(page).toHaveURL(down ? /#monica$/ : /#ipod$/)
    await page.goBack()
    await expect(page).toHaveURL(/#tab5$/)
  }
})

test('short notches accumulate across pauses and menu links jump directly',async ({page})=>{
  await page.goto('./')
  const count=page.locator('.count')
  await expect(count).toHaveText('1/9')
  const pulse = async (values:number[]) => {
    await page.evaluate(values=>{
      for (const deltaY of values) document.body.dispatchEvent(
        new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
    },values)
    await page.waitForTimeout(210)
  }
  await pulse([-120])
  await pulse([35,25,16])
  await expect(page.locator('#ipod')).toHaveCSS('clip-path',/circle/)
  await pulse([100,100,100,100,100,100])
  await expect(page).toHaveURL(/#ipod$/)
  await expect(count).toHaveText('2/9')
  await pulse([124,140,130,90,70,42,30,20,10,7,4,3,1])
  await expect(page).toHaveURL(/#tab5$/)
  await expect(count).toHaveText('3/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#monica$/)
  await expect(count).toHaveText('4/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#rachel$/)
  await expect(count).toHaveText('5/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#phoebe$/)
  await expect(count).toHaveText('6/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#stopwatch$/)
  await expect(count).toHaveText('7/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#arcade$/)
  await expect(count).toHaveText('8/9')
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#hello$/)
  await expect(count).toHaveText('9/9')
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('summary').click()
  await page.locator('nav a[href="#ipod"]').click()
  await expect(page).toHaveURL(/#ipod$/)
  await expect(page.locator('#ipod')).toBeFocused()
})

test('wheels on the embedded LCD and watch go to the chapter',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.locator('.cover-board').hover()
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#ipod$/)
  await page.locator('#ipod canvas').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('#tab5 iframe').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#monica$/)
  await page.locator('#monica .wreath').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#rachel$/)
  await page.locator('#rachel canvas').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#phoebe$/)
  await page.locator('#phoebe canvas').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#stopwatch$/)
  await page.locator('#stopwatch canvas').hover()
  await page.waitForTimeout(180)
  await page.mouse.wheel(0,640)
  await expect(page).toHaveURL(/#arcade$/)
  for (const id of ['ipod','tab5','monica','rachel','phoebe','stopwatch','arcade']) {
    await expect(page.locator('#'+id)).toHaveJSProperty('scrollTop',0)
  }
})

test('vertical touch can reverse and complete a chapter without taking over the cover game',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  const swipe=async (start:number,end:number,cancel:boolean,selector='section:not([hidden])')=>{
    await page.evaluate(({start,end,cancel,selector})=>{
      const el=document.querySelector(selector)!
      el.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerType:'touch'}))
      function send(name:string,y:number) {
        const e=new Event(name,{bubbles:true,cancelable:true})
        Object.defineProperty(e,'touches',{value:[{clientX:170,clientY:y}]})
        el.dispatchEvent(e)
      }
      send('touchstart',start)
      send('touchmove',end)
      send(cancel ? 'touchcancel' : 'touchend',end)
    },{start,end,cancel,selector})
  }
  await swipe(620,280,true)
  await expect(page.locator('#ipod')).toBeHidden()
  await swipe(620,510,false,'.empty-frame')
  await expect(page.locator('main')).toHaveAttribute('data-navigation','preview')
  await page.waitForTimeout(550)
  await swipe(620,450,false,'.empty-frame')
  await expect(page.locator('main')).toHaveAttribute('data-navigation','held')
  await expect(page.locator('#ipod')).toHaveCSS('clip-path',/circle/)
  await swipe(620,280,false,'#ipod article p')
  await expect(page).toHaveURL(/#ipod$/)
  await expect(page.locator('#ipod')).toHaveJSProperty('scrollTop',0)
  await swipe(100,700,false)
  await expect(page).toHaveURL(/#cover$/)
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
})

test('only the article is selectable and only the menu links turn the page on click',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await expect(page.locator('.current')).toHaveText('Cover')
  await expect(page.locator('.count')).toHaveCSS('pointer-events','none')
  const box = (await page.locator('.count').boundingBox())!
  await page.mouse.click(box.x+box.width/2, box.y+box.height/2)
  await expect(page.locator('#cover')).toBeVisible()
  await expect(page.locator('.count')).toHaveJSProperty('tabIndex',-1)
  await page.locator('summary').click()
  await expect(page.locator('nav button')).toHaveCount(0)
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page.locator('.current')).toHaveText('Tab5')
  const selectable = (selector:string) => page.locator(selector).first().evaluate(el => {
    const s = getComputedStyle(el)
    return s.userSelect || s.getPropertyValue('-webkit-user-select')
  })
  for (const selector of ['body','header','.count','.display','.device']) {
    expect(await selectable(selector)).not.toBe('text')
  }
  const p = page.locator('#tab5 article p').first()
  const b = (await p.boundingBox())!
  await page.mouse.move(b.x+1,b.y+8)
  await page.mouse.down()
  await page.mouse.move(b.x+b.width-10,b.y+8,{steps:10})
  await page.mouse.up()
  expect(await page.evaluate(()=>getSelection()?.toString())).toContain('RTC')
})

for (const story of [false,true]) {
  test('stable first paint and reload on '+(story ? 'Tab5' : 'mobile cover'),async ({page})=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.setViewportSize(story ? {width:1440,height:900} : {width:390,height:844})
    // Make the static markup paint before the JS bundle and the fonts arrive.
    await page.route('**/assets/*.js',async route=>{
      await new Promise(resolve=>setTimeout(resolve,180))
      await route.continue()
    })
    await page.route('**/*.woff2',async route=>{
      await new Promise(resolve=>setTimeout(resolve,350))
      await route.continue()
    })
    await page.addInitScript(()=>{
      if (self !== top) return
      const samples = {pages:new Set<string>(),words:new Set<number>(),positions:new Set<number>()}
      Object.assign(window,{samples})
      requestAnimationFrame(function sample(){
        const entry = location.hash === '#tab5'
        const word = document.querySelector(entry ? '.display span' : 'h1 span')
        if (word) {
          for (const section of document.querySelectorAll('main > section')) {
            if (section.clientHeight) samples.pages.add(section.id)
          }
          const element = document.querySelector(entry ? '.tablet' : '.cover-board')!
          samples.positions.add(Math.round(element.getBoundingClientRect().y))
          if (getComputedStyle(word).visibility === 'visible') {
            const range = document.createRange()
            range.selectNodeContents(word)
            samples.words.add(Math.round(range.getBoundingClientRect().width))
          }
        }
        requestAnimationFrame(sample)
      })
    })
    for (const reload of [false,true]) {
      if (reload) await page.reload()
      else await page.goto(story ? './#tab5' : './')
      await expect(page.locator(story ? '#tab5 .display' : 'h1')).toBeVisible()
      const result = await page.evaluate(async ()=>{
        await document.fonts.ready
        await new Promise(requestAnimationFrame)
        const {samples} = window as unknown as {samples:{pages:Set<string>, words:Set<number>,positions:Set<number>}}
        return {pages:[...samples.pages], words:[...samples.words], positions:[...samples.positions]}
      })
      expect(result.pages).toEqual([story ? 'tab5' : 'cover'])
      expect(result.words).toHaveLength(1)
      expect(result.positions).toHaveLength(1)
    }
  })
}

test('the chapter menu is anchored to its own label and uses the current paper',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  const summary = page.locator('summary')
  const menu = page.locator('nav')
  const red = 'rgb(245, 110, 110)'
  const borders = new Set<string>()
  const brand = page.locator('.brand')
  await brand.hover()
  await expect(brand).toHaveCSS('opacity','0.65')
  await expect(brand).not.toHaveCSS('color',red)
  await expect(brand).toHaveCSS('text-decoration-line','none')
  for (const id of ['cover','tab5']) {
    await expect(page.locator('header')).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    await expect(page.locator('header')).toHaveCSS('box-shadow','none')
    await summary.hover()
    await expect(summary).toHaveCSS('opacity','0.65')
    await expect(summary.locator('.current')).not.toHaveCSS('color',red)
    await expect(summary.locator('.current')).toHaveCSS('text-decoration-line','none')
    await summary.click()
    const button = (await summary.boundingBox())!
    const rect = (await menu.boundingBox())!
    expect(rect.x + rect.width / 2).toBeCloseTo(button.x + button.width / 2, 0)
    expect(rect.x + rect.width).toBeLessThan(390)
    const paper = await page.locator('#'+id).evaluate(el=>getComputedStyle(el).backgroundColor)
    await expect(menu).toHaveCSS('background-color',paper)
    await expect(menu).toHaveCSS('border-top-width','1px')
    await expect(menu).toHaveCSS('border-top-style','solid')
    borders.add(await menu.evaluate(el=>getComputedStyle(el).borderTopColor))
    await expect(menu.locator('[aria-current]')).toHaveCSS('color',red)
    const other = menu.locator(id==='cover' ? 'a[href="#tab5"]' : 'a[href="#cover"]')
    await other.hover()
    await expect(other).toHaveCSS('color',red)
    await expect(other.locator('small')).toHaveCSS('color',red)
    await expect(other).toHaveCSS('text-decoration-line','none')
    await other.click()
  }
  expect(borders.size).toBe(2)
})

test('the masthead and cover open the library and showcase repositories without turning a page',async ({page,context})=>{
  await context.route('https://github.com/**', route=>route.fulfill({contentType:'text/html',body:'GitHub'}))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:320,height:740})
  await page.goto('./#stopwatch')
  await page.waitForSelector('.enhanced')
  await page.evaluate(()=>document.fonts.ready)
  const header = page.locator('header')
  await expect(header).toBeInViewport({ratio:1})
  const summary = header.locator('summary')
  await expect(summary).toBeInViewport({ratio:1})
  await page.evaluate(()=>document.documentElement.style.fontSize='200%')
  const label = summary.locator('.current')
  expect(await label.evaluate(el=>el.scrollWidth <= el.clientWidth)).toBe(true)
  const github = page.locator('#cover .github')
  await expect(github).toBeHidden()
  const brand = header.locator('.brand')
  await expect(brand).toHaveAttribute('href','#cover')
  await brand.click()
  await expect(page).toHaveURL(/#cover$/)
  await expect(github).toBeVisible()
  const menu = (await summary.boundingBox())!
  const icon = (await github.boundingBox())!
  expect(icon.x).toBeGreaterThan(menu.x + menu.width)
  expect(icon.y).toBeCloseTo(menu.y, 0)
  for (const [name,repo] of [['MooncakeUI','mooncake-ui'],['GitHub','mooncake-ui-showcase']]) {
    const link = page.getByRole('link',{name,exact:true})
    const url = 'https://github.com/Forairaaaaa/' + repo
    await expect(link).toHaveAttribute('href',url)
    await expect(link).toBeInViewport({ratio:1})
    const opened = context.waitForEvent('page')
    await link.click()
    const tab = await opened
    await expect(tab).toHaveURL(url)
    await tab.close()
    await expect(page).toHaveURL(/#cover$/)
    await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  }
})

test('the circle covers the GitHub icon independently of the chapter label',async ({page})=>{
  // The circle reaches the top right before halfway on wide screens and after it on phones.
  for (const [width,height,progress,covered] of [[2400,760,.48,true],[390,844,.54,false]] as const) {
    await page.setViewportSize({width,height})
    await page.goto('./')
    const link = page.locator('.github')
    await expect(link).toBeVisible()
    const clip = (await link.boundingBox())!
    await page.mouse.move(18,400)
    await page.mouse.wheel(0, Math.round(height * .8 * progress))
    await expect(page.locator('main')).toHaveAttribute('data-navigation',covered ? 'preview' : 'held')
    if (covered) {
      await expect.poll(()=>page.locator('#ipod').evaluate(el=>parseFloat(el.style.clipPath.slice(7)))).toBeGreaterThan(height)
    }
    await expect(page.locator('.current')).toHaveText(covered ? 'Cover' : 'iPod')
    const corner = await page.screenshot({clip})
    const withoutIcon = await page.screenshot({clip,style:'.github { visibility: hidden }'})
    expect(corner.equals(withoutIcon)).toBe(covered)
    const brand = page.locator('.brand')
    await expect(brand).toHaveAttribute('href','#cover')
    await brand.click()
    await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
    await expect(brand).toHaveAttribute('href','https://github.com/Forairaaaaa/mooncake-ui')
    await expect(link).toBeVisible()
  }
})

test('the masthead and browser title stay fixed through page changes',async ({page})=>{
  await page.goto('./')
  await page.evaluate(()=>document.fonts.ready)
  const layout = () => page.evaluate(()=>['.brand','summary','summary svg'].map(selector=>{
    const {x,y,width,height} = document.querySelector(selector)!.getBoundingClientRect()
    return [x,y,width,height]
  }))
  const start = await layout()
  const [brand,menu] = start
  const icon = page.locator('.github')
  const github = (await icon.boundingBox())!
  const count = (await page.locator('.count').boundingBox())!
  expect((brand[0] + menu[0] + menu[2]) / 2).toBeCloseTo(page.viewportSize()!.width / 2, 0)
  expect(github.x + github.width / 2).toBeCloseTo(count.x + count.width / 2, 0)
  await expect(page).toHaveTitle('MooncakeUI showcase')
  await page.keyboard.press('PageDown')
  await expect(page.locator('.current')).toHaveText('iPod')
  await expect(icon).toBeHidden()
  await expect(page.locator('.current')).toHaveCSS('transition-duration','0s')
  await expect(page).toHaveTitle('MooncakeUI showcase')
  expect(await layout()).toEqual(start)
  await expect(page).toHaveURL(/#ipod$/)
  await page.goBack()
  await expect(page.locator('.current')).toHaveText('Cover')
  await expect(icon).toBeVisible()
  await expect(page).toHaveTitle('MooncakeUI showcase')
  expect(await layout()).toEqual(start)
})
