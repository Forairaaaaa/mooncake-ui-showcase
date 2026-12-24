import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

test('Hello closes the issue and opens both profiles from their icons and labels',async ({page, context})=>{
  const downloads:string[] = []
  page.on('request', request => {
    if (request.url().includes('.wasm')) downloads.push(request.url())
  })
  await page.goto('./#hello')
  const hello = page.locator('#hello')
  await expect(page.locator('.current')).toHaveText('Hello')
  await expect(page.locator('.count')).toHaveText('9/9')
  await expect(hello.getByRole('heading',{level:2})).toHaveText('Hello')
  await expect(hello.locator('.signature')).toHaveText('Forairaaaaa')
  await expect(hello.locator('.portrait img')).toHaveJSProperty('naturalWidth',886)
  expect(downloads).toEqual([])
  for (const [name,href] of [['GitHub','https://github.com/Forairaaaaa'],['BiliBili','https://space.bilibili.com/35053144']]) {
    const link = hello.getByRole('link',{name})
    await expect(link).toHaveAttribute('href',href)
    await context.route(href, route=>route.fulfill({body:'Profile', contentType:'text/html'}))
    const frame = hello.locator('.social').filter({hasText:name})
    const label = link.locator('span')
    for (const part of ['small','small svg']) {
      const box = (await frame.locator(part).boundingBox())!
      const x = box.x+box.width/2, y = box.y+box.height/2
      await page.mouse.move(x,y)
      await expect(label).toHaveCSS('text-decoration-line','none')
      expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('a') == null,[x,y])).toBe(true)
      await page.mouse.click(x,y)
      expect(context.pages()).toHaveLength(1)
    }
    for (const part of ['svg','span']) {
      // Click the live centre of each mark while the group is floating.
      const box = (await link.locator(part).boundingBox())!
      const x = box.x+box.width/2, y = box.y+box.height/2
      await page.mouse.move(x,y)
      await expect(label).toHaveCSS('text-decoration-line','underline')
      const opened = page.waitForEvent('popup')
      await page.mouse.click(x,y)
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

test('touch taps on notes, arrows and whitespace do not snap to social links',async ({browser,baseURL})=>{
  const page = await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
  await page.goto(baseURL+'#hello')
  await page.waitForSelector('#hello .stream-line')
  await page.evaluate(()=>{
    document.querySelectorAll<HTMLAnchorElement>('.profile a').forEach(link=>{
      link.addEventListener('click',event=>{
        if (!event.defaultPrevented) link.dataset.taps = String(Number(link.dataset.taps ?? 0)+1)
        event.preventDefault()
      })
    })
  })
  for (const frame of await page.locator('.social').all()) {
    const link = frame.locator('a')
    for (const part of ['small','small svg','a']) {
      const box = (await frame.locator(part).boundingBox())!
      await page.touchscreen.tap(part==='a'?box.x-12:box.x+box.width/2,box.y+box.height/2)
    }
    await expect(link).not.toHaveAttribute('data-taps')
    for (const [part,count] of [['svg','1'],['span','2']]) {
      const box = (await link.locator(part).boundingBox())!
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2)
      await expect(link).toHaveAttribute('data-taps',count)
    }
  }
  await page.close()
})

test('the portrait credit opens the official character profile',async ({page,context})=>{
  const href = 'https://bocchi.rocks/tv/character/hitori.html'
  await context.route(href,route=>route.fulfill({body:'Hitori Gotoh',contentType:'text/html'}))
  await page.goto('./#hello')
  const link = page.getByRole('link',{name:'Bocchi',exact:true})
  await expect(link).toHaveAttribute('href',href)
  await expect(link).toHaveCSS('color','rgb(68, 68, 68)')
  await expect(link).toHaveCSS('font-family',/Lora/)
  for (const [width,height] of [[1145,545],[390,844]]) {
    await page.setViewportSize({width,height})
    await expect(link).toBeInViewport({ratio:1})
    const box = (await link.boundingBox())!
    const profile = page.waitForEvent('popup')
    await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
    const tab = await profile
    await expect(tab).toHaveURL(href)
    await tab.close()
    await expect(page).toHaveURL(/#hello$/)
  }
})

test('the name advances the portrait within its normal drift without shifting the layout',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#hello')
  const name = page.getByRole('button',{name:/Forairaaaaa/})
  const art = page.locator('.portrait-mark')
  await expect(name).toBeEnabled()
  await expect(page.locator('.stream-line').first()).toBeVisible()
  const frame = await page.locator('.portrait').boundingBox()
  const start = await name.boundingBox()
  const read = () => art.evaluate(el=>{
    const [x,y] = el.style.translate.split(' ').map(value=>parseFloat(value))
    return [x||0,y||0]
  })
  const distances:number[] = []
  for (const activate of [()=>name.click(),()=>name.press('Enter'),()=>name.press('Space')]) {
    const [x,y] = await read()
    await activate()
    await page.waitForTimeout(180)
    const [left,top] = await read()
    distances.push(Math.hypot(x-left,y-top))
    expect(Math.abs(left)).toBeLessThan(1.3)
    expect(Math.abs(top)).toBeLessThan(2.2)
    await expect(art).toHaveCSS('transform','none')
    await expect(art).toHaveCSS('scale','none')
  }
  expect(Math.max(...distances)).toBeGreaterThan(.7)
  expect(await name.boundingBox()).toEqual(start)
  expect(await page.locator('.portrait').boundingBox()).toEqual(frame)
  await expect(page).toHaveURL(/#hello$/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(name).toBeDisabled()
  await expect(art).toHaveCSS('translate','none')
})

test('the portrait lifts, tilts and shows the paper grain even at its centre',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#hello')
  const frame = page.locator('.portrait')
  const img = frame.locator('.portrait-mark')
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
  for (const frame of await page.locator('#hello .display > span, .byline, .social').all()) {
    const before = await frame.boundingBox()
    await frame.hover()
    await expect(frame.locator('.ink-dust canvas')).toHaveCount(1)
    await expect.poll(()=>frame.locator('[data-letter]').evaluateAll(nodes=>
      Math.max(...nodes.map(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)))).toBeGreaterThan(1)
    expect(await frame.boundingBox()).toEqual(before)
  }
  for (const link of await page.locator('.social').all()) {
    const icon = link.locator('.profile-label svg')
    const lift = () => icon.evaluate(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)
    const box = await link.boundingBox()
    await link.hover()
    await expect(link.locator('.ink-dust')).toHaveCSS('opacity','0.28')
    await expect.poll(lift).toBeGreaterThan(1.5)
    const mark = (await icon.boundingBox())!
    await page.mouse.move(mark.x+mark.width/2,mark.y+mark.height/2)
    await expect.poll(lift).toBeGreaterThan(3)
    expect(await link.boundingBox()).toEqual(box)
    await page.mouse.move(20,80)
    await expect(icon).toHaveCSS('transform','none')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.locator('.social').first().hover()
  await expect(page.locator('.profile-label svg').first()).toHaveCSS('transform','none')
  await expect(page.locator('#hello [data-letter], .ink-dust')).toHaveCount(0)
})

test('a fast sweep lets the previous letters and icons settle across different surfaces',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  const start = Date.now()
  await page.clock.install({time:new Date(start)})
  await page.goto('./#hello')
  await page.waitForSelector('#hello .stream-line')
  await page.clock.pauseAt(new Date(start+60000))
  const hello = page.locator('#hello')
  const point = async (selector:string)=>{
    const box = (await hello.locator(selector).first().boundingBox())!
    await page.mouse.move(box.x+box.width/2,box.y+box.height/2)
  }
  const lift = (selector:string)=>hello.locator(selector).evaluateAll(nodes=>
    Math.max(0,...nodes.map(el=>-new DOMMatrix(getComputedStyle(el).transform).m42)))
  // Start on a tilted signature and sweep away before the next frame.
  await hello.locator('.byline .profile-mark').evaluate(el=>{ el.style.rotate = '1.5deg' })
  await point('.signature')
  const baseline = await hello.locator('.signature [data-letter]').evaluateAll(nodes=>
    nodes.map(el=>parseFloat(el.style.top)))
  expect(baseline.length).toBeGreaterThan(1)
  expect(Math.max(...baseline) - Math.min(...baseline)).toBeLessThan(.1)
  await point('.display span')
  await page.clock.runFor(32)
  await expect(hello.locator('.byline .ink-dust')).toHaveCount(0)
  for (const [from,to,mark] of [
    ['.display span','.project-stream .stream-line','.display [data-letter]'],
    ['.profile-github a','.profile-bilibili a','.profile-github a svg'],
  ]) {
    await point(from)
    await page.clock.runFor(550)
    const raised = await lift(mark)
    expect(raised).toBeGreaterThan(1)
    await point(to)
    await page.clock.runFor(32)
    expect(await lift(mark)).toBeGreaterThan(raised*.7)
    await page.clock.runFor(260)
    expect(await lift(mark)).toBeLessThan(raised*.2)
  }
  await point('.profile-github a')
  await page.clock.runFor(48)
  await expect(hello.locator('.profile-github .ink-dust')).toHaveCount(1)
  await page.mouse.move(12,12)
  await page.clock.runFor(1500)
  await expect(hello.locator('.ink-dust, [data-letter], [data-ink]')).toHaveCount(0)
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

test('the illustrated stream preserves the printed copy and wraps around every drawing',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  const response = await page.goto('./#hello')
  const hello = page.locator('#hello')
  const printed = await page.evaluate(html=>{
    const doc = new DOMParser().parseFromString(html,'text/html')
    return Array.from(doc.querySelectorAll('.bio, [data-project] p'),el=>el.textContent)
  },await response!.text())
  const projects = hello.locator('[data-project]')
  const catalogue: {name:string,copy:string}[] = JSON.parse(
    readFileSync('drafts/hello/projects.js','utf8').replace(/^const projects\s*=\s*/,''))
  for (const project of catalogue) {
    if (project.name === 'Lucy') continue
    if (project.name === 'Chappie-Core' || project.name === 'Monica') {
      const excerpt = printed.find(text=>text?.startsWith(project.name+' '))!
      expect(project.copy.startsWith(excerpt)).toBe(true)
      expect(excerpt.split('. ')).toHaveLength(2)
    } else expect(printed).toContain(project.copy)
  }
  await expect(hello.locator('.stream-line').first()).toBeVisible()
  await expect(hello.locator('.profile small svg[aria-hidden=true]')).toHaveCount(4)
  await expect(hello.locator('.portrait-note')).toHaveText('This is my drawing of Bocchi.')
  await expect(hello.locator('a')).toHaveCount(3)
  await expect(projects.locator('em')).toHaveText([
    'Chappie-Core','Monica','Rachel','Phoebe','Rebecca','Regina','E-pico',
    'Chappie-II','A-Pocket','Peak-T2','E-LCD2','Lucy','Ruby','RidgeDash',
  ])
  expect(printed.slice(1).join(' ')).not.toMatch(/\b(she|he|her|him|his|hers)\b/i)
  await expect(hello.locator('[data-project="Monica"] p')).toContainText('ESP32-S3')
  await expect(hello.locator('[data-project="Lucy"] p')).toContainText('MVVM')
  for (const name of ['Rachel','Phoebe','Chappie-II','Peak-T2','E-pico']) {
    await expect(hello.locator('[data-project="'+name+'"] img')).toHaveAttribute('src',/axonometric/)
  }

  for (const [width,height] of [[1145,545],[1920,1080],[960,600],[820,1024],[690,600],
    [390,844],[320,568],[480,320],[520,320],[568,320]]) {
    await page.setViewportSize({width,height})
    await expect.poll(()=>hello.evaluate(section=>{
      const art = Array.from(section.querySelectorAll('.drawing'),el=>el.getBoundingClientRect())
      const bounds = section.querySelector('.spread')!.getBoundingClientRect()
      const blocked = [...art,...Array.from(section.querySelectorAll('.portrait,.signature,.profile-mark,.profile small'),
        el=>el.getBoundingClientRect())]
      const rows = Array.from(section.querySelectorAll('.stream-line'))
      const errors = rows.filter(el=>{
        const r = el.getBoundingClientRect()
        return r.left < bounds.left || r.right > bounds.right+1 || r.bottom > bounds.bottom+1 ||
          blocked.some(b=>b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top)
      }).map(el=>el.textContent)
      if (section.clientWidth >= 1024) {
        const intro = section.querySelector('.bio .stream-line')!.getBoundingClientRect()
        const signature = section.querySelector('.signature')!.getBoundingClientRect()
        if (intro.right > signature.left || intro.top >= signature.bottom) errors.push('intro beside signature')
      }
      const drawing = (name:string)=>section.querySelector('[data-project="'+name+'"] .drawing')!.getBoundingClientRect()
      const ruby = drawing('Ruby'), ridge = drawing('RidgeDash')
      if (ruby.height <= drawing('Rebecca').height) errors.push('Ruby')
      if (section.clientWidth >= 1024 && (ridge.right >= ruby.left || ridge.top >= ruby.bottom ||
          ridge.top <= drawing('Peak-T2').bottom)) errors.push('RidgeDash beside Ruby')
      if (art.some((a,i)=>art.slice(i+1).some(b=>a.left < b.right && a.right > b.left &&
          a.top < b.bottom && a.bottom > b.top))) errors.push('overlapping drawings')
      if (section.scrollWidth > section.clientWidth) errors.push('overflow')
      return errors
    }),{message:width+' × '+height}).toEqual([])
    expect(await hello.locator('.bio, [data-project] p').allTextContents()).toEqual(printed)
  }
})

test('Lucy and RidgeDash keep the window when the screen is hidden',async ({page})=>{
  await page.goto('./#hello')
  const windows = await page.locator('[data-project="Lucy"] img, [data-project="RidgeDash"] img')
    .evaluateAll(images=>images.map(image=>(image as HTMLImageElement).src))
  expect(windows).toHaveLength(2)
  for (const url of windows) {
    await page.goto(url)
    const screen = page.locator('[data-part="screen"]')
    await expect(screen).toBeVisible()
    await page.evaluate(()=>{ location.hash = 'hardware' })
    await expect(screen).toBeHidden()
    await expect(page.locator('[data-part="window-controls"]')).toBeVisible()
  }
})

test('Hello turns the portrait and drawings into frames and restores them on reversal',async ({page})=>{
  await page.goto('./#arcade')
  await page.waitForSelector('.enhanced')
  const hello = page.locator('#hello')
  const portrait = hello.locator('.portrait')
  const drawings = hello.locator('.drawing')
  const first = drawings.first()
  const scrub = async (fraction:number)=>{
    await page.evaluate(f=>document.body.dispatchEvent(new WheelEvent('wheel',{
      deltaY:innerHeight*.8*f, bubbles:true, cancelable:true,
    })),fraction)
    await expect(page.locator('main')).toHaveAttribute('data-navigation','held')
  }
  const frames = async ()=>{
    await expect(portrait.locator('.panel-placeholder')).toHaveCSS('opacity','1')
    await expect(portrait.locator('img')).toHaveCSS('opacity','0')
    await expect(first.locator('.cross-frame')).toHaveCSS('opacity','0.56')
    await expect(first.locator('img')).toHaveCSS('opacity','0')
  }
  const pictures = async ()=>{
    await expect(page.locator('main')).toHaveAttribute('data-navigation','settled')
    await expect(portrait.locator('.panel-placeholder')).toBeHidden()
    await expect(portrait.locator('img')).toHaveCSS('opacity','1')
    await expect(first.locator('.cross-frame')).toHaveCSS('opacity','0')
    await expect(first.locator('img')).toHaveCSS('opacity','1')
  }
  await scrub(.66)
  await expect(drawings.locator('.cross-frame')).toHaveCount(14)
  await expect(first.locator('.illustration')).toHaveAttribute('data-ready','')
  await frames()
  await page.keyboard.press('PageDown')
  await pictures()
  await scrub(-.55)
  await frames()
  await page.keyboard.press('Escape')
  await pictures()
  await expect(page).toHaveURL(/#hello$/)
})

test('artwork floats and tilts while type rests until brushed',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#hello')
  const hello = page.locator('#hello')
  const row = hello.locator('[data-project="Rachel"] .stream-line').first()
  await expect(row).toBeVisible()
  const text = await row.textContent()
  const initial = await row.boundingBox()
  const drawing = hello.locator('[data-project="Monica"] .drawing .illustration')
  await expect(drawing).not.toHaveCSS('translate','none')
  const pose = await drawing.boundingBox()
  await expect.poll(()=>drawing.boundingBox()).not.toEqual(pose)
  expect(await row.boundingBox()).toEqual(initial)
  await expect(row).toHaveCSS('transform','none')
  await row.hover()
  await expect(hello.locator('.spread > .ink-dust canvas')).toHaveCount(1)
  const grain = hello.locator('.spread > .ink-dust')
  await expect(grain).toHaveCSS('opacity','0.28')
  await expect(row).not.toHaveCSS('transform','none')
  await page.mouse.down()
  await page.mouse.move(initial!.x+initial!.width,initial!.y+28,{steps:6})
  await page.mouse.up()
  expect(await page.evaluate(()=>getSelection()?.toString())).toBe('')
  const intro = hello.locator('.bio .stream-line').first()
  await intro.hover()
  await expect(grain).toHaveCSS('opacity','0.28')
  await expect(intro).not.toHaveCSS('transform','none')
  for (const frame of await hello.locator('.byline,.social,[data-project="Monica"] .drawing').all()) {
    const mark = frame.locator(':scope > :first-child')
    const box = (await frame.boundingBox())!
    await expect(mark).not.toHaveCSS('translate','none')
    if (await mark.locator('small').count()) {
      const note = (await mark.locator('small').boundingBox())!
      await page.mouse.move(note.x+note.width/2,note.y+note.height/2)
      await expect.poll(()=>mark.evaluate(el=>parseFloat(getComputedStyle(el).scale))).toBeGreaterThan(1.02)
    }
    await frame.hover({position:{x:box.width*.16,y:box.height*.5}})
    await expect.poll(()=>mark.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m13)).toBeGreaterThan(.04)
    expect(await frame.boundingBox()).toEqual(box)
    await page.mouse.move(8,30)
  }
  await expect(row).toHaveCSS('transform','none')
  await expect(row).toHaveText(text!)
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(drawing).toHaveCSS('translate','none')
  await row.hover()
  await expect(row).toHaveCSS('transform','none')
  await expect(hello.locator('.ink-dust')).toHaveCount(0)
})

test('the closing folio scrolls with Hello without adding a visible scrollbar',async ({page})=>{
  await page.setViewportSize({width:1145,height:545})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#hello')
  const hello = page.locator('#hello')
  const folio = page.locator('.count span')
  await expect(hello.locator('.stream-line').first()).toBeVisible()
  await expect(folio).toHaveText('9/9')
  await expect(folio).not.toBeInViewport()
  await expect(hello.locator('.reading-bar')).toHaveCount(0)
  await page.mouse.move(700,320)
  await page.mouse.wheel(0,900)
  await expect.poll(()=>hello.evaluate(el=>el.scrollHeight-el.clientHeight-el.scrollTop)).toBeLessThanOrEqual(1)
  await expect(folio).toBeInViewport({ratio:1})
  const folioTop = (await folio.boundingBox())!.y
  for (const name of ['Ruby','RidgeDash']) {
    const picture = hello.locator('[data-project="'+name+'"] img')
    await expect(picture).toBeInViewport({ratio:1})
    await expect(picture).toHaveCSS('opacity','1')
    const artwork = (await picture.boundingBox())!
    expect(folioTop).toBeGreaterThan(artwork.y+artwork.height)
  }
  await page.mouse.wheel(0,-900)
  await expect.poll(()=>hello.evaluate(el=>el.scrollTop)).toBe(0)
  await expect(folio).not.toBeInViewport()
  await page.keyboard.press('PageUp')
  await expect(folio).toHaveText('8/9')
  await expect(folio).toBeInViewport()
})

test('wheel, touch and page keys read the whole sheet before turning back',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#hello')
  const hello = page.locator('#hello')
  await expect(hello.locator('.stream-line').first()).toBeVisible()
  const offset = () => hello.evaluate(el=>el.scrollTop)
  const portrait = hello.locator('.portrait')
  const y = (await portrait.boundingBox())!.y
  await portrait.hover()
  await page.mouse.wheel(0,125)
  await expect.poll(offset).toBeGreaterThan(0)
  expect((await portrait.boundingBox())!.y).toBeLessThan(y)
  const afterWheel = await offset()
  await page.keyboard.press('PageDown')
  await expect.poll(offset).toBeGreaterThan(afterWheel+300)
  await expect(page).toHaveURL(/#hello$/)
  await page.keyboard.press('PageUp')
  await expect.poll(offset).toBeLessThan(afterWheel+100)
  const native = await hello.evaluate(section=>{
    const drawing = section.querySelector('.drawing')!
    function send(type:string,clientY:number) {
      const event = new Event(type,{bubbles:true,cancelable:true})
      Object.defineProperty(event,'touches',{value:[{clientY,clientX:150}]})
      return drawing.dispatchEvent(event)
    }
    send('touchstart',670)
    const reading = send('touchmove',580)
    section.scrollTop = section.scrollHeight
    const tail = send('touchmove',100)
    send('touchend',100)
    return [reading,tail]
  })
  expect(native).toEqual([true,true])
  await expect(hello.locator('[data-project="Ruby"] img')).toBeInViewport()
  await hello.evaluate(el=>el.scrollTop=0)
  await page.keyboard.press('PageUp')
  await expect(page).toHaveURL(/#arcade$/)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#hello$/)
  await expect.poll(offset).toBe(0)
})

test('Hello remains readable without JavaScript',async ({browser,baseURL})=>{
  const page = await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844}})
  await page.goto(baseURL+'#hello')
  const hello = page.locator('#hello')
  await expect(hello.locator('.bio')).toContainText('gamer')
  await expect(hello.locator('[data-project]')).toHaveCount(14)
  await expect(hello.locator('[data-project] p').last()).toContainText('RidgeDash')
  await expect(hello.locator('.drawing .cross-frame').first()).toBeHidden()
  await expect(hello.locator('.drawing img').first()).toHaveCSS('opacity','1')
  await expect(hello.getByRole('link',{name:'GitHub'})).toBeVisible()
  await page.close()
})
