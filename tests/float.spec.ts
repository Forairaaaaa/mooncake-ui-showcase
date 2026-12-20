import {test, expect} from '@playwright/test'
import {createMotion, PanelSpring, Spring} from '../src/client/motion/float'

test('Tab5 pose follows the upstream centred board through a hover reversal', () => {
  // Fixed random stream replayed against platforms/web/main.js at 5bff566.
  let seed = 123456
  const motion = createMotion(() => (seed = (Math.imul(1664525,seed)+1013904223) >>> 0) / 4294967296)
  for (let i = 0; i <= 242; i++) {
    const pose = motion(1/60, i >= 120 && i < 126 || i >= 132 && i < 210 || i >= 240)
    if (i === 134) {
      expect(pose?.x).toBeCloseTo(-.0575302648,8)
      expect(pose?.y).toBeCloseTo(-.0268695653,8)
      expect(pose?.roll).toBeCloseTo(.1066245052,8)
      expect(pose?.pitch).toBeCloseTo(.0308063836,8)
      expect(pose?.yaw).toBeCloseTo(.0056832257,8)
    }
    if (i === 200) expect(pose).toBeNull()
    if (i === 242) {
      expect(pose?.shadowX).toBeCloseTo(.0168355116,8)
      expect(pose?.shadowY).toBeCloseTo(4.2610845911,8)
      expect(pose?.opacity).toBeCloseTo(.7252364815,8)
    }
  }
})

test('spring velocity survives a quick reversal at both refresh rates', () => {
  function replay(hz: number) {
    const spring = new Spring(1)
    for (let i=0; i<hz/10; i++) spring.advance(1/hz,0,27)
    const before = spring.value
    expect(spring.advance(1/hz,1,11)).toBeLessThan(before)
    for (let i=1; i<hz/5; i++) spring.advance(1/hz,1,11)
    return spring.value
  }
  expect(replay(60)).toBeCloseTo(replay(120),10)
})

test('the case approaches rest without overshoot and keeps reversal momentum at 60 and 120 Hz', () => {
  function replay(hz: number) {
    const spring = new PanelSpring(0)
    const samples = [0]
    for (let i=0; i<hz; i++) {
      spring.step(1/hz,1)
      samples.push(spring.value)
    }
    expect(samples.every((v,i) => v <= 1 && (!i || v >= samples[i-1]))).toBe(true)
    const arrival = samples.indexOf(1) / hz
    expect(arrival).toBeGreaterThan(.35)
    expect(arrival).toBeLessThan(.5)
    for (let i=0; i<hz/10; i++) spring.step(1/hz,0)
    const before = spring.value
    spring.step(1/hz,1)
    expect(spring.value).toBeLessThan(before)
    return samples[hz/5]
  }
  expect(replay(60)).toBeCloseTo(replay(120),10)
})
