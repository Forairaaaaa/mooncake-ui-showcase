import {test, expect, type Locator, type Page} from '@playwright/test'

async function snapshot(page:Page) {
  return page.locator('#arcade .cards canvas').evaluate((c:HTMLCanvasElement) => c.toDataURL())
}

async function expectHintFade(hint:Locator) {
  const timing = await hint.evaluate(el=>{
    const fade = el.getAnimations()[0]
    fade.currentTime = 7900
    return {state:fade.playState, opacity:getComputedStyle(el).opacity, ...fade.effect!.getTiming()}
  })
  expect(timing).toMatchObject({state:'running',opacity:'1',delay:8000,duration:250})
  await expect(hint).toHaveCSS('opacity','0')
}

async function expectHintMarks(hint:Locator, keys:string[]) {
  const fans = hint.locator('.hint-rays')
  await expect(fans).toHaveCount(keys.length)
  for (const [i,key] of keys.entries()) {
    const fan = fans.nth(i)
    await expect(fan.locator('path')).toHaveCount(3)
    const placement = await fan.evaluate((el,{key,right})=>{
      const control = el.closest('.cards')!.querySelector(key)!.getBoundingClientRect()
      const lead = el.querySelector('path')!
      const line = lead.getBoundingClientRect()
      return {
        horizontal: lead.getBBox().height === 0,
        gap: right ? line.left-control.right : control.left-line.right,
        offset: Math.abs(line.top + line.height/2 - control.top - control.height/2),
        inFrame: line.left >= 0 && line.right <= innerWidth,
      }
    },{key,right:i === 1})
    expect(placement).toMatchObject({horizontal:true,inFrame:true})
    expect(placement.gap).toBeGreaterThan(0)
    // The card can tilt a few degrees while floating.
    expect(placement.offset).toBeLessThan(4)
  }
}

async function expectGrain(deck:Locator) {
  for (const board of await deck.locator('.board').all()) {
    const grain = await board.evaluate(el=>{
      const layer = getComputedStyle(el,'::after')
      const line = getComputedStyle(document.querySelector('.cover-copy p')!,'::after')
      return {
        same:layer.maskImage.startsWith('url(') && line.maskImage === layer.maskImage,
        lineScale:parseFloat(line.maskSize) / parseFloat(layer.maskSize),
        alpha:parseFloat(layer.opacity), events:layer.pointerEvents, motion:layer.animationName,
      }
    })
    expect(grain).toMatchObject({same:true, events:'none', motion:'none'})
    expect(grain.lineScale).toBeGreaterThan(1)
    expect(grain.lineScale).toBeLessThan(1.5)
    expect(grain.alpha).toBeGreaterThan(0)
    expect(grain.alpha).toBeLessThan(.5)
  }
}

async function expectPalette(deck:Locator) {
  const colors = await deck.locator('canvas').evaluate((c:HTMLCanvasElement)=>{
    const pixels = c.getContext('2d')!.getImageData(0,0,c.width,c.height).data
    let ink = false, accent = false
    for (let i=0;i<pixels.length;i+=4) {
      const r=pixels[i], g=pixels[i+1], b=pixels[i+2]
      if (r===65 && g===65 && b===65) ink = true
      if (r===245 && g===110 && b===110) accent = true
      // Grey ink and the red accents have equal green and blue channels.
      if (g!==b || r<g) throw Error('Unexpected colour on a game card')
    }
    return {paper:Array.from(pixels.slice(0,4)), ink, accent}
  })
  expect(colors).toEqual({paper:[0,0,0,0],ink:true,accent:true})
}

test('the cover uses the game accent for showcase and one paper colour under the grain',async ({page})=>{
  await page.goto('./')
  const paper = 'rgb(246, 246, 246)'
  const cover = page.locator('#cover')
  await expect(cover).toHaveCSS('background-color',paper)
  await expect(cover.locator('h1 span').first()).toHaveCSS('color','rgb(65, 65, 65)')
  await expect(cover.locator('h1 span').last()).toHaveCSS('color','rgb(245, 110, 110)')
  await expect(cover.locator('.board')).toHaveCSS('background-color',paper)
  for (const layer of await cover.locator('.board, .cover-copy p, .cover-stream').all()) {
    expect(await layer.evaluate(el=>getComputedStyle(el,'::after').backgroundColor)).toBe(paper)
  }
})

test('the cover opens and returns to Stack after either other game',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const frames = page.locator('.cover-games')
  const board = frames.locator('.cover-board')
  const titles = frames.locator('.empty-frame text')
  for (const name of ['Trail','Flight']) {
    await expect(frames.locator('[data-slot=Stack] .cards')).toHaveAttribute('data-game','Stack')
    await expect(titles).toHaveText(['Trail','Flight'])
    await frames.getByRole('button',{name:'Switch to '+name}).click()
    await expect(board).toHaveAttribute('data-game',name)
    await expect(titles).toHaveText(name==='Trail' ? ['Stack','Flight'] : ['Trail','Stack'])
    await expect(frames.getByRole('button',{name:'Switch to Stack'}).locator('text')).toHaveText('Stack')
    await expect(board.locator('.score')).toBeHidden()
    await expectPalette(board)
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('PageDown')
    await expect(page.locator('#ipod')).toBeFocused()
    await page.keyboard.press('PageUp')
    await expect(page.locator('#cover')).toBeFocused()
    await expect(frames.locator('[data-slot=Stack] .cards')).toHaveAttribute('data-game','Stack')
    await expect(frames.locator('canvas')).toHaveCount(1)
    await expect(frames.locator('canvas')).toHaveAttribute('width','360')
    await expect(frames.locator('.empty-frame')).toHaveCount(2)
    await expect(board.locator('.score')).toBeVisible()
    await expect(frames.locator('.cover-game')).toHaveAttribute('data-state','auto')
  }
})

test('Flight uses the wide cover frame, fires both colours and accepts held directions',async ({page})=>{
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const frames = page.locator('.cover-games')
  const slots = () => frames.locator('[data-slot]').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().toJSON()))
  const canvas = frames.locator('canvas')
  await expect(frames.locator('.cover-board')).toHaveAttribute('data-game','Stack')
  const initial = await slots()
  await frames.getByRole('button',{name:'Switch to Flight'}).click()
  const board = frames.locator('[data-slot=Flight] .cover-board')
  await expect(board).toHaveAttribute('data-game','Flight')
  await expect(canvas).toHaveAttribute('width','736')
  await expect(canvas).toHaveAttribute('height','160')
  await expectGrain(board)
  expect(await slots()).toEqual(initial)
  const pixel = (x:number,y:number) => canvas.evaluate((c:HTMLCanvasElement,[x,y])=>
    [...c.getContext('2d')!.getImageData(x,y,1,1).data],[x,y])
  const ink = [65,65,65,255], red = [245,110,110,255]
  expect(await pixel(104,80)).toEqual(ink)
  expect(await pixel(164,80)).toEqual(red)
  expect([await pixel(444,44),await pixel(444,116)]).toContainEqual(ink)
  await page.keyboard.down('w')
  await page.clock.runFor(320)
  await page.keyboard.up('w')
  expect(await pixel(104,28)).toEqual(ink)
  expect(await pixel(104,80)).toEqual([0,0,0,0])
  await expect(board).toHaveAttribute('data-score','10')
  await frames.getByRole('button',{name:'Switch to Trail'}).click()
  await expect(canvas).toHaveAttribute('width','360')
  await expect(frames.locator('[data-slot=Trail] .cards')).toHaveAttribute('data-game','Trail')
  expect(await slots()).toEqual(initial)
})

test('the cover plays Stack automatically until its frame is activated', async ({page}) => {
  const requests:string[] = []
  page.on('request', r => {
    if (r.url().includes('/demos/')) requests.push(r.url())
  })
  await page.goto('./')
  await page.waitForSelector('.enhanced')
  const cover = page.locator('#cover')
  const game = cover.locator('.cover-game')
  const board = game.locator('.cover-board')
  await expect(cover.locator('.deck, .switch')).toHaveCount(0)
  await expect(cover.locator('.cover-games > *')).toHaveCount(3)
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(board).toHaveAttribute('data-game','Stack')
  await expect(cover.locator('.cover-games .board')).toHaveCount(1)
  await expect(game.locator('canvas')).toBeVisible()
  await expect(game.locator('.cover-controls')).toBeHidden()
  await expect(game).not.toHaveAttribute('data-starting',/.*/)
  await expectPalette(game)
  await expectGrain(game)
  const before = await board.boundingBox()
  await board.hover()
  await expect(board.locator('.score')).toHaveText('000')
  await expect(board).not.toContainText(/Play|Loading/)
  await expect(game).toHaveAttribute('data-state','auto')
  expect(requests.every(url=>url.includes('/demos/games-'))).toBe(true)
  await board.click()
  await expect(game).toHaveAttribute('data-state','manual')
  await expect(game.locator('.cover-controls button')).toHaveCount(4)
  expect(await board.boundingBox()).toEqual(before)
  await page.keyboard.press('Escape')
  await expect(board).not.toBeFocused()
  await expect(game).toHaveAttribute('data-state','manual')
  expect(requests.filter(url => url.includes('games.wasm'))).toHaveLength(1)
})

test('choosing the empty square moves one game and clears its previous input',async ({page})=>{
  await page.goto('./')
  const frames = page.locator('.cover-games')
  const game = frames.locator('.cover-game')
  const board = game.locator('.cards')
  await expect(board).toHaveAttribute('data-game','Stack')
  const canvas = await board.locator('canvas').elementHandle()
  await page.keyboard.down('a')
  await expect(game).toHaveAttribute('data-state','manual')
  await frames.getByRole('button',{name:'Switch to Trail'}).click()
  await expect(frames.locator(':scope > :first-child .cards')).toHaveAttribute('data-game','Trail')
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(game.locator('[data-down]')).toHaveCount(0)
  await expect(game.locator('.cover-controls')).toBeHidden()
  await expect(game.locator('.score')).toBeHidden()
  await expect(board).toBeFocused()
  await page.keyboard.up('a')
  await page.keyboard.press('ArrowLeft')
  await expect(game).toHaveAttribute('data-state','manual')
  await frames.getByRole('button',{name:'Switch to Stack'}).press('Enter')
  await expect(frames.locator(':scope > :nth-child(2) .cards')).toHaveAttribute('data-game','Stack')
  await expect(game.locator('.score')).toBeVisible()
  await expect(board).toBeFocused()
  await expect(frames.locator('canvas')).toHaveCount(1)
  expect(await canvas!.evaluate(el=>el.isConnected)).toBe(true)
})

test('the cover insets the keys on the right between two bursts without a caption or focus outline',async ({page})=>{
  await page.setViewportSize({width:1440,height:900})
  await page.goto('./')
  const board = page.locator('.cover-board')
  const hint = page.locator('.cover-controls .key-hint')
  const map = hint.locator('.key-map')
  const key = (code:string) => map.locator(`[data-code="${code}"]`)
  await expect(board).toHaveAttribute('data-game','Stack')
  await expect(hint).toBeHidden()
  await board.click()
  await expect(hint.locator('.takeover')).toHaveCount(0)
  await expect(page.locator('.cover-game')).not.toContainText('Over to You!')
  await expect(hint).toBeVisible()
  await expect(map).toHaveCSS('transform','none')
  await expectHintMarks(hint,['[data-code=KeyA]','[data-code=ArrowRight]'])
  await expect(hint.locator('.hint-rays path').first()).toHaveCSS('animation-name','hit-marks')
  await expect(hint.locator('.hint-rays path').last()).toHaveCSS('opacity','0')
  const aligned = await map.evaluate(el=>{
    // Compare positions in the card's local coordinates while it floats.
    const controls = el.closest<HTMLElement>('.cover-controls')!
    const card = el.closest<HTMLElement>('.board')!
    const position = (code:string) => el.querySelector<SVGGElement>(`[data-code="${code}"]`)!.getCTM()!
    const w = position('KeyW'), up = position('ArrowUp')
    const gap = card.offsetWidth - controls.offsetLeft - controls.offsetWidth
    return controls.offsetParent === card && Math.abs(gap - card.offsetWidth*.075) <= 1 &&
      controls.offsetTop === card.offsetHeight && controls.offsetWidth < card.offsetWidth * .35 &&
      w.e < up.e && Math.abs(w.f-up.f) < .5
  })
  expect(aligned).toBe(true)
  expect(await hint.evaluate(el=>el.getAnimations()[0].playState)).toBe('paused')
  for (const [input,code] of [['a','KeyA'],['ArrowRight','ArrowRight']]) {
    await page.keyboard.down(input)
    await expect(board).toBeFocused()
    await expect(board).toHaveCSS('outline-style','none')
    await expect(board.locator('.playfield')).toHaveCSS('border-width','1px')
    await expect(key(code)).toHaveAttribute('data-down','')
    await page.keyboard.up(input)
    await expect(key(code)).not.toHaveAttribute('data-down','')
  }
  const before = await stackRows(board)
  const drop = (await key('KeyS').boundingBox())!
  await page.mouse.click(drop.x+drop.width/2,drop.y+drop.height/2)
  expect(await stackRows(board)).not.toEqual(before)
  await expectHintFade(hint)
  await expect(hint).toBeHidden()
  await board.click()
  await expect(hint).toBeHidden()
})

test('failure is recoverable without device downloads',async ({page}) => {
  const urls:string[] = []
  page.on('request',r=>urls.push(r.url()))
  await page.route('**/games.wasm*',r=>r.abort())
  await page.goto('./')
  const retry = page.locator('#cover .retry')
  await expect(retry).toBeVisible()
  expect(urls.some(s=>s.includes('/tab5-') || s.endsWith('.webp'))).toBe(false)
  await page.unroute('**/games.wasm*')
  await retry.click()
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
})

test('a slow cover load shows no prompt and returns to autoplay after leaving',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  let release!:()=>void
  const gate = new Promise<void>(resolve=>release=resolve)
  await page.route('**/games.wasm*',async route=>{ await gate; await route.continue().catch(()=>{}) })
  const request = page.waitForRequest('**/games.wasm*')
  await page.goto('./')
  const game = page.locator('.cover-game')
  await request
  await expect(game).toHaveAttribute('data-state','loading')
  await game.locator('.cover-board').hover()
  await expect(game).not.toContainText(/Play|Loading/)
  await expect(game.locator('.score')).toBeHidden()
  await page.keyboard.press('PageDown')
  await expect(page.locator('#ipod')).toBeFocused()
  release()
  await page.locator('.brand').click()
  await expect(game).toHaveAttribute('data-state','auto')
  await expectPalette(game)
})

test('the cover returns to autoplay after inactivity or leaving the chapter',async ({page})=>{
  await page.clock.install()
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const game = page.locator('.cover-game')
  const board = game.locator('.cover-board')
  await expect(game).toHaveAttribute('data-state','auto')
  await page.keyboard.press('ArrowLeft')
  await expect(game).toHaveAttribute('data-state','manual')
  await page.clock.fastForward(50000)
  await page.keyboard.press('d')
  await page.clock.fastForward(50000)
  await expect(game).toHaveAttribute('data-state','manual')
  await page.clock.fastForward(11000)
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(game.locator('.cover-controls')).toBeHidden()
  await board.click()
  await expect(game).toHaveAttribute('data-state','manual')
  await page.keyboard.press('PageDown')
  await expect(page.locator('#ipod')).toBeFocused()
  await page.keyboard.press('PageUp')
  await expect(game).toHaveAttribute('data-state','auto')
  await expect(game.locator('.cover-controls')).toBeHidden()
  await expectPalette(game)
})

// Exercise the original three-game deck in its remaining home, Arcade.
async function openStack(page: Page) {
  await page.goto('./#arcade')
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await deck.locator('.switch').click()
  await expect(deck).toHaveAttribute('data-face','0')
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
}

test('Arcade cards use the chapter paper with the cover ink and grain',async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#arcade')
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await expect(deck.locator('.gamepad, .card-shell, .shadow')).toHaveCount(0)
  await expectGrain(deck)
  const paper = await page.locator('#arcade').evaluate(el=>getComputedStyle(el).backgroundColor)
  for (const board of await deck.locator('.board').all()) {
    await expect(board).toHaveCSS('background-color',paper)
    await expect(board).toHaveCSS('box-shadow','none')
  }
  for (const [step,face] of [2,0,1,2].entries()) {
    if (step) await deck.locator('.switch').click()
    await expect(deck).toHaveAttribute('data-face',String(face))
    const front = deck.locator('.board[data-depth="0"]')
    await expect(front).toHaveCSS('background-color',paper)
    await expect(front).toHaveCSS('outline-color','rgb(170, 170, 170)')
    expect(await front.evaluate(el=>getComputedStyle(el,'::after').bottom)).toBe('0px')
    await expect(deck.locator('.score')).toHaveCSS('color','rgb(65, 65, 65)')
    await expectPalette(deck)
    await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  }
})

test('one canvas, a fresh opening on every swap and a single takeover cue',async ({page}) => {
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await expect(deck.locator('.cards')).toHaveAttribute('data-game','Stack')
  await expect(deck.locator('canvas')).toHaveCount(1)
  const canvas = await deck.locator('canvas').elementHandle()
  await page.waitForSelector('#arcade .deck:not([data-starting])')
  const first = await snapshot(page)
  await expect.poll(async () => (await snapshot(page)) !== first).toBe(true)
  await page.keyboard.press('ArrowDown')
  await expect(deck).toHaveAttribute('data-state','manual')
  const hint = deck.locator('.key-hint')
  const cue = hint.locator('.takeover')
  await expect(cue).toHaveText('Over to You!')
  await expect(deck.getByRole('status')).toHaveText('Stack. Over to You!')
  await expect.poll(()=>cue.evaluate(el=>parseFloat(getComputedStyle(el).opacity))).toBeGreaterThan(.5)
  await expect(cue).toBeInViewport({ratio:1})
  await expect(cue).toHaveCSS('rotate','none')
  await expect(cue).toHaveCSS('transform','none')
  const map = hint.locator('.key-map')
  await expect(map).toHaveCSS('rotate','none')
  await expect(map).toHaveCSS('transform','none')
  await expectHintMarks(hint,['[data-code=KeyA]'])
  await expect(map.locator('rect')).toHaveCount(8)
  await expect(map.locator('text')).toHaveText(['W','A','S','D'])
  await expect(map.locator('path')).toHaveCount(4)
  await expect(hint).toHaveCSS('opacity','1')
  await expect(map).toHaveCSS('opacity','1')
  const corner = await map.evaluate(el => {
    const board = el.closest('.board')!.getBoundingClientRect()
    const keys = el.getBoundingClientRect()
    return {beside: keys.left + keys.width/2 < board.left, bottom: (board.bottom-keys.bottom)/board.height}
  })
  expect(corner.beside).toBe(true)
  expect(Math.abs(corner.bottom)).toBeLessThan(.1)
  await page.keyboard.press('Escape')
  await expect(deck).toHaveAttribute('data-state','manual')
  for (const face of [1,2,0]) {
    await page.locator('#arcade .switch').click()
    await expect(deck).toHaveAttribute('data-face',String(face))
    await expect(deck).toHaveAttribute('data-starting','')
    await expect(deck).toHaveAttribute('data-state','auto')
    await expect(hint).toHaveCSS('opacity','0')
    await expect(deck.locator('.board').nth(face).locator('.key-map')).toHaveCount(1)
    expect(await canvas!.evaluate((c,i)=>c.closest('.board') === document.querySelectorAll('#arcade .board')[i],face)).toBe(true)
    await expect(deck).not.toHaveAttribute('data-moving',/.+/)
    await page.waitForSelector('#arcade .deck:not([data-starting])')
    if (face === 1) {
      await expect(deck.locator('.cards')).toHaveAttribute('data-game','Trail')
      await expect(deck.locator('.score')).toBeHidden()
      continue
    }
    if (face === 2) {
      await expect(deck.locator('.cards')).toHaveAttribute('data-game','Bricks')
      await expect(deck.locator('.score')).toBeVisible()
      continue
    }
    const blocks = await snapshot(page)
    await expect(deck.locator('.cards')).toHaveAttribute('data-score','0')
    await page.keyboard.press('ArrowLeft')
    await expect(deck).toHaveAttribute('data-state','manual')
    expect((await snapshot(page)) !== blocks).toBe(true)
    await page.keyboard.down('a')
    await expect(map.locator('[data-down]')).toHaveAttribute('data-code','KeyA')
    await page.keyboard.up('a')
    await expect(map.locator('[data-down]')).toHaveCount(0)
    await expect(map).toHaveCSS('opacity','1')
    await expectHintFade(hint)
    await page.keyboard.press('d')
    await expect(deck).toHaveAttribute('data-state','manual')
    expect(await hint.evaluate(el=>el.getAnimations({subtree:true}).length)).toBe(0)
    await expect(page.locator('#arcade .score')).toHaveCSS('font-weight','700')
    await expect(page.locator('#arcade .score')).toHaveCSS('font-family',/Lora/)
    await expect(page.locator('#arcade .score')).toHaveText(/^\d{3,6}$/)
  }
  await expect(page.locator('.count')).toHaveText('8/8')
})

test('both key groups and the caption fit small screens during the pop',async ({page})=>{
  await page.setViewportSize({width:568,height:320})
  await openStack(page)
  await expect(page.locator('#arcade .deck')).toHaveAttribute('data-state','auto')
  await page.keyboard.press('ArrowLeft')
  const cue = page.locator('#arcade .takeover')
  await cue.evaluate(el=>{
    const animation = el.getAnimations()[0]
    animation.pause()
    animation.currentTime = 150
  })
  for (const [width,height] of [[568,320],[320,568]]) {
    await page.setViewportSize({width,height})
    await expect(page.locator('#arcade .key-map')).toBeInViewport({ratio:1})
    await expect(cue).toBeInViewport({ratio:1})
    await expect(cue).toHaveCSS('rotate','none')
  }
})

test.describe('first input after switching games',()=>{
  test.use({hasTouch:true})

  test('clicks and taps keep the caption and keys together until the first direction',async ({page})=>{
    await openStack(page)
    const cards = page.locator('#arcade .cards')
    await expect(page.locator('#arcade .deck')).toHaveAttribute('data-state','auto')
    for (const face of [0,1]) {
      if (face) {
        await page.locator('#arcade .switch').click()
        await page.waitForSelector('#arcade .deck[data-face="1"]:not([data-moving])')
      }
      const b = (await cards.boundingBox())!
      const x = b.x + b.width * (face ? .6 : .36)
      const y = b.y + b.height * (face ? .12 : .56)
      if (face) await page.touchscreen.tap(x,y)
      else await page.mouse.click(x,y)
      const hint = cards.locator('.key-hint')
      const cue = hint.locator('.takeover')
      await expect(cards.locator('.tap-pop')).toHaveCount(0)
      await expect(hint).toHaveCSS('opacity','1')
      await expect(cue).toHaveCSS('opacity','1')
      const aboveKeys = () => cue.evaluate(el=>{
        const label = el.getBoundingClientRect()
        const keys = el.parentElement!.querySelector('.key-map')!.getBoundingClientRect()
        return label.bottom < keys.top && label.left < keys.right && label.right > keys.left
      })
      expect(await aboveKeys()).toBe(true)
      if (!face) {
        expect(await hint.evaluate(el=>el.getAnimations()[0].playState)).toBe('paused')
        await expect(hint).toHaveCSS('opacity','1')
        await expect(cue).toHaveCSS('opacity','1')
        await expect(hint.locator('.key-map')).toHaveCSS('opacity','1')
      }
      const left = b.x + b.width*.12
      await page.mouse.click(left,y)
      await expect(cards.locator('.tap-pop')).toHaveCount(0)
      expect(await aboveKeys()).toBe(true)
      await expect(hint).toHaveCSS('opacity','1')
      await expectHintFade(hint)
    }
  })

  test('the first tap takes over the incoming card, even during the spring',async ({page})=>{
    const start = new Date('2026-01-01T00:00:00Z')
    await page.clock.install({time:start})
    await page.clock.pauseAt(new Date(+start+1000))
    await page.emulateMedia({reducedMotion:'reduce'})
    await openStack(page)
    await page.emulateMedia({reducedMotion:'no-preference'})
    const deck = page.locator('#arcade .deck')
    const cards = deck.locator('.cards')
    await expect(deck).toHaveAttribute('data-state','auto')
    await page.clock.runFor(1000)

    // Before the cards cross, during the return spring, and after settling.
    for (const [delay,x,face] of [[60,.5,1],[225,.18,2],[225,.5,0],[1000,.5,1]]) {
      const target = (await deck.locator('.switch').boundingBox())!
      await page.mouse.click(target.x + target.width/2, target.y + target.height/2)
      await page.clock.runFor(delay)
      const box = (await cards.boundingBox())!
      const px = box.x + box.width*x, py = box.y + box.height/2
      if (face) await page.touchscreen.tap(px,py)
      else await page.mouse.click(px,py)
      await page.clock.runFor(160)
      await expect(deck).toHaveAttribute('data-face',String(face))
      await expect(deck).toHaveAttribute('data-state','manual')
      await expect(deck).not.toHaveAttribute('data-starting','')
      await expect(cards).toBeFocused()
      await page.clock.runFor(550)
      await expect(deck).not.toHaveAttribute('data-moving',/.+/)
      await expect(deck).toHaveAttribute('data-state','manual')
    }
  })
})

test('a collision flashes twice and starts a fresh round without giving up control',async ({page}) => {
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('#arcade .switch').click()
  await page.waitForSelector('#arcade .deck[data-face="1"]:not([data-moving])')
  await page.keyboard.press('ArrowRight')
  await expect(deck).toHaveAttribute('data-state','manual')
  const pulses = await deck.evaluate(el=>new Promise<number>(resolve=>{
    const ctx = el.querySelector('canvas')!.getContext('2d')!
    const start = performance.now()
    let dim = false, flashes = 0
    function sample() {
      if (el.hasAttribute('data-starting') || performance.now() - start > 4000) return resolve(flashes)
      // The snake can approach either side on a random starting row.
      let next = false
      for (const x of [9,351]) {
        const edge = ctx.getImageData(x,0,1,360).data
        for (let y = 9; y < 360; y += 18) {
          const red = edge[y*4]
          if (red > 175 && red < 222) next = true
        }
      }
      if (next && !dim) flashes++
      dim = next
      requestAnimationFrame(sample)
    }
    sample()
  }))
  expect(pulses).toBe(2)
  await expect(deck).toHaveAttribute('data-state','manual')
  await expect(deck).not.toHaveAttribute('data-starting','')
  await expect(page.locator('.game-status,.restart,.result,.resume')).toHaveCount(0)
})

test('long inactivity is measured from the last input',async ({page})=>{
  await page.clock.install()
  await page.emulateMedia({reducedMotion:'reduce'})
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.keyboard.press('ArrowLeft')
  await page.clock.fastForward(50000)
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.keyboard.press('ArrowRight')
  await page.clock.fastForward(50000)
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.clock.fastForward(11000)
  await expect(deck).toHaveAttribute('data-state','auto')
})

test('keyboard and touch take over through focus loss until a chapter change',async ({browser,baseURL}) => {
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  const cards = page.locator('#arcade .cards')
  await expect(deck).toHaveAttribute('data-state','auto')
  for (const option of [{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{repeat:true}]) {
    await page.locator('body').dispatchEvent('keydown',{code:'KeyD',key:'d',...option})
  }
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('#arcade .switch').tap()
  await expect(deck).toHaveAttribute('data-face','1')
  const b = (await cards.boundingBox())!
  for (const [key,dir] of [['w','Up'],['a','Left'],['s','Down'],['d','Right']]) {
    for (const code of [key,'Arrow'+dir]) {
      await page.keyboard.press(code)
      await expect(deck).toHaveAttribute('data-state','manual')
      await expect(page.locator('#arcade .key-hint')).toHaveCSS('opacity','0')
      await page.keyboard.press('Escape')
      await expect(cards).not.toBeFocused()
      await expect(deck).toHaveAttribute('data-state','manual')
    }
    const x = dir === 'Left' ? .15 : dir === 'Right' ? .85 : .5
    const y = dir === 'Up' ? .15 : dir === 'Down' ? .85 : .5
    await page.touchscreen.tap(b.x + b.width*x, b.y + b.height*y)
    await expect(deck).toHaveAttribute('data-state','manual')
    await page.keyboard.press('Escape')
  }
  await page.keyboard.down('a')
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.keyboard.up('a')
  await page.keyboard.press('d')
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    Reflect.deleteProperty(document,'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(deck).toHaveAttribute('data-state','manual')
  await page.locator('summary').tap()
  await page.locator('nav a[href="#tab5"]').tap()
  const offstage = await snapshot(page)
  await page.waitForTimeout(280)
  expect((await snapshot(page)) === offstage).toBeTruthy()
  await page.goBack()
  await expect(deck).toHaveAttribute('data-state','auto')
  await expect(deck).not.toHaveAttribute('data-starting','')
  await expect.poll(async () => (await snapshot(page)) !== offstage).toBe(true)
  await page.locator('#arcade .switch').focus()
  await page.keyboard.press('Enter')
  await expect(deck).toHaveAttribute('data-face','2')
  await page.close()
})

test('vertical and diagonal pulls follow the finger and spring back through rest',async ({page})=>{
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  const cards = page.locator('#arcade .cards')
  await expect(deck).toHaveAttribute('data-state','auto')
  const b = (await cards.boundingBox())!
  const x=b.x+b.width/2, y=b.y+b.height/2
  const front = page.locator('#arcade .board').first()
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y+70)
  await expect(page.locator('#arcade .board').last()).toHaveCSS('box-shadow','none')
  await expect(front).toHaveCSS('box-shadow','none')
  const offset = () => front.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m42)
  expect(await offset()).toBeCloseTo(70,0)
  await page.mouse.move(x+14,y+90)
  expect(await offset()).toBeCloseTo(90,0)
  await page.waitForTimeout(120)
  await front.evaluate(el=>{
    const positions:number[] = []
    Object.assign(el,{positions})
    function trace() {
      positions.push(new DOMMatrix(getComputedStyle(el).transform).m42)
      if (el.closest('[data-moving]')) requestAnimationFrame(trace)
    }
    el.closest('.cards')!.addEventListener('pointerup',()=>requestAnimationFrame(trace),{once:true})
  })
  await page.mouse.up()
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  const positions = await front.evaluate(el=>(el as HTMLElement & {positions:number[]}).positions)
  expect(positions.slice(0,2).some(y=>y < 89)).toBeTruthy()
  expect(Math.min(...positions)).toBeLessThan(-1)
  expect(await offset()).toBe(0)
  await expect(deck).toHaveAttribute('data-face','0')
})

test('fast throw and lost capture keep history',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  const cards = page.locator('#arcade .cards')
  await expect(deck).toHaveAttribute('data-state','auto')
  const length = await page.evaluate(()=>history.length)
  const b = (await cards.boundingBox())!
  const x=b.x+b.width/2, y=b.y+b.height/2
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+150,y)
  await expect(deck).toHaveAttribute('data-moving','drag')
  await page.keyboard.press('w')
  await expect(deck).toHaveAttribute('data-state','auto')
  await cards.evaluate(el=>el.releasePointerCapture(1))
  await page.mouse.move(x+170,y)
  await page.mouse.up()
  await expect(deck).toHaveAttribute('data-face','0')
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x+b.width*.26,y)
  await page.mouse.up()
  await expect(deck).toHaveAttribute('data-face','1')
  await expect(deck).toHaveAttribute('data-state','auto')
  expect(await page.evaluate(()=>history.length)).toBe(length)
})

test('playing keeps the card slant without an outline or pause controls',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await openStack(page)
  const deck = page.locator('#arcade .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  const cards = page.locator('#arcade .cards')
  const front = cards.locator('.board').first()
  const tilt = await front.evaluate(c=>getComputedStyle(c).transform)
  expect(await front.evaluate(c=>new DOMMatrix(getComputedStyle(c).transform).m12)).toBeLessThan(0)
  await page.keyboard.press('ArrowLeft')
  await expect(cards).toHaveCSS('outline-style','none')
  await expect(front).toHaveCSS('transform',tilt)
  await expect(page.locator('.resume')).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(deck).toHaveAttribute('data-face','1')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect(deck).toHaveAttribute('data-state','manual')
  await expect(page.locator('.game-status')).toHaveCount(0)
})

function stackRows(cards:Locator) {
  // Sample the 14 × 20 cell centres, excluding the preview and divider.
  return cards.locator('canvas').evaluate((canvas:HTMLCanvasElement)=>{
    const pixels = canvas.getContext('2d')!.getImageData(0,0,360,360).data
    const rows:number[] = []
    for (let y=0;y<20;y++) for (let x=0;x<14;x++) {
      const i = ((28+16*y)*360+31+16*x)*4
      if (pixels[i+3] && pixels[i]<160) rows.push(y)
    }
    return rows
  })
}

test('Stack drops once per Down, S or bottom tap, even when a key is held',async ({browser,baseURL})=>{
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.goto(baseURL!)
  const cards = page.locator('.cover-board')
  await expect(cards).toHaveAttribute('data-game','Stack')
  await cards.tap()
  const occupied = () => stackRows(cards)
  const opening = await occupied()
  expect([10,11,12]).toContain(opening.filter(row=>row===19).length)
  expect(opening.filter(row=>row===18).length).toBeGreaterThanOrEqual(2)
  const initial = opening.length
  const afterDrops = async (n:number) =>
    initial + 4*n - 14*Number(await cards.getAttribute('data-score'))/10
  for (const [i,key] of ['ArrowDown','s'].entries()) {
    await page.keyboard.down(key)
    const landing = await occupied()
    expect(landing).toHaveLength(await afterDrops(i+1))
    expect(landing.filter(y=>y<3)).toHaveLength(4)
    await page.clock.runFor(250)
    await page.keyboard.down(key)
    await page.clock.runFor(250)
    expect(await occupied()).toEqual(landing)
    await page.keyboard.up(key)
  }
  const box = (await cards.boundingBox())!
  await page.touchscreen.tap(box.x+box.width/2,box.y+box.height*.85)
  expect(await occupied()).toHaveLength(await afterDrops(3))
  await page.getByRole('button',{name:'Rotate'}).tap()
  expect(await occupied()).toHaveLength(await afterDrops(3))
  await page.getByRole('button',{name:'Drop'}).tap()
  expect(await occupied()).toHaveLength(await afterDrops(4))
  await page.close()
})

test('Stack lines up for four beats, drops into the notch and clears on five',async ({page})=>{
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  // Skip the title delay, then observe the normal motion between beats.
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const cards = page.locator('.cover-board')
  await expect(cards).toHaveAttribute('data-game','Stack')
  await page.emulateMedia({reducedMotion:'no-preference'})
  const first = await stackRows(cards)
  for (let beat=1; beat<=4; ++beat) {
    await page.clock.runFor(beat===1 ? 1080 : 1000)
    const rows = await stackRows(cards)
    expect(rows).toHaveLength(first.length)
    expect(rows[0]).toBe(first[0]+beat)
    await expect(cards).toHaveAttribute('data-score','0')
  }
  const frame = () => cards.locator('canvas').evaluate((c:HTMLCanvasElement) => c.toDataURL())
  const aligned = await frame()
  await page.clock.runFor(896)
  expect(await frame()).toBe(aligned)
  await expect(cards).toHaveAttribute('data-score','0')
  await page.clock.runFor(80)
  await expect(cards).toHaveAttribute('data-score','10')
  expect((await stackRows(cards)).filter(y=>y<3)).toHaveLength(4)
  await cards.click()
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','manual')
  await expect(cards).toHaveAttribute('data-score','10')
})

test('Stack and Trail paint one full move per second in autoplay',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await openStack(page)
  await page.waitForSelector('#arcade .deck[data-state=auto]')
  for (const name of ['Stack','Trail']) {
    if (name !== 'Stack') await page.locator('#arcade .switch').click()
    await expect(page.locator('#arcade .cards')).toHaveAttribute('data-game',name)
    const times = await page.locator('#arcade .cards canvas').evaluate((canvas: HTMLCanvasElement) =>
      new Promise<number[]>(resolve=>{
        const ctx = canvas.getContext('2d')!
        const paint = ctx.putImageData
        const times:number[] = []
        ctx.putImageData = new Proxy(paint,{
          apply(target,receiver,args) {
            Reflect.apply(target,receiver,args)
            times.push(performance.now())
            if (times.length === 4) {
              ctx.putImageData = paint
              resolve(times)
            }
          },
        })
      }))
    expect(Math.abs((times[3] - times[0])/3 - 1000)).toBeLessThan(55)
    for (let i = 1; i < times.length; ++i) expect(Math.abs(times[i] - times[i-1] - 1000)).toBeLessThan(150)
    if (name === 'Stack') {
      await expect(page.locator('#arcade .cards')).toHaveAttribute('data-score','0')
      await expect(page.locator('#arcade .cards')).toHaveAttribute('data-score','10')
    }
  }
})

test('Bricks moves continuously before and after taking control',async ({page})=>{
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#arcade')
  const cards = page.locator('#arcade .cards')
  await expect(cards).toHaveAttribute('data-game','Bricks')
  const ballY = () => cards.locator('canvas').evaluate((el:HTMLCanvasElement)=>{
    const rgba = el.getContext('2d')!.getImageData(0,0,360,360).data
    for (let i=0;i<rgba.length;i+=4) {
      if (rgba[i]===0xf5 && rgba[i+1]===0x6e) return Math.floor(i/1440)
    }
    return -1
  })
  const y = await ballY()
  expect(y).toBeGreaterThan(0)
  for (let i=1; i<=8; i++) {
    if (i===5) await page.keyboard.press('ArrowLeft')
    await page.clock.runFor(32)
    expect(Math.abs(y - await ballY() - i*3.2)).toBeLessThanOrEqual(2)
  }
  await page.clock.runFor(100)
  await expect(cards).toHaveAttribute('data-score','1')
  const rebound = await ballY()
  await page.clock.runFor(64)
  expect(await ballY()).toBeGreaterThan(rebound+3)
})

function paddleLeft(cards:Locator) {
  return cards.locator('canvas').evaluate((el:HTMLCanvasElement)=>{
    const row = el.getContext('2d')!.getImageData(0,324,360,1).data
    for (let x=0; x<360; x++) if (row[4*x] === 0x41) return x
    return -1
  })
}

test('the cover touch controls follow held keys and move the piece only once per tap',async ({browser,baseURL})=>{
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844}})
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(baseURL!)
  const deck = page.locator('.cover-game')
  const cards = deck.locator('.cover-board')
  await expect(cards).toHaveAttribute('data-game','Stack')
  await cards.click()
  const pad = deck.getByRole('group',{name:'Stack controls'})
  const left = pad.getByRole('button',{name:'Move left',exact:true})
  const board = (await cards.boundingBox())!
  const right = (await pad.getByRole('button',{name:'Move right',exact:true}).boundingBox())!
  const wide = (await page.locator('.cover-games > :last-child').boundingBox())!
  const startX = (await left.boundingBox())!.x
  const inset = board.x + board.width - right.x - right.width
  expect(Math.abs(inset - board.width*.03)).toBeLessThan(1)
  expect(startX - board.x).toBeGreaterThan(inset)
  expect(right.y + right.height).toBeLessThan(wide.y)
  await expect(pad.locator('.takeover')).toHaveCount(0)
  await expectHintMarks(pad,['[aria-keyshortcuts=ArrowLeft] svg','[aria-keyshortcuts=ArrowRight] svg'])
  await expect(pad.locator('.hint-rays path').first()).toHaveCSS('animation-name','none')
  await left.focus()
  await expect(left).toHaveCSS('outline-style','none')
  await page.keyboard.down('a')
  await expect(left).toHaveAttribute('data-down','')
  await page.keyboard.up('a')
  await expect(left).not.toHaveAttribute('data-down','')
  const pixels = () => cards.locator('canvas').evaluate((c:HTMLCanvasElement) => c.toDataURL())
  const before = await pixels()
  await left.tap()
  expect(await pixels()).not.toBe(before)
  await page.keyboard.press('ArrowRight')
  expect(await pixels()).toBe(before)
  await page.close()
})

test('Trail touch arrows turn the snake on the cover',async ({browser,baseURL})=>{
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.goto(baseURL!)
  await page.getByRole('button',{name:'Switch to Trail'}).tap()
  const snake = page.locator('.cover-board')
  await expect(snake).toHaveAttribute('data-game','Trail')
  const cells = () => snake.locator('canvas').evaluate((c:HTMLCanvasElement)=>{
    const pixels = c.getContext('2d')!.getImageData(0,0,360,360).data
    const body = []
    for (let y=0;y<20;y++) for (let x=0;x<20;x++) {
      if (pixels[4*((18*y+9)*360+18*x+9)] === 65) body.push({x,y})
    }
    return body
  })
  await snake.tap()
  const pad = page.getByRole('group',{name:'Trail controls'})
  await expect(pad.locator('button')).toHaveCount(4)
  await expect(pad.getByRole('button',{name:'Move up'})).toBeVisible()
  const before = await cells()
  expect(before).toHaveLength(4)
  const horizontal = before[0].y === before[1].y
  await pad.getByRole('button',{name:horizontal ? 'Move down' : 'Move right'}).tap()
  await page.clock.runFor(210)
  const axis = horizontal ? 'y' : 'x'
  expect((await cells()).some(cell=>cell[axis] === before[0][axis]+1)).toBe(true)
  await page.getByRole('button',{name:'Switch to Stack'}).tap()
  await expect(snake).toHaveAttribute('data-game','Stack')
  await snake.tap()
  await expect(page.getByRole('button',{name:'Drop'})).toBeVisible()
  await page.getByRole('button',{name:'Switch to Trail'}).tap()
  await expect(snake).toHaveAttribute('data-game','Trail')
  await snake.tap()
  await expect(pad.getByRole('button',{name:'Move down'})).toBeVisible()
  await page.close()
})

test('Bricks holds move continuously, reverse immediately and stop on release',async ({page})=>{
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./#arcade')
  const cards = page.locator('#arcade .cards')
  await expect(cards).toHaveAttribute('data-game','Bricks')
  const paddle = () => paddleLeft(cards)
  const first = await paddle()
  await page.clock.runFor(48)
  const x = await paddle()
  expect(x).toBeGreaterThan(0)
  expect(Math.abs(x-first)).toBeGreaterThan(0)
  expect(Math.abs(x-first)).toBeLessThan(7)
  await page.keyboard.down('d')
  expect(await paddle()).toBe(x)
  await page.clock.runFor(32)
  const midway = await paddle()
  expect(midway).toBeGreaterThan(x)
  expect(midway).toBeLessThan(x+16)
  let position = midway
  for (let i=0; i<8; ++i) {
    await page.clock.runFor(32)
    const next = await paddle()
    expect(next-position).toBeGreaterThanOrEqual(4)
    expect(next-position).toBeLessThanOrEqual(8)
    position = next
  }
  await page.keyboard.down('ArrowLeft')
  await page.clock.runFor(32)
  const turned = await paddle()
  expect(turned).toBeLessThan(position)
  await page.keyboard.up('ArrowLeft')
  await page.clock.runFor(32)
  const back = await paddle()
  expect(back).toBeGreaterThan(turned)
  await page.keyboard.up('d')
  await page.clock.runFor(160)
  expect(await paddle()).toBe(back)
  await page.keyboard.press('a')
  await page.clock.runFor(128)
  expect(await paddle()).toBe(back-16)
  const box = (await cards.boundingBox())!
  await page.mouse.move(box.x + box.width*.22, box.y + box.height*.5)
  await page.mouse.down()
  await page.clock.runFor(352)
  const held = await paddle()
  expect(held).toBeLessThan(back-48)
  await page.mouse.up()
  await page.clock.runFor(96)
  expect(await paddle()).toBe(held)
})

test('each game varies its opening on fresh rounds',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await openStack(page)
  await page.waitForSelector('#arcade .deck[data-state=auto]')
  const samples = ['Stack','Trail','Bricks'].map(()=>new Set<string>())
  for (let round = 0; round < 4; round++) {
    for (const face of [0,1,2]) {
      samples[face].add(await snapshot(page))
      await page.locator('#arcade .switch').click()
    }
  }
  for (const openings of samples) expect(openings.size).toBeGreaterThan(1)
})

test('Arcade opens on Bricks and keeps its own deck when jumping to the cover',async ({page})=>{
  const downloads:string[] = []
  page.on('request', request => {
    if (request.url().includes('games.wasm')) downloads.push(request.url())
  })
  await page.goto('./#arcade')
  const games = page.locator('#arcade .deck')
  const cards = games.locator('.cards')
  await expect(page.locator('.count')).toHaveText('8/8')
  await expect(cards).toHaveAttribute('data-game','Bricks')
  await expect(games.locator('.board')).toHaveCount(3)
  for (const board of await games.locator('.board').all()) {
    await expect(board).toHaveCSS('outline-width','1px')
    await expect(board).toHaveCSS('outline-offset','-1px')
  }
  await expect(games.locator('canvas')).toHaveCount(1)
  await expect(page.locator('#arcade .display')).toHaveCSS('text-align','right')
  const deckBox = (await cards.boundingBox())!
  const noteBox = (await page.locator('#arcade article').boundingBox())!
  expect(deckBox.x + deckBox.width).toBeLessThan(noteBox.x)
  await expect(cards).toHaveAttribute('data-score',/^[1-9]/)
  await page.keyboard.press('d')
  await expect(games).toHaveAttribute('data-state','manual')
  await expect(games.locator('.key-hint')).toHaveCSS('opacity','1')
  await expect(games.locator('.key-map')).toHaveCSS('transform','none')
  await expectHintMarks(games.locator('.key-hint'),['[data-code=KeyA]'])
  for (const name of ['Stack','Trail']) {
    await page.keyboard.press('Enter')
    await expect(cards).toHaveAttribute('data-game',name)
    await expect(games).not.toHaveAttribute('data-moving',/.+/)
  }
  await page.locator('.brand').click()
  await expect(page.locator('.cover-game')).toHaveAttribute('data-state','auto')
  await expect(page.locator('.cover-board')).toHaveAttribute('data-game','Stack')
  await expect(page.locator('#arcade')).toBeHidden()
  await page.goBack()
  await expect(cards).toHaveAttribute('data-game','Trail')
  await expect(games).toHaveAttribute('data-starting','')
  await games.locator('.switch').click()
  await expect(cards).toHaveAttribute('data-game','Bricks')
  await expect(games.locator('.board[data-depth="0"] canvas')).toBeVisible()
  expect(downloads).toHaveLength(1)
})

test('mobile Bricks accepts edge taps and the last note has two expandable references',async ({browser,baseURL})=>{
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  // Keep the demo paddle still between reading its position and the first tap.
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.goto(baseURL + '#arcade')
  const games = page.locator('#arcade')
  const cards = games.locator('.cards')
  await expect(cards).toHaveAttribute('data-game','Bricks')
  await expect(games.locator('.deck')).not.toHaveAttribute('data-starting','')
  const x = await paddleLeft(cards)
  const side = (await cards.boundingBox())!.width
  await cards.tap({position:{x:20,y:side/2}})
  await expect(games.locator('.deck')).toHaveAttribute('data-state','manual')
  await page.clock.runFor(32)
  const sliding = await paddleLeft(cards)
  expect(sliding).toBeLessThan(x)
  expect(sliding).toBeGreaterThan(x-16)
  await page.clock.runFor(64)
  expect(await paddleLeft(cards)).toBe(x-16)
  await cards.tap({position:{x:side-20,y:side/2}})
  await page.clock.runFor(96)
  expect(await paddleLeft(cards)).toBe(x)
  await page.clock.resume()
  for (const name of ['Stack','Trail','Bricks']) {
    await games.locator('.switch').tap()
    await expect(games.locator('.cards')).toHaveAttribute('data-game',name)
    await expect(games.locator('.board[data-depth="0"] canvas')).toBeInViewport()
  }
  const references = games.locator('figure button')
  await expect(references).toHaveCount(2)
  const glyph = (await references.first().boundingBox())!
  const goose = (await references.last().boundingBox())!
  expect(glyph.width).toBeCloseTo(glyph.height,0)
  expect(glyph.height).toBeCloseTo(goose.height,0)
  for (const reference of await references.all()) {
    await reference.scrollIntoViewIfNeeded()
    await reference.tap()
    await expect(reference).toHaveAttribute('aria-expanded','true')
    await expect.poll(()=>reference.locator('img').evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBeGreaterThan(0)
    await reference.tap()
  }
  await page.close()
})
