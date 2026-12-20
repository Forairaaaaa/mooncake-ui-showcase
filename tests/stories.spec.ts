import { test, expect } from '@playwright/test'
import { activateFigures } from '../src/client/figures'
import { story, publish, checkFigure } from '../src/catalog'

const sample = {
  slug: 'case-one', order: 1, draft: false, title: 'Case', heading: 'Paper',
  description: 'Moving panels', lang: 'en', theme: 'ice', side: 'left', demo: 'tab5',
}

test('story model protects the published order and image descriptions', () => {
  const one = {id:'first', data:story.parse(sample)}
  const two = {id:'second', data:story.parse({...sample, slug:'case-two', order:2, side:'right'})}
  expect(publish([two, one, {...one, data:{...one.data, draft:true}}])).toEqual([one,two])
  expect(() => publish([one,one])).toThrow(/Duplicate slug/)
  expect(() => publish([one,{...two,data:{...two.data,order:1}}])).toThrow(/Duplicate order/)
  expect(() => story.parse({...sample,demo:'unknown'})).toThrow()
  expect(() => story.parse({...sample,slug:'cover'})).toThrow()
  expect(() => checkFigure('image.png','','Caption')).toThrow(/image.png/)
})

test('no script reading order', async ({browser,baseURL}) => {
  const page = await browser.newPage({javaScriptEnabled:false})
  await page.goto(baseURL!)
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  await expect(page).toHaveURL(/#tab5$/)
  await expect(page.locator('#tab5 article h2')).toBeVisible()
  await expect(page.locator('#tab5 .demo-link')).toHaveAttribute('href', /^https:/)
  expect(await page.locator('#tab5 article').innerText()).toContain('GPIO')
  await page.close()
})

test('only the selected thumbnail expands in the article',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#tab5')
  const article = page.locator('#tab5 article')
  // Exercise the optional figure controls without publishing sample images.
  await article.evaluate(el=>{
    const figure = '<figure data-size="thumbnail"><span class="illustration" style="aspect-ratio:16/9">' +
      '<img width="160" height="90" alt="Sample"></span><figcaption>Sample</figcaption></figure>'
    el.insertAdjacentHTML('beforeend',figure.repeat(2))
  })
  await page.evaluate(activateFigures)
  const images = article.locator('figure img')
  const first = article.locator('figure button').first()
  for (const width of [1366,360]) {
    await page.setViewportSize({width,height:800})
    const column = await article.evaluate(el=>el.clientWidth)
    const compact = await images.first().evaluate(el=>el.clientWidth)
    expect(compact).toBeLessThan(column*.5)
    const height = await images.first().evaluate(el=>el.clientHeight)
    expect(height).toBeGreaterThan(60)
    expect(height).toBeCloseTo(compact*9/16,-1)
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
