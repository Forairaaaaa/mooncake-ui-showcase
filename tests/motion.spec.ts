import { test, expect } from '@playwright/test'

test('one notch advances between samples and settles without duplicated text',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=ready]')
  const clips = await page.evaluate(async ()=>{
    const section = document.querySelector<HTMLElement>('#tab5')!
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:100,bubbles:true,cancelable:true}))
    const clips = []
    for (let i=0; i<7; ++i) {
      await new Promise(requestAnimationFrame)
      clips.push(section.style.clipPath)
    }
    return clips
  })
  expect(new Set(clips).size).toBeGreaterThan(3)
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('article h2')).toHaveCount(1)
  await expect(page.locator('article p').first()).toHaveCSS('clip-path','none')
  await expect(page.locator('#tab5')).toBeFocused()
})

test('a long wheel tail is consumed while the destination is usable',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=ready]')
  const data = await page.evaluate(async ()=>{
    const previous = history.length
    const steps = [200,190,180,170,160,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]
    const chapter = document.querySelector<HTMLElement>('#tab5')!
    let arrived = false, consumed = true
    for (const deltaY of steps) {
      await new Promise(requestAnimationFrame)
      if (!chapter.inert && location.hash === '#tab5') arrived = true
      const handled = !document.body.dispatchEvent(
        new WheelEvent('wheel',{deltaY,bubbles:true,cancelable:true}))
      if (arrived && !handled) consumed = false
    }
    return {arrived,consumed,entries:history.length-previous,offset:chapter.scrollTop}
  })
  expect(data).toEqual({arrived:true,consumed:true,entries:1,offset:0})
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
  await expect(page.locator('iframe')).toHaveCount(1)
  await page.waitForTimeout(200)
  await page.mouse.move(1100,560)
  await page.mouse.wheel(0,160)
  await expect.poll(()=>page.locator('#tab5').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
})

test('motion preference can finish one card throw and clear idle effects',async ({page})=>{
  await page.goto('./')
  const deck = page.locator('.deck')
  await expect(deck).toHaveAttribute('data-state','ready')
  await page.locator('.switch').click()
  await expect(deck).toHaveAttribute('data-moving','switch')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(deck).toHaveAttribute('data-face','1')
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  await page.keyboard.press('ArrowUp')
  await expect(deck).toHaveAttribute('data-state','playing')
  await page.waitForTimeout(450)
  await expect(deck).toHaveAttribute('data-face','1')
  await expect(page.locator('canvas').first()).toHaveCSS('translate','none')
  await expect(page.locator('.count')).toHaveText('1/2')
})

test('interrupted turns leave no stale animation or offstage simulation',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=ready]')
  await page.keyboard.press('a')
  await page.locator('.count').click()
  await expect(page.locator('html')).toHaveAttribute('data-busy','')
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForTimeout(640)
  await expect(page.locator('.deck')).toHaveAttribute('data-state','paused')
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('h1 span').first()).toHaveCSS('opacity','1')
  await expect(page.locator('html')).not.toHaveAttribute('data-busy','')
  await page.locator('.count').click()
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('.brand').click()
  await page.goBack()
  await page.waitForTimeout(650)
  await expect(page.locator('#cover')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
})
