import { test, expect } from '@playwright/test'
import { story, publish, checkFigure } from '../src/catalog'

const sample = {
  slug: 'case-one', order: 1, draft: false, title: 'Case', heading: 'Paper',
  author: 'A contributor', description: 'Moving panels', lang: 'en', theme: 'ice', side: 'left', demo: 'tab5',
}

test('story model protects the published order and image descriptions', () => {
  const one = {id:'first', data:story.parse(sample)}
  const two = {id:'second', data:story.parse({...sample, slug:'case-two', order:2, side:'right'})}
  expect(publish([two, one, {...one, data:{...one.data, draft:true}}])).toEqual([one,two])
  expect(() => publish([one,one])).toThrow(/Duplicate slug/)
  expect(() => publish([one,{...two,data:{...two.data,order:1}}])).toThrow(/Duplicate order/)
  expect(() => story.parse({...sample,demo:'unknown'})).toThrow()
  expect(() => story.parse({...sample,slug:'cover'})).toThrow()
  expect(() => story.parse({...sample,author:'   '})).toThrow()
  expect(() => story.parse({...sample,authorUrl:'javascript:void(0)'})).toThrow()
  expect(() => checkFigure('image.png','','Caption')).toThrow(/image.png/)
})

test('no script reading order', async ({browser,baseURL}) => {
  const page = await browser.newPage({javaScriptEnabled:false})
  await page.goto(baseURL!)
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('#tab5 article h2')).toBeVisible()
  await expect(page.locator('#tab5 .copy-article')).toBeHidden()
  await expect(page.locator('#tab5 .manual-copy')).toBeHidden()
  await expect(page.locator('article h2 + address [rel=author]')).toHaveCount(7)
  await expect(page.locator('#monica a[href="https://lottiefiles.com/nastyamitko"]')).toHaveText('Nastya Mitko')
  await expect(page.locator('#monica a[href$="CJUS86nLib"]')).toBeVisible()
  await expect(page.locator('#monica article > p').last()).toHaveText('Welcome to the real world!')
  await expect(page.locator('#phoebe article')).toContainText('monochrome Sharp Memory LCD')
  await expect(page.locator('#phoebe article a[href*="nintendo.com"]')).toHaveText('Splatoon 3')
  const rachel = page.locator('#rachel article')
  await expect(rachel.locator('h2')).toHaveText('Mini Game Console')
  await expect(rachel.locator('figure img[alt*="Rachel"]')).toBeVisible()
  await expect(rachel).toContainText('MP3 and MP4 players')
  await expect(rachel.locator('figure img[alt*="Nintendo Switch"]')).toBeVisible()
  await expect(rachel.locator('a[href="https://support.nintendo.com/hk/switch/support/user/index.html"]')).toBeVisible()
  await expect(rachel.locator('a[href="https://kenney.nl/assets/input-prompts"]')).toBeVisible()
  await expect(rachel.locator('figure img[alt*="Four diamonds"]')).toBeVisible()
  await expect(page.locator('#ipod article a[href="https://github.com/tvillarete/ipod-classic-js"]')).toBeVisible()
  await expect(page.locator('#stopwatch a[href*="1200425056026362058"]')).toBeVisible()
  await expect(page.locator('#ipod article figure img[alt*="turn"]')).toHaveCount(1)
  await expect(page.locator('#stopwatch article figure img[alt*="Wear OS"]')).toHaveCount(2)
  await expect(page.locator('#tab5 .demo-link')).toHaveAttribute('href', /^https:/)
  expect(await page.locator('#tab5 article').innerText()).toContain('GPIO')
  await page.close()
})

test('each article copies its Markdown, captions and a clean permalink', async ({page,baseURL}) => {
  const copies: string[] = []
  await page.exposeFunction('saveArticle', (text:string) => copies.push(text))
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText: (text:string) => Reflect.get(window,'saveArticle')(text),
    }})
  })
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./?from=preview#ipod')
  for (const name of ['ipod','monica','rachel','phoebe','tab5','stopwatch','arcade']) {
    if (name !== 'ipod') {
      await page.locator('summary').click()
      await page.locator('nav a[href="#'+name+'"]').click()
    }
    const section = page.locator('#'+name)
    const copy = section.getByRole('button',{name:'Copy article'})
    await section.evaluate(el => el.scrollTop = el.scrollHeight)
    await expect(copy).toBeInViewport({ratio:1})
    const before = await section.evaluate(el => el.scrollTop)
    if (name === 'ipod') await copy.press('Enter')
    else await copy.click()
    await expect(copy).toHaveAttribute('data-copied','')
    await expect(section.locator('.article-end [role=status]')).toHaveText('Article copied')
    expect(await section.evaluate(el => el.scrollTop)).toBe(before)
    const text = copies.at(-1)!
    expect(text).toContain('# '+await section.locator('h2').textContent()+'\n\nBy Forairaaaaa\n')
    expect(text).toMatch(/\*\*[^*]+\*\*/)
    for (const heading of await section.locator('article h3').allTextContents()) {
      expect(text).toContain('### '+heading)
    }
    expect(text).toMatch(/\]\(https:\/\//)
    for (const caption of await section.locator('figcaption').allTextContents()) {
      expect(text).toContain('*'+caption+'*')
    }
    expect(text).not.toMatch(/(?:authorUrl:|#thumbnail|!\[|Copy article|from=preview|<svg)/)
    expect(text).not.toContain((await section.locator('.demo-link').textContent())!)
    expect(text.endsWith(new URL('#'+name,baseURL).href)).toBe(true)
    await expect(section.locator('.manual-copy')).toBeHidden()
  }
  expect(copies).toHaveLength(7)
  await expect(page.locator('#arcade .copy-article')).not.toHaveAttribute('data-copied','')
})

test('a denied clipboard leaves the original selected for manual copy on mobile',async ({browser,baseURL})=>{
  const page = await browser.newPage({
    viewport:{width:360,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce',
  })
  await page.addInitScript(() => {
    Object.defineProperty(navigator,'clipboard',{value:{
      writeText: async () => { throw new DOMException('Denied','NotAllowedError') },
    }})
  })
  await page.goto(baseURL+'#ipod')
  const section = page.locator('#ipod')
  const copy = section.getByRole('button',{name:'Copy article'})
  const field = section.locator('.manual-copy textarea')
  await section.evaluate(el => el.scrollTop = el.scrollHeight)
  await copy.tap()
  await expect(copy).not.toHaveAttribute('data-copied','')
  await expect(field).toBeFocused()
  await expect(field).toBeInViewport()
  const selection = await field.evaluate((el:HTMLTextAreaElement)=>el.value.slice(el.selectionStart,el.selectionEnd))
  expect(selection).toContain('[ipod-classic-js](https://github.com/tvillarete/ipod-classic-js)')
  expect(selection).toBe(await field.inputValue())
  expect(selection.endsWith('#ipod')).toBe(true)
  await page.keyboard.press('Escape')
  await expect(field).toBeHidden()
  await expect(copy).toBeFocused()
  await page.close()
})

test('the Cover Flow plot and caption share a narrower measure except on a phone', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#ipod')
  const plot = page.locator('#ipod figure img')
  await expect(plot).toHaveCSS('opacity','1')
  for (const width of [1440,390,320]) {
    await page.setViewportSize({width,height:900})
    const sizes = await plot.evaluate(image=>{
      const chart = image.getBoundingClientRect()
      const column = image.closest('article')!.getBoundingClientRect()
      const label = image.closest('figure')!.querySelector('figcaption')!.getBoundingClientRect()
      return {fraction:chart.width/column.width, left:chart.x-column.x,
        right:column.right-chart.right, caption:label.width, width:chart.width}
    })
    expect(sizes.left).toBeCloseTo(sizes.right,1)
    expect(sizes.width).toBeCloseTo(sizes.caption,1)
    if (width===1440) expect(sizes.fraction).toBeLessThan(.8)
    else expect(sizes.fraction).toBeCloseTo(1)
  }
})

test('only the selected thumbnail expands in the article',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#tab5')
  const article = page.locator('#tab5 article')
  const images = article.locator('figure[data-size=thumbnail] img')
  await expect(images).toHaveCount(2)
  const first = article.locator('figure button').first()
  for (const width of [1366,360]) {
    await page.setViewportSize({width,height:800})
    const column = await article.evaluate(el=>el.clientWidth)
    const compact = await images.first().evaluate(el=>el.clientWidth)
    expect(compact).toBeLessThan(column*.5)
    const [height,r] = await images.first().evaluate((el:HTMLImageElement)=>[
      el.clientHeight, Number(el.getAttribute('height'))/Number(el.getAttribute('width')),
    ])
    expect(height).toBeGreaterThan(60)
    expect(Math.abs(height-compact*r)).toBeLessThan(1)
    await first.click()
    await expect(first).toHaveAttribute('aria-expanded','true')
    expect(await images.first().evaluate(el=>el.clientWidth)).toBe(column)
    expect(await images.last().evaluate(el=>el.clientWidth)).toBe(compact)
    await first.press('Enter')
    await expect(first).toHaveAttribute('aria-expanded','false')
    expect(await images.first().evaluate(el=>el.clientWidth)).toBe(compact)
    await expect(page).toHaveURL(/#tab5$/)
  }
})

test('a slow photo keeps its exact frame while other figures load',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  let release!: () => void
  const delayed = new Promise<void>(resolve=>release=resolve)
  await page.route(/glyph-matrix.*\.jpg$/,async route=>{
    await delayed
    await route.continue()
  })
  await page.goto('./#arcade',{waitUntil:'domcontentloaded'})
  const photos = page.locator('#arcade .illustration')
  const frame = photos.first().locator('.cross-frame')
  const first = photos.first().locator('img')
  const caption = page.locator('#arcade figcaption').first()
  await expect(photos.last().locator('img')).toHaveCSS('opacity','1')
  await expect(frame).toHaveCSS('opacity','0.56')
  await expect(first).toHaveCSS('opacity','0')
  const box = await frame.boundingBox()
  const text = await caption.boundingBox()
  release()
  await expect(first).toHaveCSS('opacity','1')
  await expect(frame).toHaveCSS('opacity','0')
  expect(await first.boundingBox()).toEqual(box)
  expect(await caption.boundingBox()).toEqual(text)
  expect(await first.evaluate(el=>el.getAnimations().length)).toBe(0)
})

test('article photos wait for the panel and return to frames when a turn reverses',async ({page})=>{
  await page.goto('./#stopwatch')
  const main = page.locator('main')
  const photos = page.locator('#arcade .illustration')
  const scrub = async (fraction:number)=>{
    await page.evaluate(f=>document.body.dispatchEvent(new WheelEvent('wheel',{
      deltaY:innerHeight*.8*f, bubbles:true, cancelable:true,
    })),fraction)
    await expect(main).toHaveAttribute('data-navigation','held')
  }
  await page.waitForSelector('.enhanced')
  await scrub(.66)
  await expect(photos.last()).toHaveAttribute('data-ready','')
  await expect(photos.first().locator('img')).toHaveCSS('opacity','0')
  await expect(photos.first().locator('.cross-frame')).toHaveCSS('opacity','0.56')
  // Complete the turn, then pull the same photos back into their frames.
  await page.keyboard.press('PageDown')
  await expect(photos.last().locator('img')).toHaveCSS('opacity','1')
  await expect(main).toHaveAttribute('data-navigation','settled')
  await scrub(-.55)
  await expect(photos.last().locator('.cross-frame')).toHaveCSS('opacity','0.56')
  await page.keyboard.press('Escape')
  await expect(photos.first().locator('img')).toHaveCSS('opacity','1')
  await expect(photos.last().locator('.cross-frame')).toHaveCSS('opacity','0')
})
