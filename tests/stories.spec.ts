import { test, expect } from '@playwright/test'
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
  await expect(page.locator('article h2')).toBeVisible()
  await expect(page.locator('.demo-link')).toHaveAttribute('href', /^https:/)
  expect(await page.locator('article').innerText()).toContain('GPIO')
  await page.close()
})
