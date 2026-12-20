import { test, expect } from '@playwright/test'

test('one notch holds a partial reveal until further input, without duplicated text',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=auto]')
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
  await expect(page.locator('main')).toHaveAttribute('data-navigation','held')
  const radius = () => page.locator('#tab5').evaluate(el => el.style.clipPath)
  const held = await radius()
  expect(held).toContain('circle(')
  await page.waitForTimeout(300)
  expect(await radius()).toBe(held)
  await expect(page.locator('.current')).toHaveText('Cover')
  await page.mouse.wheel(0,510)
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('#tab5 article h2')).toHaveCount(1)
  await expect(page.locator('#tab5 article p').first()).toHaveCSS('clip-path','none')
  await expect(page.locator('#tab5')).toBeFocused()
})

test('a long wheel tail is consumed while the destination is usable',async ({page})=>{
  await page.setViewportSize({width:1920,height:1080})
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=auto]')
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
    return {arrived,consumed,entries:history.length-previous,offset:chapter.querySelector('article')!.scrollTop}
  })
  expect(data).toEqual({arrived:true,consumed:true,entries:1,offset:0})
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
  await expect(page.locator('iframe')).toHaveCount(1)
  await page.waitForTimeout(200)
  await page.mouse.move(1260,560)
  await page.mouse.wheel(0,160)
  await expect.poll(()=>page.locator('#tab5 article').evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
})

test('motion preference can finish one card throw and clear idle effects',async ({page})=>{
  await page.goto('./')
  const deck = page.locator('.deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('.switch').click()
  await expect(deck).toHaveAttribute('data-moving','switch')
  await page.emulateMedia({reducedMotion:'reduce'})
  await expect(deck).toHaveAttribute('data-face','1')
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  await page.keyboard.press('ArrowUp')
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.waitForTimeout(450)
  await expect(deck).toHaveAttribute('data-face','1')
  await expect(page.locator('.board').first()).toHaveCSS('translate','none')
  await expect(page.locator('.count')).toHaveText('1/4')
})

test('interrupted turns leave no stale animation or offstage simulation',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=auto]')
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
  await expect(page.locator('.deck')).toHaveAttribute('data-state','manual')
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('h1 span').first()).toHaveCSS('opacity','1')
  await expect(page.locator('html')).not.toHaveAttribute('data-busy','')
  await page.keyboard.press('PageDown')
  await expect(page).toHaveURL(/#tab5$/)
  await page.locator('.brand').click()
  await page.goBack()
  await page.waitForTimeout(650)
  await expect(page.locator('#cover')).toBeVisible()
  await expect(page.locator('iframe')).toHaveCount(0)
  await expect(page.locator('section:not([inert])')).toHaveCount(1)
})

test('only the page circle changes during a partial reveal',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=auto]')
  const isolated = await page.evaluate(async ()=>{
    document.body.dispatchEvent(new WheelEvent('wheel',{deltaY:110,bubbles:true,cancelable:true}))
    const page = document.querySelector<HTMLElement>('#tab5')!
    const elements = [...document.querySelectorAll<HTMLElement>('h1 span,.deck,.device,.display,h2,article,article > *')]
    for (let i = 0; i < 6; i++) {
      await new Promise(requestAnimationFrame)
      if (!page.style.clipPath.startsWith('circle(')) return false
      if (elements.some(el => el.style.opacity || el.style.clipPath || el.style.transform)) return false
    }
    return true
  })
  expect(isolated).toBe(true)
})

test('the deck tilts toward the pointer and settles on leave or reduced motion',async ({page})=>{
  await page.goto('./')
  await page.waitForSelector('.deck[data-state=auto]')
  await expect(page.locator('.controls,.directions')).toHaveCount(0)
  const cards = page.locator('.cards')
  const b = (await cards.boundingBox())!
  const pose = () => page.locator('.faces').evaluate(el => {
    const t = new DOMMatrix(getComputedStyle(el).transform)
    return [Math.sign(t.m13), Math.sign(t.m23)]
  })
  await page.mouse.move(b.x+b.width*.2,b.y+b.height*.2)
  await expect.poll(pose).toEqual([1,1])
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.deck')).toHaveAttribute('data-state','manual')
  await expect(cards).toHaveCSS('outline-style','none')
  expect(await pose()).toEqual([1,1])
  await page.mouse.move(b.x+b.width*.8,b.y+b.height*.8)
  await expect.poll(pose).toEqual([-1,-1])
  await page.mouse.move(10,10)
  await expect(page.locator('.faces')).toHaveCSS('transform','none')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.mouse.move(b.x+b.width*.2,b.y+b.height*.2)
  await expect(page.locator('.faces')).toHaveCSS('transform','none')
})
