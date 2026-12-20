import { test, expect } from '@playwright/test'
import { Travel } from '../src/client/navigation/travel'
import { composeTransition } from '../src/client/motion/transition'
import type { Scene } from '../src/client/scenes'

const inertia = [200,190,180,170,160,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]

test('the full sequence owns progress through the last track, including reversal and resize', () => {
  const layer = () => ({style:{opacity:'1'}} as HTMLElement)
  const scene = (index: number): Scene => ({index, root:layer(), panel:layer(), title:layer(), body:layer()})
  const a = scene(0), b = scene(1)
  const compose = composeTransition(
    (timeline, {from}) => {
      timeline.fromTo(from.title.style, {opacity:1}, {opacity:0, duration:.3, ease:'none'}, 0)
    },
    (timeline, {to}) => {
      timeline.fromTo(to.panel.style, {opacity:0}, {opacity:1, duration:.6, ease:'none'}, 0)
      timeline.fromTo(to.body!.style, {opacity:0}, {opacity:1, duration:.4, ease:'none'}, .6)
    },
  )
  const turn = compose(a, b, layer())
  expect(turn.duration).toBe(1)
  turn.draw(.8)
  turn.measure()
  expect(Number(b.panel.style.opacity)).toBe(1)
  expect(Number(b.body!.style.opacity)).toBeCloseTo(.5)
  turn.draw(.15)
  expect(Number(a.title.style.opacity)).toBeCloseTo(.5)
  expect(Number(b.panel.style.opacity)).toBeCloseTo(.25)
  expect(Number(b.body!.style.opacity)).toBe(0)
  turn.reset()
  for (const element of [a.title,b.panel,b.body!]) expect(Number(element.style.opacity)).toBe(1)
})

function replay(hz: number, trace: number[]) {
  const travel = new Travel(4)
  const samples: number[] = []
  for (let i = 0; i < 2 * hz; i++) {
    const event = i * 60 / hz
    if (Number.isInteger(event) && event < trace.length) {
      travel.input(trace[event], 1080, 'wheel', i === 0)
    }
    travel.advance(1000 / hz)
    if ((i+1) % (hz/60) === 0) samples.push(travel.position)
  }
  expect(travel.moving).toBe(false)
  return samples
}

test('elapsed time preserves continuous wheel response at 60 and 120 Hz', () => {
  for (const trace of [[100],[12],[185,0,-185],inertia]) {
    const a = replay(60,trace), b = replay(120,trace)
    expect(Math.max(...a.map((s,i) => Math.abs(s-b[i])))).toBeLessThan(.001)
    expect(a.at(-1)).toBeCloseTo(Math.min(1,trace.reduce((sum,d) => sum+d,0)/864),6)
    if (trace[0] === 100) {
      expect(a[0]).toBeGreaterThan(0)
      for (let i=1;i<8;i++) expect(a[i]).toBeGreaterThan(a[i-1])
    }
  }
})

test('a wheel impulse accelerates into a long tail and reverses without a jump', () => {
  const travel = new Travel(4)
  travel.input(400,1000,'wheel',true)
  travel.advance(100)
  expect(travel.position).toBeCloseTo(.5 * .1443, 4)
  travel.advance(200)
  expect(travel.position).toBeCloseTo(.5 * .594, 3)
  travel.advance(300)
  expect(travel.position).toBeCloseTo(.5 * .9084, 4)
  const before = travel.position
  travel.input(-400,1000,'wheel',true)
  expect(travel.position).toBe(before)
  travel.advance(16)
  expect(travel.position).toBeLessThan(before)
  expect(travel.position).toBeGreaterThan(before * .99)
})

test('a pause holds the exact intermediate reveal and reversal retraces it', () => {
  const travel = new Travel(4)
  const move = (dy: number) => {
    travel.input(dy, 1000, 'wheel', true)
    for (let i=0;i<120;i++) travel.advance(16)
    return travel.position
  }
  expect(move(-400)).toBe(0)
  expect(move(80)).toBeCloseTo(.1)
  expect(move(460)).toBeCloseTo(.675)
  expect(move(-460)).toBeCloseTo(.1)
  expect(move(-80)).toBe(0)
})

test('a sustained scroll crosses reading intervals and stops at either end', () => {
  const travel = new Travel(4)
  function move(dy: number, fresh = false) {
    travel.input(dy, 1000, 'wheel', fresh)
    for (let i=0;i<150;i++) travel.advance(16)
    return travel.position
  }
  expect(move(900, true)).toBe(1)
  expect(move(650)).toBe(1)
  expect(move(450)).toBe(1.5)
  expect(move(6000)).toBe(3)
  expect(move(-400, true)).toBe(2.5)
  expect(move(-6000)).toBe(0)
  travel.seek(2)
  expect(move(200, true)).toBe(2.25)
})

test('cancelling a second drag returns to the first partial position', () => {
  const travel = new Travel(4)
  travel.input(240, 1000, 'touch', true)
  for (let i=0;i<60;i++) travel.advance(16)
  expect(travel.position).toBe(.4)
  travel.input(480, 1000, 'touch', true)
  for (let i=0;i<60;i++) travel.advance(16)
  expect(travel.position).toBe(1)
  travel.cancel()
  for (let i=0;i<60;i++) travel.advance(16)
  expect(travel.position).toBe(.4)
})

test('release assists arrival but preserves small steps away from either edge', () => {
  for (const source of ['wheel','touch'] as const) {
    const span = source === 'wheel' ? 800 : 600
    for (const sign of [-1,1]) {
      for (const fraction of [.035,.18,.29,.3,.45,.7,.746,.85,1]) {
        const end = fraction >= .7 ? 1 : fraction
        const travel = new Travel(4)
        travel.seek(1)
        travel.input(sign * fraction * span,1000,source,true)
        travel.advance(125)
        const visible = travel.position
        travel.release()
        expect(travel.position).toBe(visible)
        expect(travel.destination).toBeCloseTo(1 + sign * end)
        for (let i=0; i<120; i++) travel.advance(16)
        expect(travel.position).toBeCloseTo(1 + sign * end)
        expect(travel.moving).toBe(false)
      }
    }
  }
})

test('the live page can dismiss a preview up to halfway without changing automatic arrival', () => {
  for (const sign of [-1,1]) {
    const travel = new Travel(4)
    travel.seek(1)
    travel.input(sign*390,1000,'wheel',true)
    travel.release()
    travel.advance(2000)
    expect(travel.previewing(1)).toBe(true)
    expect(travel.destination).toBeCloseTo(1+sign*.4875)
    travel.release('dismiss')
    expect(travel.destination).toBe(1)
    travel.advance(1000)
    expect(travel.position).toBe(1)
    // A committed flick locks the controls even while the image catches up.
    travel.input(sign*400,1000,'wheel',true)
    expect(travel.previewing(1)).toBe(false)
    travel.advance(2000)
    expect(travel.previewing(1)).toBe(false)
  }
})

test('light gestures accumulate after each pause and can deliberately turn back', () => {
  for (const source of ['wheel','touch'] as const) {
    const span = source === 'wheel' ? 800 : 600
    for (const sign of [-1,1]) {
      const travel = new Travel(4)
      travel.seek(1)
      const step = (fraction:number) => {
        travel.input(sign * fraction * span,1000,source,true)
        travel.advance(140)
        travel.release()
        for (let i=0;i<120;i++) travel.advance(16)
        return travel.position
      }
      for (let i=1;i<=7;i++) expect(step(.05)).toBeCloseTo(1 + sign * .05 * i)
      expect(step(-.1)).toBe(1)
    }
  }
})

test('a fresh reversal can pull the page away during automatic arrival', () => {
  const travel = new Travel(4)
  travel.input(690,1000,'wheel',true)
  travel.advance(140)
  travel.release()
  travel.advance(120)
  const before = travel.position
  travel.input(-160,1000,'wheel',true)
  expect(travel.position).toBe(before)
  travel.advance(16)
  expect(travel.position).toBeLessThan(before)
})
