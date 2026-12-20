import { test, expect } from '@playwright/test'

test('chapters, offsets and focus', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#missing')
  await expect(page.locator('#cover')).toBeVisible()
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('.count')).toHaveText('2/4')
  const section = page.locator('#tab5')
  await section.evaluate(el => el.scrollTop = 130)
  await expect.poll(() => page.evaluate(() => history.state?.offset)).toBe(130)
  await page.locator('.brand').click()
  await page.goBack()
  await expect.poll(() => section.evaluate(el => el.scrollTop)).toBe(130)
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
  await expect(page.locator('#tab5')).toHaveCSS('clip-path', /circle/)
  await page.setViewportSize({width:1100,height:720})
  await page.mouse.wheel(0,-185)
  await expect(page.locator('#tab5')).toBeHidden()
  expect(await page.evaluate(() => window.history.length)).toEqual(history)
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('.brand').click()
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
})

test('reading has priority over a new chapter', async ({page}) => {
  await page.setViewportSize({width:375,height:690})
  await page.goto('./#tab5')
  const section = page.locator('#tab5')
  await section.evaluate(el => el.scrollTop = 150)
  await page.mouse.move(75,510)
  await page.mouse.wheel(0,-850)
  await expect.poll(() => section.evaluate(el => el.scrollTop)).toBe(0)
  await page.waitForTimeout(210)
  await expect(page).toHaveURL(/#tab5$/)
  await page.mouse.wheel(0,-850)
  await expect(page).toHaveURL(/#cover$/)
})

test('short notches, inertia and menu links across the published chapters',async ({page})=>{
  await page.goto('./')
  const count=page.locator('.count')
  await expect(count).toHaveText('1/4')
  const pulse = async (values:number[]) => {
    await page.evaluate(values=>{
      for (const deltaY of values) document.body.dispatchEvent(
        new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
    },values)
    await page.waitForTimeout(210)
  }
  await pulse([-120])
  await pulse([6,5,1])
  await expect(page.locator('#tab5')).toBeHidden()
  await pulse([95])
  await expect(page).toHaveURL(/#tab5$/)
  await expect(count).toHaveText('2/4')
  await page.locator('#tab5').evaluate(el=>el.scrollTop=el.scrollHeight)
  await pulse([124,140,130,90,70,42,30,20,10,7,4,3,1])
  await expect(page).toHaveURL(/#stopwatch$/)
  await expect(count).toHaveText('3/4')
  await page.locator('#stopwatch').evaluate(el=>el.scrollTop=el.scrollHeight)
  await pulse([420,201,120,56,21,8])
  await expect(page).toHaveURL(/#ipod$/)
  await page.locator('#ipod').evaluate(el=>el.scrollTop=el.scrollHeight)
  await pulse([420,201,120,56,21,8])
  await expect(count).toHaveText('4/4')
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('summary').click()
  await page.locator('nav a[href="#ipod"]').click()
  await expect(page).toHaveURL(/#ipod$/)
  await expect(page.locator('#ipod')).toBeFocused()
})

test('vertical touch can reverse and complete a chapter without moving the deck',async ({page})=>{
  await page.setViewportSize({width:390,height:844})
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  const swipe=async (start:number,end:number,cancel:boolean)=>{
    await page.evaluate(({start,end,cancel})=>{
      const el=document.querySelector('section:not([hidden])')!
      function send(name:string,y:number) {
        const e=new Event(name,{bubbles:true,cancelable:true})
        Object.defineProperty(e,'touches',{value:[{clientX:170,clientY:y}]})
        el.dispatchEvent(e)
      }
      send('touchstart',start)
      send('touchmove',end)
      send(cancel ? 'touchcancel' : 'touchend',end)
    },{start,end,cancel})
  }
  await swipe(620,280,true)
  await expect(page.locator('#tab5')).toBeHidden()
  await swipe(620,190,false)
  await expect(page).toHaveURL(/#tab5$/)
  await swipe(190,620,false)
  await expect(page).toHaveURL(/#cover$/)
  await expect(page.locator('.deck')).toHaveAttribute('data-face','0')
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
    await page.route('**/_astro/*.js',async route=>{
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
          const element = document.querySelector(entry ? '.tablet' : '.cards')!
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

test('the masthead and browser title stay fixed through page changes',async ({page})=>{
  await page.goto('./')
  await page.evaluate(()=>document.fonts.ready)
  const layout = () => page.evaluate(()=>['.brand','summary','summary svg'].map(selector=>{
    const {x,y,width,height} = document.querySelector(selector)!.getBoundingClientRect()
    return [x,y,width,height]
  }))
  const start = await layout()
  await expect(page).toHaveTitle('MooncakeUI showcase')
  await page.keyboard.press('PageDown')
  await expect(page.locator('.current')).toHaveText('Tab5')
  await expect(page.locator('.current')).toHaveCSS('transition-duration','0s')
  await expect(page).toHaveTitle('MooncakeUI showcase')
  expect(await layout()).toEqual(start)
  await page.goBack()
  await expect(page.locator('.current')).toHaveText('Cover')
  await expect(page).toHaveTitle('MooncakeUI showcase')
  expect(await layout()).toEqual(start)
})
