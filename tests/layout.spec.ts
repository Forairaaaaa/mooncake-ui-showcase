import { test, expect } from '@playwright/test'

for (const [width,height] of [[1920,1080],[1366,768],[360,800],[844,390]]) {
  test('layout at '+width, async ({page}, testInfo) => {
    await page.setViewportSize({width,height})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.goto('./')
    await expect(page.locator('.deck')).toHaveAttribute('data-state','ready')
    await page.evaluate(() => document.fonts.ready)
    const save = (name: string) => page.screenshot({path:testInfo.outputPath(name+'.png')})
    await save('cover')
    const cover = page.locator('#cover')
    expect(await cover.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBeTruthy()
    await page.locator('.count').click()
    const section = page.locator('#tab5')
    await expect(section).toBeVisible()
    await save('case')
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
        slot.style.aspectRatio = w + '/' + h
        slot.style.width = 'min(100%, '+Number(w)/19.2+'vw)'
        slot.style.background = '#424242'
        slot.style.justifySelf = 'center'
        slot.style.borderRadius = title === 'Stopwatch' ? '50%' : '2rem'
        slot.querySelector('div')!.hidden = true
        el.dataset.side = title === 'iPod' ? 'left' : 'right'
      },[title,w,h])
      if (width >= 900) {
        const a = (await section.locator('article').boundingBox())!
        const d = (await section.locator('.device').boundingBox())!
        expect(d.x+d.width <= a.x || a.x+a.width <= d.x).toBeTruthy()
        await save(String(title))
      }
      expect(await section.evaluate(el=>el.scrollWidth <= el.clientWidth+1)).toBeTruthy()
    }
  })
}

test('late fonts, 200% text and long links',async ({page})=>{
  await page.setViewportSize({width:360,height:800})
  let release!:()=>void
  const gate=new Promise<void>(resolve=>release=resolve)
  await page.route('**/*.woff2',async r=>{await gate; await r.continue().catch(()=>{})})
  await page.goto('./',{waitUntil:'domcontentloaded'})
  await page.waitForSelector('.enhanced')
  await expect(page.locator('.count')).toBeInViewport()
  await page.locator('.count').click()
  await expect(page).toHaveURL(/#tab5$/)
  release()
  await page.evaluate(()=>document.fonts.ready)
  await expect(page.locator('article h2')).toHaveCount(1)
  await expect(page.locator('article h2 span')).toHaveCSS('clip-path','none')
  await page.evaluate(()=>{
    document.documentElement.style.fontSize='200%'
    document.querySelector('.demo-link')!.textContent='link'.repeat(70)
  })
  const section=page.locator('#tab5')
  await section.evaluate(el=>el.scrollTop=el.scrollHeight)
  expect(await section.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true)
  await expect(page.locator('.demo-link')).toBeInViewport()
  await expect(page.locator('.count')).toBeInViewport()
  await expect(page.locator('summary')).toBeInViewport()
})
