import { homeScreen } from './lcd'
import { test, expect } from '@playwright/test'

for (const [width,height] of [[1920,1080],[1366,768],[360,800],[844,390]]) {
  test('layout at '+width, async ({page}, testInfo) => {
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('./')
    await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
    await page.evaluate(() => document.fonts.ready)
    const save = (name: string) => page.screenshot({path:testInfo.outputPath(name+'.png')})
    await save('cover')
    if (width === 1920) {
      const board = (await page.locator('.cover-board').boundingBox())!
      expect(board.width).toBeCloseTo(300,0)
      await expect(page.locator('.cover-board canvas')).toHaveAttribute('width','360')
      await expect(page.locator('.count')).toHaveCSS('font-size','14px')
    }
    await expect(page.locator('h1')).toBeInViewport({ratio:.99})
    await expect(page.locator('.cover-board')).toBeInViewport({ratio:.99})
    const cover = page.locator('#cover')
    expect(await cover.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBeTruthy()
    await page.locator('summary').click()
    await page.locator('nav a[href="#tab5"]').click()
    const section = page.locator('#tab5')
    await expect(section).toBeVisible()
    await homeScreen(page)
    await save('case')
    await expect(section.locator('.tablet')).toBeInViewport({ratio:.99})
    for (const layer of ['::before','::after']) {
      const edge = await section.evaluate((el,layer) => {
        const css = getComputedStyle(el,layer)
        return {events:css.pointerEvents, mask:css.maskImage, filter:css.backdropFilter}
      },layer)
      expect(edge.events).toBe('none')
      expect(edge.filter).toBe('none')
      expect(edge.mask).toContain('data:image/png;base64,')
      expect(edge.mask).toContain('linear-gradient')
    }
    const demo = section.locator('.demo-link')
    const canClick = (link = demo) => link.evaluate(el => {
      const r = el.getBoundingClientRect()
      return document.elementFromPoint(r.left+r.width/2,r.top+r.height/2) === el
    })
    if (width >= 1280) {
      expect(await canClick(section.locator('article a').first())).toBe(true)
      expect(await canClick()).toBe(false)
      const edge = await section.evaluate(el => innerHeight-parseFloat(getComputedStyle(el,'::after').height))
      const figure = section.locator('article figure').first()
      await expect(figure).toContainText('app launches')
      const box = (await figure.boundingBox())!
      expect(edge).toBeGreaterThan(box.y + box.height)
      expect(edge - box.y - box.height).toBeLessThan(height * .1)
    }
    await section.evaluate(el => el.scrollTop = el.scrollHeight)
    expect(await canClick()).toBe(true)
    const end = (await section.locator('.demo-link').boundingBox())!
    const inset = await section.evaluate(el => parseFloat(getComputedStyle(el,'::after').height))
    expect(end.y+end.height).toBeLessThan(height-inset)
    await section.evaluate(el => el.scrollTop = 0)
    for (const scale of [1,2]) {
      await page.evaluate(scale => {
        document.documentElement.style.fontSize = scale*100+'%'
      },scale)
      expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth+1)).toBeTruthy()
    }
    await page.evaluate(() => {
      document.documentElement.style.fontSize = ''
      const section = document.querySelector<HTMLElement>('#tab5')!
      section.dataset.side = 'right'
      section.querySelector('article')!.append('a'.repeat(250))
    })
    for (const [title,w,h] of [['Monica',355,437],['Stopwatch',446,446],['iPod',390,630]] as const) {
      await section.evaluate((el,[title,w,h]) => {
        const slot = el.querySelector<HTMLElement>('.device')!
        el.querySelector('.display span')!.textContent = String(title)
        el.querySelector('h2')!.textContent = title === 'Monica' ? 'Monica watch' : 'M5Stack ' + title + ' UserDemo'
        const paper = title === 'Stopwatch' ? ['#fbf9ef','#fee57c'] : ['#f9f7ff','#d0c3f4']
        el.style.setProperty('--paper',paper[0])
        el.style.setProperty('--tint',paper[1])
        slot.style.aspectRatio = w + '/' + h
        slot.style.width = 'min(100%, '+Number(w)/19.2+'vw)'
        slot.style.background = '#424242'
        slot.style.justifySelf = 'center'
        slot.style.borderRadius = title === 'Stopwatch' ? '50%' : '2rem'
        slot.querySelector<HTMLElement>('.tablet')!.hidden = true
        slot.querySelector<HTMLElement>('.shadow')!.hidden = true
        el.dataset.side = title === 'iPod' ? 'left' : 'right'
      },[title,w,h])
      if (width >= 900) {
        const display = section.locator('.display')
        await expect(display).toHaveCSS('text-align',title === 'iPod' ? 'right' : 'left')
        const rows = await display.evaluate(el=> el.clientHeight / parseFloat(getComputedStyle(el).lineHeight))
        expect(rows).toBeCloseTo(1,1)
        const a = (await section.locator('article').boundingBox())!
        const d = (await section.locator('.device').boundingBox())!
        expect(d.x+d.width <= a.x || a.x+a.width <= d.x).toBeTruthy()
        await save(String(title))
      }
      expect(await section.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBeTruthy()
    }
  })
}

test('the cover keeps the README line clear of both overprints',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const copy = page.locator('.cover-copy')
  const line = copy.locator('p')
  await expect(line).toHaveText('Game-engine creative freedom for embedded UI')
  await expect(copy.locator('.overprint[aria-hidden=true]')).toHaveCount(2)
  await expect(line).toHaveCSS('opacity','1')
  const [top,bottom] = await copy.locator('.overprint').evaluateAll(bands=>
    bands.map(band=>Number(getComputedStyle(band).opacity)))
  expect(top).toEqual(bottom)
  expect(top).toBeGreaterThan(0)
  expect(top).toBeLessThan(1)
  const fragments = await copy.locator('.overprint span').allTextContents()
  expect(new Set(fragments).size).toBe(fragments.length)
  await page.evaluate(()=>document.fonts.ready)
  for (const [width,height] of [[320,568],[390,844],[667,375],[844,390],[1090,522],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    await expect(line).toBeInViewport({ratio:1})
    const clear = await line.evaluate(el=>{
      const text = document.createRange()
      text.selectNodeContents(el)
      const box = text.getBoundingClientRect()
      const mask = el.parentElement!.getBoundingClientRect()
      const words = [...el.querySelectorAll('i')]
      return words.every(word=>word.offsetTop === words[0].offsetTop) &&
        box.left >= 0 && box.right <= innerWidth &&
        [...document.querySelectorAll('.overprint span')].every(fragment=>{
          const r = fragment.getBoundingClientRect()
          // Descenders may extend below the span's line box.
          text.selectNodeContents(fragment)
          const glyphs = text.getBoundingClientRect()
          return (r.bottom <= box.top || r.top >= box.bottom) &&
            glyphs.top >= mask.top && glyphs.bottom <= mask.bottom
        })
    })
    expect(clear, width+'×'+height).toBe(true)
  }
})

test('the cover frames share a baseline or wrap beneath the two squares', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  await page.evaluate(() => document.fonts.ready)
  const cover = page.locator('#cover')
  const board = cover.locator('.cover-board')
  await expect(board).toHaveAttribute('data-game','Stack')
  const ink = await board.locator('.playfield').evaluate(el => getComputedStyle(el).borderColor)
  await expect(board.locator('.score')).toHaveCSS('text-align','center')
  const canvas = (await board.locator('canvas').boundingBox())!
  const score = (await board.locator('.score').boundingBox())!
  // The Stack preview and the score share a column, with the score on row 20.
  expect(score.x + score.width/2).toBeCloseTo(canvas.x + canvas.width * 315/360,0)
  expect(score.y + score.height/2).toBeCloseTo(canvas.y + canvas.height * 332/360,0)
  for (const frame of await cover.locator('.empty-frame').all()) {
    await expect(frame.locator('.cross-frame')).toHaveCSS('border-color',ink)
    await expect(frame).toHaveCSS('opacity','0.6')
    await expect(frame.locator('.cross-frame')).toHaveCSS('opacity','1')
    await expect(frame.locator('path')).toHaveCSS('stroke',ink)
    await expect(frame.locator('text')).toHaveCSS('stroke',ink)
    await expect(frame.locator('text')).toHaveCSS('fill','none')
  }
  await board.click()
  for (const [width,height] of [
    [320,480],[320,568],[390,844],[568,320],[844,390],[768,1024],[1024,1366],
    [900,750],[1280,720],[1440,900],[1920,911],[2560,1080],
  ]) {
    await page.setViewportSize({width,height})
    const [left,right,wide] = await cover.locator('.cover-games > *').evaluateAll(els =>
      els.map(el => el.getBoundingClientRect().toJSON()))
    for (const frame of [left,right]) {
      expect(frame.width).toBeCloseTo(frame.height,0)
      expect(frame.bottom).toBeCloseTo(right.bottom,0)
      expect(frame.width).toBeCloseTo(right.width,0)
    }
    expect(left.right).toBeLessThan(right.left)
    expect(wide.width).toBeGreaterThan(wide.height * 4)
    if (width / height >= 1.2) {
      expect(left.left).toBeGreaterThan(width * .2)
      expect(right.right).toBeLessThan(wide.left)
      expect(wide.bottom).toBeCloseTo(right.bottom,0)
    } else {
      expect(wide.left).toBeCloseTo(left.left,0)
      expect(wide.right).toBeCloseTo(right.right,0)
      const controls = (await cover.locator('.cover-controls').boundingBox())!
      expect(wide.top).toBeGreaterThan(controls.y + controls.height)
    }
    for (const selector of ['.cover-games','.cover-controls','h1 span:first-child','h1 span:last-child']) {
      await expect(cover.locator(selector)).toBeInViewport({ratio:.99})
    }
    expect(await cover.evaluate(el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1)).toBe(true)
  }
})

test('Stack stays centred on the diagonal while Trail and Flight keep their edge placements',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.evaluate(()=>document.fonts.ready)
  const title = (name:string) => page.getByRole('button',{name:'Switch to '+name}).locator('text')
  const placement = (name:string) => title(name).evaluate((el:SVGTextElement)=>{
    const frame = el.closest('button')!.getBoundingClientRect()
    const label = el.getBoundingClientRect()
    const matrix = el.getScreenCTM()!
    const first = el.getStartPositionOfChar(0).matrixTransform(matrix)
    const last = el.getEndPositionOfChar(el.getNumberOfChars()-1).matrixTransform(matrix)
    return {
      angle:Math.round(Math.atan2(last.y-first.y,last.x-first.x)*180/Math.PI),
      centred:Math.abs(label.left + label.width/2 - frame.left - frame.width/2) < frame.width*.03 &&
        Math.abs(label.top + label.height/2 - frame.top - frame.height/2) < frame.height*.03,
      pastCorner:last.x > frame.right && last.y > frame.bottom,
    }
  })
  expect(await placement('Trail')).toMatchObject({angle:90})
  expect(await placement('Flight')).toMatchObject({angle:0,pastCorner:true})
  await page.getByRole('button',{name:'Switch to Trail'}).click()
  for (const [width,height] of [[1440,900],[390,844],[360,740]]) {
    await page.setViewportSize({width,height})
    expect(await placement('Stack')).toMatchObject({angle:-45,centred:true})
  }
})

test('fallback type clears the masthead and the playable frame',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/*.woff2',route=>route.abort())
  await page.goto('./')
  await page.evaluate(()=>document.documentElement.classList.add('system-type'))
  for (const [width,height] of [[320,480],[375,330],[390,844],[844,390],[1440,900]]) {
    await page.setViewportSize({width,height})
    const area = async (selector:string) => (await page.locator(selector).boundingBox())!
    const header = await area('header')
    const title = await area('h1 span:first-child')
    const subtitle = await area('h1 span:last-child')
    const board = await area('.cover-board')
    expect(title.x).toBeGreaterThan(0)
    expect(title.y).toBeGreaterThan(header.y + header.height)
    expect(subtitle.y + subtitle.height < board.y || subtitle.x > board.x + board.width).toBe(true)
  }
})

test('the full card stack is centred in Arcade',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#arcade')
  await page.waitForSelector('.enhanced')
  const deck = page.locator('#arcade .deck')
  for (const [width,height] of [[320,568],[390,844],[768,1024],[1440,900],[1920,1080]]) {
    await page.setViewportSize({width,height})
    const box = await deck.evaluate(el=>{
      const front = el.getBoundingClientRect()
      const col = el.parentElement!.getBoundingClientRect()
      const edges = Array.from(el.querySelectorAll('.board'),n=>n.getBoundingClientRect())
      const mid = (Math.min(...edges.map(b=>b.left)) + Math.max(...edges.map(b=>b.right)))/2
      return {width:front.width, col:col.width, offset:mid - col.left - col.width/2}
    })
    const target = Math.min(.522*box.col,.423*height,417.6)
    expect(box.width).toBeCloseTo(target,0)
    expect(Math.abs(box.offset)).toBeLessThan(1.1)
    const switchWidth = await deck.locator('.switch').evaluate((el:HTMLElement)=>el.offsetWidth)
    expect(switchWidth).toBeGreaterThanOrEqual(44)
    const guideLeft = await deck.evaluate(el=>{
      const root = document.documentElement
      root.style.fontSize = '200%'
      const left = Math.min(...Array.from(el.querySelectorAll('.key-map,.takeover'),
        node=>node.getBoundingClientRect().left))
      root.style.fontSize = ''
      return left
    })
    expect(guideLeft).toBeGreaterThan(0)
  }
})

test('resting shadows share the iPod diffusion and drop across case sizes',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#ipod')
  await page.waitForSelector('.enhanced')
  for (const size of [{width:1280,height:750},{width:390,height:844}]) {
    await page.setViewportSize(size)
    const shadows = []
    const ink = {ipod:.32, monica:.32, rachel:.08, phoebe:.09, tab5:.32, stopwatch:.34}
    for (const [id, strength] of Object.entries(ink)) {
      await page.locator('summary').click()
      await page.locator('nav a[href="#'+id+'"]').click()
      const shadow = await page.locator('#'+id+' .shadow').evaluate(el=>{
        const box = el.getBoundingClientRect()
        const device = el.parentElement!.getBoundingClientRect()
        const css = getComputedStyle(el)
        const alpha = parseFloat(css.backgroundColor.split(',')[3])
        return {alpha,blur:css.filter,drop:box.bottom-device.bottom,inset:box.left-device.left}
      })
      expect(shadow.alpha, id).toBeCloseTo(strength * 2/3, 2)
      shadows.push(shadow)
    }
    const [ipod,...others] = shadows
    expect(ipod.blur).toMatch(/^blur\(/)
    expect(ipod.drop).toBeGreaterThan(0)
    for (const shade of others) {
      expect(shade.blur).toBe(ipod.blur)
      expect(Math.abs(shade.drop-ipod.drop)).toBeLessThan(1)
      expect(Math.abs(shade.inset-ipod.inset)).toBeLessThan(1)
    }
  }
})

test('late fonts, 200% text and long links',async ({page})=>{
  await page.setViewportSize({width:360,height:800})
  let release!:()=>void
  const gate=new Promise<void>(resolve=>release=resolve)
  await page.route('**/*.woff2',async r=>{await gate; await r.continue().catch(()=>{})})
  await page.goto('./',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('.enhanced')
  await expect(page.locator('.count')).toBeInViewport()
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page).toHaveURL(/#tab5$/)
  release()
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('#tab5 article h2')).toHaveCount(1)
  await expect(page.locator('#tab5 article h2')).toHaveCSS('clip-path','none')
  await page.evaluate(()=>{
    document.documentElement.style.fontSize='200%'
    document.querySelector('#tab5 .demo-link')!.textContent='link'.repeat(70)
  })
  const section=page.locator('#tab5')
  await section.evaluate(el=>el.scrollTop=el.scrollHeight)
  expect(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
  await expect(page.locator('#tab5 .demo-link')).toBeInViewport()
  await expect(page.locator('.count')).toBeInViewport()
  await expect(page.locator('summary')).toBeInViewport()
})

test('device proportions and reading space follow the viewport', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#tab5')
  await page.waitForSelector('#tab5 .device[data-ready]')
  await page.evaluate(() => document.fonts.ready)
  const section = page.locator('#tab5')
  for (const [width,height] of [
    [320,568],[390,844],[768,1024],[1024,1366],[667,375],[740,360],[844,390],[932,430],[900,700],
    [1024,768],[1280,720],[1440,900],[1536,864],[1728,1117],[1920,800],[2560,1440],[3440,1440],
  ]) {
    await test.step(width+'×'+height, async () => {
      await page.setViewportSize({width,height})
      // Read one layout per viewport while the WebGL display is running.
      const {device,lcd,article,fits,introEnd,next,textEnd,last,edge,link,scrolled} = await section.evaluate(async el => {
        el.scrollTop = 0
        const box = (selector:string) => {
          const {x,y,width,height} = el.querySelector(selector)!.getBoundingClientRect()
          return {x,y,width,height}
        }
        const layout = {
          device:box('.tablet'), lcd:box('.lcd'), article:box('article'),
          fits:el.scrollWidth <= el.clientWidth + 1,
          introEnd:box('article > p:nth-of-type(2)'), next:box('article h3'),
          textEnd:box('article > p:nth-last-of-type(2)'), last:box('article > p:last-of-type'),
          edge:parseFloat(getComputedStyle(el,'::after').height), link:box('.demo-link'),
        }
        const scrolled: number[] = []
        if (innerWidth >= innerHeight) {
          for (const progress of [.5,1]) {
            el.scrollTop = progress * (el.scrollHeight - el.clientHeight)
            await new Promise(requestAnimationFrame)
            scrolled.push(box('.tablet').y)
          }
        }
        return {...layout,scrolled}
      })
      expect(device.width/device.height).toBeCloseTo(128/80,2)
      expect(lcd.width/lcd.height).toBeCloseTo(16/9,2)
      expect(device.y).toBeGreaterThan(height * .15)
      expect(device.y + device.height).toBeLessThan(height * .85)
      expect(fits).toBeTruthy()
      expect(Math.abs(lcd.width - device.width*.8625)).toBeLessThan(.1)
      expect(Math.abs(lcd.x - device.x - device.width*.06875)).toBeLessThan(.1)
      expect(Math.abs(lcd.y - device.y - device.height*.111875)).toBeLessThan(.1)
      expect(next.y - introEnd.y - introEnd.height).toBeLessThan(48)
      const gap = last.y - textEnd.y - textEnd.height
      expect(gap).toBeGreaterThan(12)
      expect(gap).toBeLessThanOrEqual(32)
      if (width < height) {
        expect(article.y).toBeGreaterThan(device.y+device.height)
      } else {
        expect(device.x+device.width).toBeLessThan(article.x)
        expect(device.y + device.height/2).toBeCloseTo(height/2,0)
        if (width >= 1280 && height >= 720) {
          expect(edge / height).toBeGreaterThanOrEqual(.24)
          expect(edge / height).toBeLessThanOrEqual(.29)
          expect(link.y).toBeGreaterThan(height-edge)
        }
        const spread = Math.min(width*.875,height*1.6,2032)
        const slot = spread * .503
        expect(Math.abs(device.width - slot * 1.07)).toBeLessThan(1)
        expect(Math.abs(device.x - ((width - spread)/2 - slot*.06))).toBeLessThan(1)
        expect(Math.abs(article.width - spread*.4345)).toBeLessThan(1)
        expect(Math.abs(article.x - device.x - device.width - (spread/16 - slot*.01))).toBeLessThan(1)
        // scrollTop is rounded to whole pixels at the bottom of the spread.
        for (const y of scrolled) expect(Math.abs(y - device.y)).toBeLessThan(1)
      }
    })
  }
})

test('headlines use measured width and accept a per-story override',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./#tab5')
  await page.evaluate(()=>document.fonts.ready)
  const title = page.locator('#tab5 .display')
  const word = title.locator('span')
  await expect(title).toHaveCSS('text-align','right')
  await word.evaluate(el=>el.textContent='Stopwatch')
  await expect(title).toHaveCSS('text-align','left')
  const base = await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))
  await title.evaluate((el:HTMLElement)=>{
    el.dataset.align = 'right'
    el.style.setProperty('--title-scale','.8')
  })
  await expect(title).toHaveCSS('text-align','right')
  expect(await title.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeCloseTo(base*.8,1)
  await page.setViewportSize({width:375,height:812})
  await expect(title).toHaveCSS('text-align','right')
  await title.evaluate(el=>el.setAttribute('data-align','auto'))
  await expect(title).toHaveCSS('text-align','left')
  await word.evaluate(el=>el.textContent='Tab5')
  await expect(title).toHaveCSS('text-align','right')
})

test('the device headings share a baseline and the handhelds follow their reference layouts', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  for (const slug of ['ipod','tab5','monica','rachel','phoebe','stopwatch']) {
    await page.goto('./#'+slug)
    const chapter = page.locator('#'+slug)
    await expect(chapter).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    for (const [width,height] of [[1920,1080],[1440,900]]) {
      await page.setViewportSize({width,height})
      const scale = width/1920
      // The mask extends beyond the word. Measure the line without its paint padding.
      const box = await chapter.locator('.display span').evaluate(el => {
        const {x,y,width,height} = el.getBoundingClientRect()
        const style = getComputedStyle(el)
        const top = parseFloat(style.paddingTop)
        return {x, y:y + top, width, height:height - top - parseFloat(style.paddingBottom)}
      })
      const heading = (await chapter.locator('h2').boundingBox())!
      expect(box.height).toBeCloseTo(300*scale,0)
      expect(box.y).toBeCloseTo(height/2 - 437*scale,0)
      expect(heading.y).toBeCloseTo(height/2 - 145*scale,0)
      expect(heading.x).toBeCloseTo((slug === 'stopwatch' || slug === 'monica' || slug === 'phoebe' ? 136 : 1070)*scale,0)
      if (slug === 'monica') {
        const watch = (await chapter.locator('.device').boundingBox())!
        expect(watch.width).toBeCloseTo(355*scale,0)
        expect(watch.height).toBeCloseTo(437*scale,0)
        expect(watch.x).toBeCloseTo(1285*scale,0)
        expect(watch.y + watch.height / 2).toBeCloseTo(height / 2,0)
      }
      if (slug === 'phoebe') {
        const shell = (await chapter.locator('.device').boundingBox())!
        const lcd = (await chapter.locator('canvas').boundingBox())!
        const mm = shell.width / 36
        expect(shell.height).toBeCloseTo(48.6*mm,0)
        expect(lcd.width).toBeCloseTo(20.88*mm,0)
        expect(lcd.height).toBeCloseTo(24.36*mm,0)
        expect(lcd.y-shell.y).toBeCloseTo(10.8*mm,0)
        expect(lcd.x-shell.x).toBeCloseTo(7.56*mm,0)
        await expect(chapter.locator('.shadow')).toBeVisible()
        for (const [key,x,z] of [['back',-17.53,-8.468],['up',17.53,-8.468],['ok',17.53,.032],['down',17.53,8.532]] as const) {
          const button = (await chapter.locator('.phoebe-'+key).boundingBox())!
          expect(button.x+button.width/2-shell.x).toBeCloseTo((x+18)*mm,0)
          expect(button.y+button.height/2-shell.y).toBeCloseTo((z+24.3)*mm,0)
        }
      }
      if (slug === 'rachel') {
        const shell = (await chapter.locator('.device').boundingBox())!
        const lcd = (await chapter.locator('canvas').boundingBox())!
        // Front view of Rachel v201.step. Use the opening as the scale reference.
        const mm = lcd.width / 23.5
        expect(lcd.width).toBeCloseTo(240*scale,0)
        expect(lcd.height).toBeCloseTo(lcd.width,0)
        expect(shell.width).toBeCloseTo(59.635*mm,0)
        expect(shell.height).toBeCloseTo(37.387*mm,0)
        expect(shell.x + shell.width/2).toBeCloseTo(457.5*scale,0)
        expect(shell.y + shell.height/2).toBeCloseTo(height/2,0)
        expect(lcd.x-shell.x).toBeCloseTo(18.089*mm,0)
        expect(lcd.y-shell.y).toBeCloseTo(5.009*mm,0)
        for (const [key,x,y] of [['stick',7.194,12.614],['right',56.343,12.69],['select',10.415,29.841]] as const) {
          const button = (await chapter.locator('.rachel-controls .'+key).boundingBox())!
          expect(button.x + button.width/2 - shell.x).toBeCloseTo(x*mm,0)
          expect(button.y + button.height/2 - shell.y).toBeCloseTo(y*mm,0)
        }
      }
      if (slug === 'stopwatch') {
        const watch = (await chapter.locator('.device').boundingBox())!
        expect(box.x+box.width).toBeGreaterThan(watch.x + .4*watch.width)
        expect(box.y + box.height*.82).toBeGreaterThan(watch.y)
      }
    }
  }
})
