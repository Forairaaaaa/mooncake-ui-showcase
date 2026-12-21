import {test, expect, type Locator, type Page} from '@playwright/test'

async function snapshot(page:Page) {
  return page.locator('#cover .cards canvas').evaluate((c:HTMLCanvasElement) => c.toDataURL())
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

async function expectGrain(deck:Locator) {
  for (const board of await deck.locator('.board').all()) {
    const grain = await board.evaluate(el=>{
      const layer = getComputedStyle(el,'::after')
      const ink = getComputedStyle(document.querySelector('.cover-copy')!).maskImage
      return {
        same:layer.backgroundImage.startsWith('url(') && ink.includes(layer.backgroundImage),
        alpha:parseFloat(layer.opacity), events:layer.pointerEvents, motion:layer.animationName,
      }
    })
    expect(grain).toMatchObject({same:true, events:'none', motion:'none'})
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

test('all three cover games use white paper, charcoal ink and Stack red',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  const shell = deck.locator('.card-shell path')
  await expect(shell).toHaveCSS('fill','rgb(255, 255, 255)')
  await expect(shell).toHaveCSS('stroke','rgb(170, 170, 170)')
  await expect(shell).toHaveCSS('stroke-width','1px')
  await expect(shell).toHaveCSS('vector-effect','non-scaling-stroke')
  // The bottom edge recedes between the controls, leaving both grips intact.
  expect(await shell.evaluate((path:SVGPathElement) =>
    [[60,355],[180,355],[300,355],[180,335]].map(([x,y])=>
      path.isPointInFill(new DOMPoint(x,y))))).toEqual([true,false,true,true])
  for (const board of await deck.locator('.board:not([data-depth="0"])').all()) {
    await expect(board).toHaveCSS('background-color','rgb(255, 255, 255)')
    await expect(board).toHaveCSS('outline-width','1px')
    await expect(board).toHaveCSS('outline-offset','-1px')
  }
  await expectGrain(deck)
  for (const face of [0,1,2]) {
    if (face) await deck.locator('.switch').click()
    await expect(deck).toHaveAttribute('data-face',String(face))
    const front = deck.locator('.board[data-depth="0"]')
    await expect(front).toHaveCSS('background-color','rgba(0, 0, 0, 0)')
    await expect(front).toHaveCSS('outline-style','none')
    await expect(front.locator('.card-shell')).toBeVisible()
    const pad = front.locator('.gamepad')
    await expect(pad.getByRole('button')).toHaveCount(6)
    const controls = await pad.locator('button').evaluateAll(keys=>{
      const ctx = document.createElement('canvas').getContext('2d')!
      return keys.map(key=>{
        ctx.fillStyle = getComputedStyle(key,'::before').backgroundColor
        ctx.fillRect(0,0,1,1)
        return [...ctx.getImageData(0,0,1,1).data]
      })
    })
    const grey = controls[0][0]
    expect(grey).toBeGreaterThan(65)
    expect(grey).toBeLessThan(170)
    for (const pixel of controls) expect(pixel).toEqual([grey,grey,grey,255])
    await expect(deck.locator('.score')).toHaveCSS('color','rgb(65, 65, 65)')
    await expect(deck.locator('.key-hint')).toHaveCSS('color','rgb(65, 65, 65)')
    await expectPalette(deck)
  }
})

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

test('the game, score, controls and key guide scale with the card',async ({page}) => {
  await page.goto('./')
  const cards = page.locator('#cover .cards')
  await expect(cards).toHaveAttribute('data-game','Stack')
  for (const [width,height] of [[1920,1080],[1440,900],[390,844]]) {
    await page.setViewportSize({width,height})
    const sizes = await cards.evaluate(el => {
      const size = (selector:string,pseudo?:string) => getComputedStyle(el.querySelector(selector)!,pseudo)
      return {
        card: parseFloat(getComputedStyle(el).width),
        game: parseFloat(size('canvas').width),
        height: parseFloat(size('canvas').height),
        cross: 2 * parseFloat(size('.dpad button','::before').height),
        round: parseFloat(size('.action-a','::before').width),
        score: parseFloat(size('.score').fontSize),
        keys: parseFloat(size('.key-map').width),
        caption: parseFloat(size('.takeover').fontSize),
      }
    })
    expect(sizes.game / sizes.card).toBeCloseTo(.735,3)
    expect(sizes.height).toBeCloseTo(sizes.game,1)
    expect(sizes.cross / sizes.card).toBeCloseTo(.128,3)
    expect(sizes.round / sizes.cross).toBeCloseTo(.5,2)
    expect(sizes.score / sizes.game).toBeCloseTo(.07,3)
    expect(sizes.keys / sizes.card).toBeCloseTo(64/360,3)
    expect(sizes.caption).toBeCloseTo(Math.max(11,sizes.card*20/360),1)
  }
})

test('one canvas, a fresh opening on every swap and a single takeover cue',async ({page}) => {
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await expect(deck.locator('.cards')).toHaveAttribute('data-game','Stack')
  await expect(deck.locator('canvas')).toHaveCount(1)
  const canvas = await deck.locator('canvas').elementHandle()
  await page.waitForSelector('#cover .deck:not([data-starting])')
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
    await page.locator('#cover .switch').click()
    await expect(deck).toHaveAttribute('data-face',String(face))
    await expect(deck).toHaveAttribute('data-starting','')
    await expect(deck).toHaveAttribute('data-state','auto')
    await expect(hint).toHaveCSS('opacity','0')
    await expect(deck.locator('.board').nth(face).locator('.key-map')).toHaveCount(1)
    expect(await canvas!.evaluate((c,i)=>c.closest('.board') === document.querySelectorAll('.board')[i],face)).toBe(true)
    await expect(deck).not.toHaveAttribute('data-moving',/.+/)
    await page.waitForSelector('#cover .deck:not([data-starting])')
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
    await expect(page.locator('#cover .score')).toHaveCSS('font-weight','700')
    await expect(page.locator('#cover .score')).toHaveCSS('font-family',/Lora/)
    await expect(page.locator('#cover .score')).toHaveText(/^\d{3,6}$/)
  }
  await expect(page.locator('.count')).toHaveText('1/8')
})

test('both key groups and the caption fit small screens during the pop',async ({page})=>{
  await page.setViewportSize({width:568,height:320})
  await page.goto('./')
  await expect(page.locator('#cover .deck')).toHaveAttribute('data-state','auto')
  await page.keyboard.press('ArrowLeft')
  const cue = page.locator('#cover .takeover')
  await cue.evaluate(el=>{
    const animation = el.getAnimations()[0]
    animation.pause()
    animation.currentTime = 150
  })
  for (const [width,height] of [[568,320],[320,568]]) {
    await page.setViewportSize({width,height})
    await expect(page.locator('#cover .key-map')).toBeInViewport({ratio:1})
    await expect(cue).toBeInViewport({ratio:1})
    await expect(cue).toHaveCSS('rotate','none')
  }
})

test.describe('first input after switching games',()=>{
  test.use({hasTouch:true})

  test('clicks and taps keep the caption and keys together until the first direction',async ({page})=>{
    await page.goto('./')
    const cards = page.locator('#cover .cards')
    await expect(page.locator('#cover .deck')).toHaveAttribute('data-state','auto')
    for (const face of [0,1]) {
      if (face) {
        await page.locator('#cover .switch').click()
        await page.waitForSelector('#cover .deck[data-face="1"]:not([data-moving])')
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
    await page.goto('./')
    const deck = page.locator('#cover .deck')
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
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('#cover .switch').click()
  await page.waitForSelector('#cover .deck[data-face="1"]:not([data-moving])')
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
  await page.goto('./')
  const deck = page.locator('#cover .deck')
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

test('keyboard focus does not outline the card or its exposed edge',async ({page})=>{
  await page.goto('./')
  await page.locator('#cover .github').focus()
  await page.keyboard.press('Tab')
  await expect(page.locator('#cover .cards')).toBeFocused()
  await expect(page.locator('#cover .cards')).toHaveCSS('outline-style','none')
  await page.locator('#cover .switch').focus()
  await expect(page.locator('#cover .switch')).toHaveCSS('outline-style','none')
  await page.keyboard.press('Enter')
  await expect(page.locator('#cover .deck')).toHaveAttribute('data-face','1')
})

test('failure is recoverable without device downloads',async ({page}) => {
  const urls:string[] = []
  page.on('request',r=>urls.push(r.url()))
  await page.route('**/games.wasm*',r=>r.abort())
  await page.goto('./')
  await expect(page.locator('#cover .retry')).toBeVisible()
  expect(urls.some(s=>s.includes('/tab5-') || s.endsWith('.webp'))).toBe(false)
  await page.unroute('**/games.wasm*')
  await page.locator('#cover .retry').click()
  await expect(page.locator('#cover .deck')).toHaveAttribute('data-state','auto')
})

test('keyboard and touch take over through focus loss until a chapter change',async ({browser,baseURL}) => {
  const page = await browser.newPage({hasTouch:true,viewport:{width:390,height:844},reducedMotion:'reduce'})
  await page.goto(baseURL!)
  const deck = page.locator('#cover .deck')
  const cards = page.locator('#cover .cards')
  await expect(deck).toHaveAttribute('data-state','auto')
  for (const option of [{ctrlKey:true},{altKey:true},{metaKey:true},{isComposing:true},{repeat:true}]) {
    await page.locator('body').dispatchEvent('keydown',{code:'KeyD',key:'d',...option})
  }
  await expect(deck).toHaveAttribute('data-state','auto')
  await page.locator('#cover .switch').tap()
  await expect(deck).toHaveAttribute('data-face','1')
  const b = (await cards.boundingBox())!
  for (const [key,dir] of [['w','Up'],['a','Left'],['s','Down'],['d','Right']]) {
    for (const code of [key,'Arrow'+dir]) {
      await page.keyboard.press(code)
      await expect(deck).toHaveAttribute('data-state','manual')
      await expect(page.locator('#cover .key-hint')).toHaveCSS('opacity','0')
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
  await page.locator('.brand').tap()
  await expect(deck).toHaveAttribute('data-state','auto')
  await expect(deck).not.toHaveAttribute('data-starting','')
  await expect.poll(async () => (await snapshot(page)) !== offstage).toBe(true)
  await page.locator('#cover .switch').focus()
  await page.keyboard.press('Enter')
  await expect(deck).toHaveAttribute('data-face','2')
  await page.close()
})

for (const [turns,name] of ['Stack','Trail','Bricks'].entries()) {
  test('scrolling back to the cover replays the '+name+' opening',async ({page})=>{
    await page.goto('./')
    const deck = page.locator('#cover .deck')
    const cards = deck.locator('.cards')
    await expect(deck).toHaveAttribute('data-state','auto')
    for (let i = 0; i < turns; i++) {
      await deck.locator('.switch').click()
      await expect(deck).not.toHaveAttribute('data-moving',/.+/)
    }
    await page.keyboard.press('ArrowRight')
    await expect(deck).toHaveAttribute('data-state','manual')
    await page.keyboard.press('PageDown')
    await page.waitForSelector('#ipod .device[data-ready]')
    await page.mouse.move(12,300)
    await page.mouse.wheel(0,-650)
    await expect(page).toHaveURL(/#cover$/)
    await expect(deck).toHaveAttribute('data-starting','')
    await expect(deck).toHaveAttribute('data-state','auto')
    await expect(cards).toHaveAttribute('data-game',name)
    if (name !== 'Trail') await expect(deck.locator('.score')).toHaveCSS('animation-name','score-in')
    const first = await snapshot(page)
    await expect.poll(async () => (await snapshot(page)) !== first).toBe(true)
    await expect(deck).not.toHaveAttribute('data-starting','')
  })
}

test('vertical and diagonal pulls follow the finger and spring back through rest',async ({page})=>{
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  const cards = page.locator('#cover .cards')
  await expect(deck).toHaveAttribute('data-state','auto')
  const b = (await cards.boundingBox())!
  const x=b.x+b.width/2, y=b.y+b.height/2
  const front = page.locator('#cover .board').first()
  const shell = front.locator('.card-shell')
  await expect(shell).toHaveCSS('filter','none')
  await page.mouse.move(x,y)
  await page.mouse.down()
  await page.mouse.move(x,y+70)
  await expect(page.locator('#cover .board').last()).toHaveCSS('box-shadow','none')
  await expect(front).toHaveCSS('box-shadow','none')
  await expect(shell).toHaveCSS('filter',/drop-shadow/)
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
  await expect(shell).toHaveCSS('filter','none')
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  const positions = await front.evaluate(el=>(el as HTMLElement & {positions:number[]}).positions)
  expect(positions.slice(0,2).some(y=>y < 89)).toBeTruthy()
  expect(Math.min(...positions)).toBeLessThan(-1)
  expect(await offset()).toBe(0)
  await expect(deck).toHaveAttribute('data-face','0')
})

test('fast throw and lost capture keep history',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  const cards = page.locator('#cover .cards')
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

test('delayed module can be abandoned and revisited',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  let release!:()=>void
  const gate = new Promise<void>(resolve=>release=resolve)
  await page.route('**/games.wasm*',async route=>{ await gate; await route.continue().catch(()=>{}) })
  const request = page.waitForRequest('**/games.wasm*')
  await page.goto('./',{waitUntil:'domcontentloaded'})
  await request
  await expect(page.locator('h1')).toBeVisible()
  await page.locator('summary').click()
  await page.locator('nav a[href="#tab5"]').click()
  release()
  await expect(page.locator('#tab5')).toBeFocused()
  await page.locator('.brand').click()
  await expect(page.locator('#cover .deck')).toHaveAttribute('data-state','auto')
  await page.keyboard.press('w')
  await expect(page.locator('#cover .deck')).toHaveAttribute('data-state','manual')
})

test('playing keeps the card slant without an outline or pause controls',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  await expect(deck).toHaveAttribute('data-state','auto')
  const cards = page.locator('#cover .cards')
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
  const cards = page.locator('#cover .cards')
  await expect(cards).toHaveAttribute('data-game','Stack')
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
  await cards.getByRole('button',{name:/A · Rotate/}).tap()
  expect(await occupied()).toHaveLength(await afterDrops(3))
  await cards.getByRole('button',{name:/B · Drop/}).tap()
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
  const cards = page.locator('#cover .cards')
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
  const aligned = await snapshot(page)
  await page.clock.runFor(896)
  expect(await snapshot(page)).toBe(aligned)
  await expect(cards).toHaveAttribute('data-score','0')
  await page.clock.runFor(80)
  await expect(cards).toHaveAttribute('data-score','10')
  expect((await stackRows(cards)).filter(y=>y<3)).toHaveLength(4)
})

test('Stack and Trail paint one full move per second in autoplay',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  await page.waitForSelector('#cover .deck[data-state=auto]')
  for (const name of ['Stack','Trail']) {
    if (name !== 'Stack') await page.locator('#cover .switch').click()
    await expect(page.locator('#cover .cards')).toHaveAttribute('data-game',name)
    const times = await page.locator('#cover .cards canvas').evaluate((canvas: HTMLCanvasElement) =>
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
      await expect(page.locator('#cover .cards')).toHaveAttribute('data-score','0')
      await expect(page.locator('#cover .cards')).toHaveAttribute('data-score','10')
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

test('the cover controls follow the active game without starting a drag or a second tap',async ({page})=>{
  const start = new Date('2026-01-01T00:00:00Z')
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(+start+1000))
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('./')
  const deck = page.locator('#cover .deck')
  const cards = deck.locator('.cards')
  await expect(cards).toHaveAttribute('data-game','Stack')
  const pad = cards.getByRole('group',{name:'Game controls'})
  const left = pad.getByRole('button',{name:'Left',exact:true})
  const up = pad.getByRole('button',{name:'Up',exact:true})
  await page.keyboard.down('a')
  await expect(left).toHaveAttribute('data-down','')
  await page.keyboard.up('a')
  await expect(left).not.toHaveAttribute('data-down','')
  const before = await snapshot(page)
  await left.click()
  expect(await snapshot(page)).not.toBe(before)
  await page.keyboard.press('ArrowRight')
  expect(await snapshot(page)).toBe(before)

  await deck.locator('.switch').click()
  await expect(cards).toHaveAttribute('data-game','Trail')
  const turn = pad.getByRole('button',{name:'B · Turn left'})
  await turn.focus()
  await page.keyboard.press('Enter')
  await expect(turn).toBeFocused()
  await expect(deck).toHaveAttribute('data-state','manual')

  await deck.locator('.switch').click()
  await expect(cards).toHaveAttribute('data-game','Bricks')
  await expect(up).toBeDisabled()
  const right = pad.getByRole('button',{name:'A · Move right'})
  const x = await paddleLeft(cards)
  await right.hover()
  await page.mouse.down()
  await expect(right).toHaveAttribute('data-down','')
  await page.mouse.move(100,100)
  await page.clock.runFor(192)
  const held = await paddleLeft(cards)
  expect(held).toBeGreaterThan(x+24)
  await expect(deck).not.toHaveAttribute('data-moving',/.+/)
  await page.mouse.up()
  await page.clock.runFor(96)
  expect(await paddleLeft(cards)).toBe(held)
  await expect(pad.locator('[data-down]')).toHaveCount(0)
  await deck.locator('.switch').click()
  await expect(up).toBeEnabled()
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
  await page.goto('./')
  await page.waitForSelector('#cover .deck[data-state=auto]')
  const samples = ['Stack','Trail','Bricks'].map(()=>new Set<string>())
  for (let round = 0; round < 4; round++) {
    for (const face of [0,1,2]) {
      samples[face].add(await snapshot(page))
      await page.locator('#cover .switch').click()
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
  for (const name of ['Stack','Trail']) {
    await page.keyboard.press('Enter')
    await expect(cards).toHaveAttribute('data-game',name)
    await expect(games).not.toHaveAttribute('data-moving',/.+/)
  }
  await page.locator('.brand').click()
  await expect(page.locator('#cover .cards')).toHaveAttribute('data-game','Stack')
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
