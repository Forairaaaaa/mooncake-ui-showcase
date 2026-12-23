import { test, expect } from '@playwright/test'

test('the title leads the fixed frames once, then only the game replays',async ({page})=>{
  await page.addInitScript(()=>{
    const starts: string[] = []
    Object.assign(window,{starts})
    document.addEventListener('animationstart',e=>{
      if (e.animationName === 'title-enter' || e.animationName === 'frames-enter') {
        const stream = (e.target as Element).matches('.cover-stream')
        starts.push(stream ? 'stream:' + e.animationName : e.animationName)
      }
    })
  })
  await page.goto('./')
  const frames = page.locator('.cover-games')
  const game = page.locator('.cover-game')
  const starts = () => page.evaluate(() => (window as unknown as {starts:string[]}).starts)
  await expect(game).toHaveAttribute('data-starting','waiting')
  await expect(frames).toHaveCSS('opacity','0')
  await expect(game.locator('.score')).toHaveCSS('animation-play-state','paused')
  await expect(frames).toHaveCSS('opacity','1')
  await expect(game).not.toHaveAttribute('data-starting',/.*/)
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(page.locator('h1 span').last()).toHaveCSS('clip-path','none')
  const stream = page.locator('.cover-stream')
  await expect(stream.locator(':scope > div').first()).toBeAttached()
  await expect(stream).toHaveCSS('clip-path','none')
  const sequence = ['title-enter','title-enter','title-enter','stream:title-enter','frames-enter']
  expect(await starts()).toEqual(sequence)
  const title = page.locator('h1 span').last()
  const copy = page.locator('.cover-copy')
  await expect(copy).toHaveCSS('animation-name','title-enter')
  await expect(copy).toHaveCSS('mask-image','none')
  await expect(copy.locator('.overprint').first()).toHaveCSS('mask-image',/data:image\/png;base64,/)
  expect(await copy.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
  expect(await copy.evaluate(el=>getComputedStyle(el).animation))
    .toBe(await title.evaluate(el=>getComputedStyle(el).animation))
  await page.setViewportSize({width:390,height:844})
  await expect(stream).toBeHidden()
  await page.setViewportSize({width:1280,height:720})
  await expect(stream).toHaveCSS('animation-name','none')
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#ipod$/)
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/#cover$/)
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(game).toHaveAttribute('data-starting','')
  await expect(frames).toHaveCSS('opacity','1')
  expect(await starts()).toEqual(sequence)
})

test('enabling motion after a static load keeps the cover in place',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const frames = page.locator('.cover-games')
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
  await page.emulateMedia({reducedMotion:'no-preference'})
  // Read the first style update, before a late preference event can mask a replay.
  expect(await frames.evaluate(el=>getComputedStyle(el).opacity)).toBe('1')
  await expect(page.locator('h1 span').first()).toHaveCSS('animation-name','none')
  await expect(page.locator('.cover-copy')).toHaveCSS('animation-name','none')
  await expect(page.locator('.cover-stream')).toHaveCSS('animation-name','none')
})

test('cover copy drifts and bends locally without changing line breaks',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  const stream = page.locator('.cover-stream')
  const rows = stream.locator(':scope > div')
  await expect(rows.first()).toBeAttached()
  await expect(stream).toHaveCSS('clip-path','none')
  await expect(stream).toHaveCSS('opacity','1')
  const text = await rows.allTextContents()
  const edge = () => rows.evaluateAll(lines => lines.map(line => line.getBoundingClientRect().right))
  const idle = await edge()
  expect(Math.max(...idle)).toBeLessThan(240)
  await expect.poll(edge).not.toEqual(idle)

  const plates = stream.locator(':scope > .ipod-outline, :scope > .stopwatch-outline')
  const frames = () => plates.evaluateAll(items => items.map(n => n.getBoundingClientRect().x))
  const first = await frames()
  expect(first).toHaveLength(2)
  await expect(stream.locator('.ipod-outline svg path')).toHaveCount(4)
  await expect(stream.locator('.stopwatch-outline :is(.cap-a,.cap-b,.cap-power)')).toHaveCount(3)
  await expect(stream.locator('.stopwatch-outline > circle')).toHaveCount(3)
  for (const plate of await plates.all()) await expect(plate.locator('.screen-sketch')).toBeVisible()
  await expect(page.locator('.housing .screen-sketch')).toHaveCount(0)
  await expect.poll(async()=> (await frames()).every((v,i)=>v !== first[i])).toBe(true)

  const wraps = () => stream.evaluate(el => {
    const boxes = Array.from(el.querySelectorAll('div'), line => line.getBoundingClientRect())
    return [...el.querySelectorAll(':scope > svg')].every((plate,i) => {
      const {top,bottom,left,right} = plate.getBoundingClientRect()
      const beside = boxes.filter(box => box.top < bottom && box.bottom > top)
      return left > 0 && beside.length > 2 && beside.every(box => i ? box.right < left : box.left > right)
    })
  })
  expect(await wraps()).toBe(true)

  const bending = () => rows.evaluateAll(lines => lines.filter(line =>
    Math.abs(new DOMMatrix(getComputedStyle(line).transform).m12) > .002
  ).map(line => line.getBoundingClientRect().top))
  await page.mouse.move(181,450)
  await expect.poll(async()=> (await bending()).length).toBeGreaterThan(3)
  expect((await bending()).every(y => Math.abs(y-450) < 130)).toBe(true)
  for (const plate of await plates.all()) {
    const box = (await plate.boundingBox())!
    await page.mouse.move(box.x + box.width*.75,box.y + box.height/2)
    await expect.poll(async()=> (await plate.boundingBox())!.x).toBeLessThan(box.x-2)
    expect(await wraps()).toBe(true)
  }
  await page.mouse.move(600,450)
  await expect.poll(bending).toEqual([])
  expect(await rows.allTextContents()).toEqual(text)

  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(rows.first()).toHaveCSS('will-change','auto')
  await expect(plates.first()).toHaveCSS('transform','none')
  const before = await edge(), still = await frames()
  await page.mouse.move(180,310)
  await page.mouse.move(180,540,{steps:6})
  expect(await edge()).toEqual(before)
  expect(await frames()).toEqual(still)
  await page.setViewportSize({width:390,height:844})
  await expect(stream).toBeHidden()
  await page.setViewportSize({width:1440,height:900})
  await expect(stream).toBeVisible()
  await expect(rows).toHaveText(text)
})

test('cover excerpts keep the highlighted phrases together and inside the trim',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const rows = page.locator('.cover-stream > div')
  for (const [width,height] of [[1440,900],[2560,1080],[568,320]]) {
    await page.setViewportSize({width,height})
    await page.goto('./')
    await expect(rows.first()).toBeAttached()
    const copy = (await rows.allTextContents()).join(' ').replace(/\s+/g,' ')
    expect(copy).toContain('Click Wheel')
    expect(copy).toContain('The clock takes its cue')
    expect(copy).not.toMatch(/Tab5|Rachel|Phoebe|Arcade|Press blue|WatchFace/)
    const accents = rows.locator('i')
    await expect(accents.first()).toHaveCSS('color','rgb(245, 110, 110)')
    const words = await accents.allTextContents()
    expect(words).toEqual(expect.arrayContaining(['three springs','a little crescent','twelve o’clock']))
    expect(words.join(' ')).not.toMatch(/iPod|Phoebe|Stopwatch/i)
    expect(await accents.evaluateAll(nodes => nodes.every(n => n.getBoundingClientRect().left >= 0))).toBe(true)
  }
})

test('the cover ink streaks first, dissolves locally, then reforms on leave',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  const start = Date.now()
  await page.clock.install({time:new Date(start)})
  await page.goto('./')
  const title = page.locator('h1 span').first()
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
  await expect(title).toHaveCSS('clip-path','none')
  await page.clock.pauseAt(new Date(start+60000))
  const dust = page.locator('.ink-dust canvas')
  const flecks = () => dust.evaluate((canvas:HTMLCanvasElement)=>{
    const {width,height} = canvas
    const pixels = canvas.getContext('2d')!.getImageData(0,0,width,height).data
    let count = 0
    for (let i=3;i<pixels.length;i+=4) if (pixels[i] > 127) count++
    return count
  })
  const offset = () => title.evaluate(el => new DOMMatrix(getComputedStyle(el,'::before').transform).m41)
  const box = (await title.boundingBox())!
  await page.mouse.move(box.x + .3*box.width,box.y + box.height/2)
  await page.clock.runFor(48)
  expect(await offset()).toBeGreaterThan(1)
  expect(await flecks()).toBe(0)
  await page.clock.runFor(740)
  expect(await offset()).toBeCloseTo(0,1)
  expect(await flecks()).toBeGreaterThan(1000)
  expect(await title.boundingBox()).toEqual(box)
  const lifts = await title.locator('i').evaluateAll(letters =>
    letters.map(el => -new DOMMatrix(getComputedStyle(el).transform).m42))
  expect(Math.max(...lifts)).toBeGreaterThan(3)
  expect(Math.max(...lifts)).toBeLessThan(7)
  expect(lifts.at(-1)).toBeCloseTo(0,2)
  const pattern = () => dust.evaluate((c:HTMLCanvasElement)=>c.toDataURL())
  const first = await pattern()
  await page.clock.runFor(420)
  expect(await pattern() !== first).toBe(true)

  // Include the gap in the games grid above Flight and the title behind the copy.
  for (const selector of ['.overprint:first-child','.cover-copy p','h1 span:last-child','.overprint:last-child']) {
    const line = page.locator(selector)
    const b = (await line.boundingBox())!
    await page.mouse.move(b.x + b.width/2,b.y + b.height/2)
    await page.clock.runFor(260)
    expect(await line.evaluate(el=>el.matches('[data-ink]') || !!el.querySelector('[data-ink]'))).toBe(true)
    expect(await line.boundingBox()).toEqual(b)
    const moved = await line.locator('i').evaluateAll(items=>items.map(el =>
      -new DOMMatrix(getComputedStyle(el).transform).m42))
    expect(Math.max(...moved)).toBeGreaterThan(.5)
    if (selector.startsWith('.overprint')) {
      const words = await line.locator('span').first().locator('i').allTextContents()
      expect(words).toEqual((await line.locator('span').first().textContent())!.split(' '))
      const shifts = moved.slice(0,words.length)
      expect(Math.max(...shifts)-Math.min(...shifts)).toBeGreaterThan(1)
      expect(Math.max(...moved)).toBeLessThan(4)
    }
  }
  await page.mouse.move(640,90)
  await page.clock.runFor(1400)
  await expect(dust).toHaveCount(0)
  await expect(page.locator('[data-ink]')).toHaveCount(0)
  const shifted = page.locator(':is(h1,.cover-copy) i[style*="transform"]')
  await expect(shifted).toHaveCount(0)
  await title.dispatchEvent('pointermove',{pointerType:'touch'})
  await expect(dust).toHaveCount(0)
  await page.mouse.move(box.x+80,box.y+80)
  await expect(dust).toHaveCount(1)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.clock.runFor(80)
  await page.mouse.move(box.x+110,box.y+80)
  await expect(dust).toHaveCount(0)
  await expect(shifted).toHaveCount(0)
  await expect(page.locator('[data-ink]')).toHaveCount(0)
})

test('the cover grain reaches the full stream and all three playable slots',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  const dust = page.locator('.ink-dust canvas')
  const game = page.locator('.cover-game')
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(page.locator('.cover-stream')).toHaveCSS('clip-path','none')
  const follows = async (x:number,y:number) => {
    await page.mouse.move(x,y)
    await expect.poll(async()=>{
      const box = await dust.boundingBox()
      return box && Math.hypot(box.x + box.width/2 - x,box.y + box.height/2 - y)
    }).toBeLessThan(4)
  }
  await follows(76,54)
  await expect(dust).toHaveCSS('pointer-events','none')
  await follows(124,848)
  await follows(115,416)
  const coverage = () => dust.evaluate((c:HTMLCanvasElement)=>{
    const {data} = c.getContext('2d')!.getImageData(0,0,c.width,c.height)
    let alpha = 0
    for (let i=3;i<data.length;i+=4) alpha += data[i]
    return alpha / (255*c.width*c.height)
  })
  for (const slot of ['Trail','Flight','Stack']) {
    const frame = page.locator(`.cover-games [data-slot="${slot}"]`)
    const {x,y,width,height} = (await frame.boundingBox())!
    await follows(x+width/2,y+height/2)
    await expect.poll(coverage).toBeLessThan(.065)
    await page.mouse.click(x+width/2,y+height/2)
    await expect(frame.locator('.cover-game')).toHaveAttribute('data-state','auto')
  }
  await game.click()
  await expect(game).toHaveAttribute('data-state','manual')
  await expect.poll(coverage).toBeLessThan(.015)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(dust).toHaveCount(0)
  await page.mouse.move(94,100)
  await expect(dust).toHaveCount(0)
})

test('chapter letters move locally through the paper grain without shifting the line',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  for (const slug of ['ipod','tab5','monica','rachel','phoebe','stopwatch','arcade']) {
    await page.goto('./#'+slug)
    const chapter = page.locator('.enhanced:not(.typesetting) #' + slug)
    const title = chapter.locator('.display > span')
    await expect(title).toBeVisible()
    const box = (await title.boundingBox())!
    const text = (await title.textContent())!
    const letters = title.locator('[data-letter]')
    // The end of Stopwatch sits over the empty portion of the device column.
    const x = box.x+box.width*(slug==='stopwatch' ? .78 : .45)
    const y = box.y+box.height*.48
    await page.mouse.move(x,y)
    const grain = title.locator('.ink-dust canvas')
    const paper = await chapter.evaluate(el=>getComputedStyle(el).backgroundColor)
    await expect.poll(()=>grain.evaluate((c:HTMLCanvasElement)=>{
      const {data} = c.getContext('2d')!.getImageData(0,0,c.width,c.height)
      for (let i=0;i<data.length;i+=4) {
        if (data[i+3]===255) return `rgb(${data[i]}, ${data[i+1]}, ${data[i+2]})`
      }
    })).toBe(paper)
    expect(await letters.evaluateAll(nodes=>nodes.map(el=>el.getAttribute('data-letter')).join(''))).toBe(text)
    const lifts = () => letters.evaluateAll(nodes=>nodes.map(el=>
      -new DOMMatrix(getComputedStyle(el).transform).m42))
    await expect.poll(async()=>Math.max(...await lifts())).toBeGreaterThan(3)
    expect(Math.min(...await lifts())).toBeLessThan(1)
    await expect(title).toHaveText(text)
    expect(await title.boundingBox()).toEqual(box)
    if (slug==='stopwatch') {
      await page.mouse.wheel(0,90)
      await expect.poll(()=>chapter.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
      await expect(grain).toHaveCount(0)
      await expect(letters).toHaveCount(0)
      await page.mouse.move(x-20,y-50)
      await expect(grain).toHaveCount(1)
    }
    await page.mouse.move(50,60)
    if (slug === 'arcade') {
      await expect(letters).toHaveCount(0)
      expect(await title.boundingBox()).toEqual(box)
      await title.dispatchEvent('pointermove',{pointerType:'touch',clientX:x,clientY:y})
      await expect(letters).toHaveCount(0)
    }
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('#arcade .display > span').hover()
  await expect(page.locator('.ink-dust')).toHaveCount(0)
  await expect(page.locator('.display [data-letter]')).toHaveCount(0)
})

test('the overprint travels on device pixels throughout a turn',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  const frames = await page.locator('.cover-copy').evaluate(async copy=>{
    const values:number[][] = []
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:310,bubbles:true,cancelable:true}))
    for (let i=0;i<32;i++) {
      await new Promise(requestAnimationFrame)
      const matrix = new DOMMatrix(getComputedStyle(copy).transform)
      values.push([matrix.m41*devicePixelRatio,matrix.m42*devicePixelRatio])
    }
    return values
  })
  expect(new Set(frames.map(([x])=>x)).size).toBeGreaterThan(2)
  for (const position of frames.flat()) expect(position).toBeCloseTo(Math.round(position),3)
})

test('a light step holds its preview and the next step continues from there',async ({page})=>{
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  const clips = await page.evaluate(async ()=>{
    const section = document.querySelector<HTMLElement>('#ipod')!
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}))
    const clips = []
    for (let i=0; i<7; ++i) {
      await new Promise(requestAnimationFrame)
      clips.push(section.style.clipPath)
    }
    return clips
  })
  expect(new Set(clips).size).toBeGreaterThan(3)
  // With 600px per turn, 100px reaches the end of the initial 50px arc.
  const radius = () => page.locator('#ipod').evaluate(el=>parseFloat(el.style.clipPath.slice(7)))
  await expect.poll(radius).toBeGreaterThan(50)
  await expect(page.locator('main')).toHaveAttribute('data-navigation','preview')
  await expect(page.locator('.device[data-ready]')).toHaveCount(0)
  await expect(page.locator('.current')).toHaveText('Cover')
  // 330px on its own would stop well short of the 70% arrival threshold.
  await page.mouse.wheel(0,330)
  await expect(page).toHaveURL(/#ipod$/)
  await expect(page.locator('#ipod article h2')).toHaveCount(1)
  await expect(page.locator('#ipod article p').first()).toHaveCSS('clip-path','none')
  await expect(page.locator('#ipod')).toBeFocused()
})

test('a long wheel tail is consumed while the destination is usable',async ({page})=>{
  await page.setViewportSize({width:1920,height:1080})
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  const data = await page.evaluate(async ()=>{
    const previous = history.length
    const steps = [200,190,180,170,160,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]
    const chapter = document.querySelector<HTMLElement>('#ipod')!
    let arrived = false, consumed = true
    // Keep sending the inertia tail through the independent landing.
    for (let i = 0; i < 150; i++) {
      const deltaY = steps[i] ?? 1
      await new Promise(requestAnimationFrame)
      if (!chapter.inert && location.hash === '#ipod') arrived = true
      const handled = !document.body.dispatchEvent(
        new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
      if (arrived && !handled) consumed = false
      if (arrived && i >= steps.length) break
    }
    return {arrived,consumed,entries:history.length-previous,offset:chapter.scrollTop}
  })
  expect(data).toEqual({arrived:true,consumed:true,entries:1,offset:0})
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
  await expect(page.locator('.device[data-ready]')).toHaveCount(1)
  await page.waitForTimeout(200)
  await page.mouse.move(1260,560)
  await page.mouse.wheel(0,160)
  await expect.poll(()=>page.locator('#ipod').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
})

test('motion preference can finish one card throw and clear idle effects',async ({page})=>{
  await page.goto('./#arcade')
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('#arcade .switch').click()
  await expect(deck).toHaveAttribute('data-moving','switch')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(deck).toHaveAttribute('data-face','0')
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  await page.keyboard.press('ArrowUp')
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.waitForTimeout(450)
  await expect(deck).toHaveAttribute('data-face','0')
  await expect(page.locator('#arcade .board').first()).toHaveCSS('translate','none')
  await expect(page.locator('#arcade .board').first()).toHaveCSS('will-change','auto')
  await expect(page.locator('.count')).toHaveText('8/9')
})

test('interrupted turns leave no stale animation or offstage simulation',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  await page.locator('.cover-board').click()
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','manual')
  await page.keyboard.press('a')
  await page.keyboard.press('PageDown')
  await expect(page.locator('html')).toHaveAttribute('data-busy','')
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(640)
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','manual')
  await expect(page.locator('.device[data-ready]')).toHaveCount(0)
  await expect(page.locator('h1 span').first()).toHaveCSS('opacity','1')
  await expect(page.locator('html')).not.toHaveAttribute('data-busy','')
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#ipod$/)
  await page.locator('.brand').click()
  await page.goBack()
  await page.waitForTimeout(650)
  await expect(page.locator('#cover')).toBeVisible()
  await expect(page.locator('.device[data-ready]')).toHaveCount(0)
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
})

test('the incoming title, note and panel move together without animating their contents',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.enhanced #cover .cover-game[data-state=auto]')
  const isolated = await page.evaluate(async ()=>{
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:110,bubbles:true,cancelable:true}))
    const page = document.querySelector<HTMLElement>('#ipod')!
    const elements = [...document.querySelectorAll<HTMLElement>('h1 span,.cover-games,.deck,.display span,article > *')]
    const layers = [...page.querySelectorAll<HTMLElement>('[data-layer]')]
    for (let i = 0; i < 6; i++) {
      await new Promise(requestAnimationFrame)
      if (!page.style.clipPath.startsWith('circle(')) return false
      if (elements.some(el => el.style.opacity || el.style.clipPath || el.style.transform)) return false
      const shift = layers[0].style.transform
      if (!shift || layers.some(el => el.style.opacity || el.style.clipPath || el.style.transform !== shift)) return false
    }
    return true
  })
  expect(isolated).toBe(true)
})

test('the Stopwatch title and grain stay beside the case while reading', async ({page})=>{
  await page.setViewportSize({width:1024,height:870})
  await page.goto('./#stopwatch')
  const watch = page.locator('#stopwatch .device')
  await expect(watch).toHaveAttribute('data-ready','')
  const word = page.locator('#stopwatch .display span')
  await expect(word).toHaveCSS('mask-composite', /subtract/)
  const maskY = () => word.evaluate(el=>{
    const y = getComputedStyle(el).maskPosition.split(',').at(-1)!.trim().split(' ').at(-1)!
    return el.getBoundingClientRect().top + parseFloat(y)
  })
  const atRest = await maskY()
  const top = (await word.boundingBox())!.y
  const result = await word.evaluate(async el=>{
    const face = el.closest('section')!.querySelector<HTMLElement>('.housing')!
    const poses = new Set<string>()
    const masks = new Set<string>()
    for (let i=0;i<8;i++) {
      await new Promise(requestAnimationFrame)
      masks.add(getComputedStyle(el).maskPosition)
      poses.add(face.style.transform)
    }
    return poses.size > 1 && masks.size === 1 && el.getAnimations().length === 0
  })
  expect(result).toBe(true)
  await page.locator('#stopwatch').evaluate(el=>el.scrollTop=50)
  await expect(page.locator('#stopwatch')).toHaveJSProperty('scrollTop',50)
  expect((await word.boundingBox())!.y).toBeCloseTo(top,1)
  await expect.poll(maskY).toBeCloseTo(atRest,1)
  await page.emulateMedia({reducedMotion:'reduce'})
  // Wait for WebKit to apply the preference before starting a new turn.
  await expect(watch.locator('.housing')).toHaveCSS('transform','none')
  await page.locator('#stopwatch').evaluate(el=>el.scrollTop=90)
  await expect.poll(maskY).toBeCloseTo(atRest,1)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#arcade$/)
  await page.goBack()
  await expect(page.locator('#stopwatch')).toBeFocused()
  await expect.poll(maskY).toBeCloseTo(atRest,1)
  expect((await word.boundingBox())!.y).toBeCloseTo(top,1)
  await page.setViewportSize({width:390,height:844})
  await expect(word).toHaveCSS('mask-image','none')
})

test('each chapter previews a floating frame at the final panel size',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  for (const id of ['ipod','tab5','monica','rachel','phoebe','stopwatch','arcade']) {
    const panel = page.locator('#'+id+' .device-anchor')
    const frame = panel.locator('.panel-placeholder')
    await page.evaluate(()=>document.body.dispatchEvent(new WheelEvent('wheel',{
      deltaY:innerHeight * .8 * .65, bubbles:true, cancelable:true,
    })))
    await expect(page.locator('main')).toHaveAttribute('data-navigation','held')
    await expect(frame).toBeVisible()
    await expect(frame).toHaveCSS('pointer-events','none')
    await expect(panel.locator('.device,.deck')).toHaveCSS('opacity','0')
    await expect(panel).not.toHaveAttribute('data-started','')
    for (const viewport of [{width:390,height:844},{width:1280,height:750}]) {
      await page.setViewportSize(viewport)
      const preview = await frame.evaluate(async (el:HTMLElement)=>{
        const panel = el.parentElement!
        const box = panel.querySelector<HTMLElement>('.device,.deck')!
        // Include the two exposed card edges in the Arcade preview.
        const step = parseFloat(getComputedStyle(box).getPropertyValue('--fan-step')) || 0
        const width = parseFloat(getComputedStyle(box).width) * (1 + 2 * step/100)
        const face = panel.querySelector<HTMLElement>('.housing,.tablet,.board[data-depth="0"]')!
        const poses = new Set<string>()
        const pose = (item:HTMLElement) => [item.style.transform,item.style.translate,item.style.rotate].join(' ')
        for (let i=0; i<5; i++) {
          await new Promise(requestAnimationFrame)
          if (pose(el)!==pose(face)) return false
          poses.add(pose(el))
        }
        return poses.size > 1 && Math.abs(el.offsetWidth-width) <= 1 &&
          Math.abs(el.offsetHeight-box.offsetHeight) <= 1
      })
      expect(preview, id + ' at ' + viewport.width).toBe(true)
    }
    await page.keyboard.press('PageDown')
    await expect(panel).toHaveAttribute('data-started','')
    await expect(frame).toBeHidden()
  }
})

for (const forward of [true,false]) {
  test('the same spread and panel retrace a turn starting '+(forward?'below':'above'),async ({page})=>{
    await page.setViewportSize({width:1280,height:750})
    await page.goto(forward ? './#monica' : './#rachel')
    const base = page.locator('#monica')
    const overlay = page.locator('#rachel')
    const main = page.locator('main')
    await expect(page.locator('section:not([hidden]) .housing')).not.toHaveCSS('transform','none')
    const scrub = async (deltaY:number, phase = 'held') => {
      await page.evaluate(deltaY => document.body.dispatchEvent(
        new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY})),deltaY)
      await expect(main).toHaveAttribute('data-navigation',phase)
    }
    const pose = () => overlay.locator('.device').evaluate(device => {
      const m = new DOMMatrix(getComputedStyle(device).transform)
      return {x:m.m41, y:m.m42, scale:m.m11}
    })
    const shift = (page = base) => page.locator('.device-anchor').evaluate(spread => {
      const m = new DOMMatrix(getComputedStyle(spread).transform)
      return {x:m.m41,y:m.m42}
    })
    // A full turn spans 600 wheel pixels. Approach the same midpoint from
    // either end. Only the upper page ever owns a scaling device.
    await scrub(forward ? 300 : -300)
    await expect(page.locator('.device[data-ready]')).toHaveCount(1)
    const incoming = forward ? overlay : base
    const outgoing = forward ? base : overlay
    await expect(incoming.locator('.device-anchor')).not.toHaveAttribute('data-started','')
    if (!forward) await expect(incoming.locator('.wreath')).toBeDisabled()
    else await expect(incoming.locator('.first-frame')).toBeHidden()
    await expect(outgoing.locator('.device')).toHaveAttribute('data-ready','')
    const handheld = await overlay.locator('canvas').elementHandle()
    const watch = await base.locator('canvas').elementHandle()
    await expect(overlay.locator('.device')).toHaveCSS('opacity','0')
    const behind = await pose()
    const paper = await shift()
    const upper = await shift(overlay)
    expect(paper.x).toBeLessThan(0)
    expect(paper.y).toBeLessThan(0)
    expect(upper.x).toBeGreaterThan(0)
    expect(upper.y).toBeGreaterThan(0)
    expect(upper.x - paper.x).toBeCloseTo(25.6, 1)
    expect(upper.y - paper.y).toBeCloseTo(15, 1)
    expect(Math.abs(paper.x)).toBeLessThan(32)
    expect(Math.abs(paper.y)).toBeLessThan(20)
    expect(behind.x).toBe(0)
    expect(behind.y).toBeGreaterThan(0)
    expect(behind.scale).toBeLessThan(.95)
    await expect(overlay.locator('.panel-placeholder')).toBeVisible()
    await expect(base.locator('.device')).toHaveCSS('transform','none')
    await expect(overlay.locator('.spread')).toHaveCSS('transform','none')
    const phase = forward ? 'held' : 'preview'
    await scrub(110,phase)
    expect((await shift(overlay)).x).toBeLessThan(upper.x)
    expect((await shift(overlay)).y).toBeLessThan(upper.y)
    if (forward) expect(await pose()).toEqual(behind)
    else await expect.poll(pose).toEqual({x:0,y:0,scale:1})
    // Hold a finger just past the threshold. The case can land while the
    // paper stays under the finger. Cancelling restores the earlier hold.
    await page.evaluate(() => {
      for (const [type,clientY] of [['touchstart',300],['touchmove',270]] as const) {
        const event = new Event(type,{bubbles:true,cancelable:true})
        Object.defineProperty(event,'touches',{value:[{clientX:10,clientY}]})
        document.body.dispatchEvent(event)
      }
    })
    await expect.poll(pose).toEqual({x:0,y:0,scale:1})
    await expect(overlay.locator('.device')).toHaveCSS('opacity','1')
    await expect(overlay.locator('.panel-placeholder')).toBeHidden()
    await expect(incoming.locator('.housing')).not.toHaveCSS('transform','none')
    await expect(incoming.locator('.device-anchor')).not.toHaveAttribute('data-started','')
    await expect(outgoing.locator('.housing')).not.toHaveCSS('transform','none')
    expect((await shift()).x).toBeLessThan(paper.x)
    await expect(main).toHaveJSProperty('inert',true)
    await page.evaluate(()=>document.body.dispatchEvent(new Event('touchcancel',{bubbles:true})))
    await expect(main).toHaveAttribute('data-navigation',phase)
    await scrub(-110)
    await expect.poll(pose).toEqual(behind)
    await expect(overlay.locator('.panel-placeholder')).toBeVisible()
    expect(await shift()).toEqual(paper)
    expect(await shift(overlay)).toEqual(upper)
    await page.setViewportSize({width:390,height:844})
    expect(await pose()).toMatchObject({x:0,scale:behind.scale})
    expect((await pose()).y).toBeGreaterThan(0)
    await page.setViewportSize({width:1280,height:750})
    await expect.poll(pose).toEqual(behind)
    await expect.poll(()=>shift(overlay)).toEqual(upper)
    for (const node of [watch,handheld]) expect(await node.evaluate(el => el.isConnected)).toBe(true)
    await page.keyboard.press(forward ? 'PageDown' : 'PageUp')
    await expect(main).toHaveAttribute('data-navigation','settled')
    await expect(incoming.locator('.device')).toHaveAttribute('data-ready','')
    // Both devices swap their canvas when starting or releasing MooncakeUI.
    expect(await handheld.evaluate(el => el.isConnected)).toBe(false)
    expect(await watch.evaluate(el => el.isConnected)).toBe(false)
    await expect(outgoing.locator('.device')).not.toHaveAttribute('data-ready','')
    await expect(overlay.locator('.device')).toHaveCSS('transform','none')
    await expect(overlay.locator('.device-anchor')).toHaveCSS('clip-path','none')
    await expect(overlay.locator('.device-anchor')).toHaveCSS('transform','none')
    await expect(base.locator('.device-anchor')).toHaveCSS('transform','none')
  })
}

test('the panel rises and settles without overshoot after a fast wipe',async ({page})=>{
  await page.setViewportSize({width:1280,height:750})
  await page.goto('./#ipod')
  await page.waitForSelector('#ipod .device[data-ready]')
  const frames = await page.evaluate(async () => {
    const paper = document.querySelector<HTMLElement>('#tab5')!
    const panel = paper.querySelector('.device')!
    const main = document.querySelector('main')!
    const player = document.querySelector<HTMLElement>('#ipod .housing')!
    const frames = []
    document.body.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:1150}))
    for (let i=0; i<240; i++) {
      await new Promise(requestAnimationFrame)
      const m = new DOMMatrix(getComputedStyle(panel).transform)
      frames.push({clip:paper.style.clipPath,x:m.m41,y:m.m42,roll:m.m12,busy:main.inert,player:player.style.transform,
        alpha:Number(getComputedStyle(panel).opacity),scale:Math.hypot(m.m11,m.m12),
        started:!!paper.querySelector('[data-started]')})
      if (frames.at(-1)!.started) break
    }
    return frames
  })
  const last = frames.filter(f => f.busy).at(-1)!
  const landing = frames.filter(f => f.busy && f.clip === last.clip && f.scale < 1)
  expect(new Set(landing.map(f=>f.scale)).size).toBeGreaterThan(5)
  expect(frames.some(f=>f.started && f.busy)).toBe(false)
  expect(frames.some(f=>f.alpha > .1 && f.alpha < .9 && f.scale < .99)).toBe(true)
  expect(frames.every(f=>f.x === 0 && f.roll === 0)).toBe(true)
  expect(frames.some(f=>f.alpha > .4 && f.y > 10)).toBe(true)
  const rise = frames.slice(frames.findIndex(f=>f.alpha > 0 && f.alpha < 1))
  expect(rise.every((f,i)=>f.scale <= 1 && f.y >= 0 &&
    (!i || (f.scale >= rise[i-1].scale && f.y <= rise[i-1].y)))).toBe(true)
  expect(frames.at(-1)).toMatchObject({started:true,scale:1,y:0})
  expect(new Set(frames.filter(f=>f.busy).map(f=>f.player)).size).toBeGreaterThan(5)
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('#tab5 .lcd')).toHaveCSS('opacity','1')
})

test('reversing a keyboard turn keeps the current pair and the live Tab5',async ({page})=>{
  await page.goto('./#tab5')
  await page.waitForSelector('#tab5 .device[data-ready]')
  const screen = await page.locator('#tab5 iframe').elementHandle()
  const entries = await page.evaluate(() => history.length)
  await page.keyboard.press('PageDown')
  await page.waitForFunction(() => document.querySelector('.count')?.textContent === '4/9')
  await expect(page.locator('.current')).toHaveText('Monica')
  await page.keyboard.press('PageUp')
  await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('.current')).toHaveText('Tab5')
  await expect(page.locator('#monica')).toBeHidden()
  expect(await screen.evaluate(el => el.isConnected)).toBe(true)
  expect(await page.evaluate(() => history.length)).toBe(entries)
})

test('both cover squares tilt inside stable hit areas and only the active game floats',async ({page})=>{
  await page.goto('./')
  const game = page.locator('.cover-game')
  const board = game.locator('.cover-board')
  const face = board.locator('.faces')
  const field = board.locator('.board')
  const empty = page.locator('.cover-games .empty-frame')
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(field).not.toHaveCSS('translate','none')
  await expect(field).not.toHaveCSS('rotate','none')
  await page.evaluate(()=>document.fonts.ready)
  const bounds = (await board.boundingBox())!
  const frames = () => empty.evaluateAll(els=>els.map(el=>el.getBoundingClientRect().toJSON()))
  const fixed = await frames()
  const tilt = (surface = face) => surface.evaluate(el=>{
    const m = new DOMMatrix(getComputedStyle(el).transform)
    return [Math.sign(m.m13), Math.sign(m.m23)]
  })
  await page.mouse.move(bounds.x+bounds.width*.2,bounds.y+bounds.height*.2)
  await expect.poll(()=>tilt()).toEqual([1,1])
  await page.keyboard.press('a')
  await expect(game).toHaveAttribute('data-state','manual')
  const keys = field.locator('.cover-controls')
  await expect(keys).toBeVisible()
  await expect(field.locator('.playfield')).toBeVisible()
  const guide = await keys.boundingBox()
  await page.mouse.move(bounds.x+bounds.width*.8,bounds.y+bounds.height*.8)
  await expect.poll(()=>tilt()).toEqual([-1,-1])
  await expect.poll(()=>keys.boundingBox()).not.toEqual(guide)
  const square = empty.first()
  const cross = square.locator('svg')
  await expect(cross).toHaveCSS('transform','none')
  const corner = (fraction:number) => square.hover({position:{x:bounds.width*fraction,y:bounds.height*fraction}})
  await corner(.2)
  await expect.poll(()=>tilt(cross)).toEqual([1,1])
  await corner(.8)
  await expect.poll(()=>tilt(cross)).toEqual([-1,-1])
  await expect(empty.last().locator('svg')).toHaveCSS('transform','none')
  await expect(face).toHaveCSS('transform','none')
  await expect(field).not.toHaveCSS('translate','none')
  expect(await frames()).toEqual(fixed)
  expect(await board.boundingBox()).toEqual(bounds)
  const drifting = await keys.boundingBox()
  await expect.poll(()=>keys.boundingBox()).not.toEqual(drifting)
  const wide = empty.last()
  await wide.hover({position:{x:10,y:8}})
  await expect.poll(()=>tilt(wide.locator('svg'))).toEqual([1,1])
  await expect(cross).toHaveCSS('transform','none')
  await corner(.2)
  await expect(cross).not.toHaveCSS('transform','none')
  await square.click()
  await expect(cross).toHaveCSS('transform','none')
  await corner(.8)
  await expect(cross).not.toHaveCSS('transform','none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(cross).toHaveCSS('transform','none')
  await expect(field).toHaveCSS('translate','none')
  await expect(field).toHaveCSS('rotate','none')
  await expect(field).toHaveCSS('will-change','auto')
})

test('the deck tilts toward the pointer and settles on leave or reduced motion',async ({page})=>{
  await page.goto('./#arcade')
  await page.waitForSelector('#arcade .deck[data-state=auto]')
  await expect(page.locator('.controls,.directions')).toHaveCount(0)
  const cards = page.locator('#arcade .cards')
  const b = (await cards.boundingBox())!
  const pose = () => page.locator('#arcade .faces').evaluate(el => {
    const t = new DOMMatrix(getComputedStyle(el).transform)
    return [Math.sign(t.m13), Math.sign(t.m23)]
  })
  await page.mouse.move(b.x+b.width*.2,b.y+b.height*.2)
  await expect.poll(pose).toEqual([1,1])
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('#arcade .deck')).toHaveAttribute('data-state','manual')
  await expect(cards).toHaveCSS('outline-style','none')
  expect(await pose()).toEqual([1,1])
  await page.mouse.move(b.x+b.width*.8,b.y+b.height*.8)
  await expect.poll(pose).toEqual([-1,-1])
  await page.mouse.move(10,10)
  await expect(page.locator('#arcade .faces')).toHaveCSS('transform','none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.mouse.move(b.x+b.width*.2,b.y+b.height*.2)
  await expect(page.locator('#arcade .faces')).toHaveCSS('transform','none')
})
