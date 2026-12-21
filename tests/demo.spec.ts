import { test, expect, type Locator, type Page } from '@playwright/test'
import { homeScreen, pixel } from './lcd'

test.use({reducedMotion:'no-preference'})

async function hoverDisplay(page:Page, display:Locator) {
  const box = (await display.boundingBox())!
  await page.mouse.move(box.x + box.width / 2,box.y + box.height / 2)
  await expect(page.locator('section:not([hidden]) :is(.tablet,.housing)')).toHaveCSS('transform','none')
}

test('a stationary Tab5 pauses the card sequence even across the iframe', async ({page}) => {
  await page.goto('./#tab5')
  const lcd = await homeScreen(page)
  const cardOpen = async () => Math.max(...await pixel(lcd,644,240)) < 55
  expect(await cardOpen()).toBe(false)
  await expect.poll(cardOpen,{timeout:9000}).toBe(true)
  await hoverDisplay(page,lcd)
  // Enough time for the minute wheel to turn and the demo to dismiss the RTC card.
  await page.waitForTimeout(7200)
  expect(await cardOpen()).toBe(true)
  const box = (await lcd.boundingBox())!
  await page.mouse.click(box.x + box.width * .04, box.y + box.height * .06)
  await page.mouse.move(5,5)
  await expect.poll(cardOpen).toBe(false)
  await page.waitForTimeout(5300)
  expect(await cardOpen()).toBe(false)
  await expect(page).toHaveURL(/#tab5$/)
})

test('the watch records a lap, tours its launcher and hands it over to the reader', async ({page}) => {
  await page.goto('./#stopwatch')
  const watch = page.locator('#stopwatch .handheld')
  const lcd = watch.locator('canvas')
  await expect(watch).toHaveAttribute('data-screen','stopwatch')
  const presses = await watch.evaluateHandle(device=>{
    const keys:string[] = []
    const observer = new MutationObserver(changes=>{
      for (const change of changes) {
        if (change.oldValue === null) keys.push((change.target as HTMLElement).dataset.key!)
      }
      if (keys.length >= 4) observer.disconnect()
    })
    observer.observe(device,{subtree:true,attributeFilter:['data-down'],attributeOldValue:true})
    return keys
  })
  await expect(lcd).toHaveAccessibleName(/^Stopwatch\. Watch home/,{timeout:8000})
  await expect(lcd).toHaveAccessibleName(/^WatchFace\./,{timeout:7000})
  expect(await presses.jsonValue()).toEqual(['2','1','2','1']) // Start, lap, stop, previous.
  await expect(watch.locator('[data-down]')).toHaveCount(0)
  await hoverDisplay(page,lcd)
  await page.waitForTimeout(3600)
  await expect(watch).toHaveAttribute('data-screen','home')
  await lcd.click()
  await expect(watch).toHaveAttribute('data-screen','face')
  await page.mouse.move(4,4)
  await lcd.blur()
  await page.waitForTimeout(5200)
  await expect(watch).toHaveAttribute('data-screen','face')
})

test('Cover Flow waits for idle, browses the shelf and respects a motion preference change', async ({page}) => {
  await page.goto('./#ipod')
  const player = page.locator('#ipod .handheld')
  await expect(player).toHaveAttribute('data-ready','')
  const lcd = player.locator('canvas')
  const sleeve = () => lcd.evaluate((c:HTMLCanvasElement) => {
    const sample = document.createElement('canvas')
    sample.width = sample.height = 30
    sample.getContext('2d')!.drawImage(c,200,90,235,190,0,0,30,30)
    return sample.toDataURL()
  })
  await hoverDisplay(page,lcd)
  const before = await sleeve()
  await page.waitForTimeout(3800)
  expect(await sleeve()).toBe(before)
  await page.mouse.move(4,4)
  await expect.poll(sleeve,{timeout:7200}).not.toBe(before)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForTimeout(1500)
  const still = await sleeve()
  await page.waitForTimeout(3800)
  expect(await sleeve()).toBe(still)
  await player.locator('.next-key').click()
  await expect.poll(sleeve).not.toBe(still)
})
