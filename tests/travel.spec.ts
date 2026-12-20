import { test, expect } from '@playwright/test'
import { Travel, WheelBurst } from '../src/client/navigation/travel'

const inertia = [200,190,180,170,160,110,80,65,47,38,30,23,18,15,13,10,9,8,7,6,5,4,4,3,3,3,2,2,2,1,1,1,1]

function replay(hz: number, trace: number[]) {
  const travel = new Travel()
  const wheel = new WheelBurst()
  const samples: number[] = []
  let end, time = 0
  for (let i=0; i<hz; i++) {
    const timeMs = i*1000/hz
    if (i % (hz/60) === 0 && i*60/hz < trace.length) {
      const owner = wheel.begin(timeMs,()=>false)
      if (end === undefined) travel.input(trace[i*60/hz],1080,'wheel')
      else expect(owner).toBe('spent')
    }
    if (end === undefined) {
      end = travel.advance(1000/hz)
      if (end !== undefined) {
        time = timeMs + 1000/hz
        wheel.consume()
      }
    }
    if ((i+1) % (hz/60) === 0) samples.push(travel.position)
  }
  return {time,end,samples}
}

test('elapsed time preserves wheel response at 60 and 120 Hz',()=>{
  for (const [trace,expected] of [[[100],1],[[12],0],[[185,0,-185],0],[inertia,1]] as const) {
    const a = replay(60,[...trace]), b = replay(120,[...trace])
    expect(a.end).toBe(expected)
    expect(b.end).toBe(expected)
    expect(Math.abs(a.time-b.time)).toBeLessThan(34)
    expect(Math.max(...a.samples.map((s,i)=>Math.abs(s-b.samples[i])))).toBeLessThan(.05)
    if (trace === inertia) expect(a.time-4*1000/60).toBeLessThan(220)
    if (trace[0]===100) {
      expect(a.samples[0]).toBeGreaterThan(0)
      for (let i=1;i<8;i++) expect(a.samples[i]).toBeGreaterThan(a.samples[i-1])
    }
  }
})

test('spaced wheel steps and low amplitude tails never pull a forward turn backwards',()=>{
  for (const hz of [60,120]) {
    const turn = new Travel()
    let end
    for (let i=0; i<hz && end===undefined; i++) {
      const before = turn.position
      turn.input(i===0 || i===hz/6 ? 100 : 1,1080,'wheel')
      end = turn.advance(1000/hz)
      expect(turn.position).toBeGreaterThanOrEqual(before)
    }
    expect(end).toBe(1)
  }
})

test('cancel, hold, reverse and allow a fresh gesture',()=>{
  for (const hz of [60,120]) {
    const t = new Travel()
    t.input(1040,1080,'touch')
    for (let i=0;i<hz;i++) expect(t.advance(1000/hz)).toBeUndefined()
    t.release(true,true)
    for (let i=0;i<hz;i++) t.advance(1000/hz)
    expect(t.position).toBe(0)
    const wheel = new WheelBurst()
    expect(wheel.begin(0,()=>true)).toBe('article')
    expect(wheel.begin(100,()=>false)).toBe('article')
    expect(wheel.begin(270,()=>false)).toBe('chapter')
    wheel.consume()
    expect(wheel.begin(320,()=>true)).toBe('spent')
    expect(wheel.begin(510,()=>true)).toBe('article')
    const turn = new Travel()
    turn.input(100,1080,'wheel')
    for (let i=0;i<hz/6;i++) turn.advance(1000/hz)
    const at = turn.position
    turn.input(-100,1080,'wheel')
    expect(turn.position).toBe(at)
    turn.advance(1000/hz)
    expect(turn.position).toBeLessThan(at)
  }
})
