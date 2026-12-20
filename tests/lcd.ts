import { expect, type Locator, type Page } from '@playwright/test'

// Read in logical LCD coordinates. Software fallback displays a smaller canvas.
export function pixel(screen: Locator, x: number, y: number) {
  return screen.evaluate((c:HTMLCanvasElement, [x,y]) => {
    const sample = document.createElement('canvas')
    sample.width = sample.height = 1
    const ctx = sample.getContext('2d')!
    ctx.drawImage(c, Math.floor(x*c.width/1280), Math.floor(y*c.height/720), 1, 1, 0, 0, 1, 1)
    return Array.from(ctx.getImageData(0,0,1,1).data).slice(0,3)
  },[x,y])
}

export async function homeScreen(page: Page) {
  await expect(page.locator('#tab5 .device')).toHaveAttribute('data-ready','',{timeout:12000})
  const screen = page.frameLocator('iframe').locator('canvas')
  // The red OFF button only appears after the white boot screen.
  await expect.poll(async () => {
    const [r,g] = await pixel(screen,1197,12)
    return r > 120 && g < 140
  },{timeout:10000}).toBe(true)
  return screen
}
