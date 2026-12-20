// Adapted from M5Stack M5Tab5-UserDemo platforms/web/main.js (MIT).
// Keep the centred board's motion, including velocity when a hover reverses.
export class Spring {
  speed = 0
  value: number
  constructor(value: number) { this.value = value }

  advance(seconds: number, target: number, rate: number) {
    const delta = this.value - target
    const v = this.speed + delta * rate
    const decay = Math.exp(-rate * seconds)
    this.speed = (this.speed - rate * v * seconds) * decay
    this.value = target + (delta + v * seconds) * decay
    if (Math.abs(this.value - target) < .0002 && Math.abs(this.speed) < .005) {
      this.value = target
      this.speed = 0
    }
    return this.value
  }
}

function wander(interval: number, random: () => number) {
  const sample = () => random() * 2 - 1
  let a = sample(), b = sample(), c = sample(), d = sample()
  let t = random()
  return (dt: number) => {
    t += dt / interval
    if (t >= 1) {
      t -= 1
      ;[a, b, c, d] = [b, c, d, sample()]
    }
    const start = (c - a) / 2
    const end = (d - b) / 2
    return b + t * (start + t * (3 * (c - b) - 2 * start - end + t * (2 * (b - c) + start + end)))
  }
}

export function createMotion(random = Math.random) {
  const sway = wander(2.6, random)
  const rise = wander(1.75, random)
  const pitch = wander(4, random)
  const yaw = wander(5, random)
  const roll = wander(3.6, random)
  const drift = new Spring(1)
  return (seconds: number, steady: boolean) => {
    const amount = drift.advance(seconds, steady ? 0 : 1, steady ? 27 : 11)
    if (!amount) return null
    const dt = Math.min(seconds, .1)
    const x = sway(dt) * amount
    const y = rise(dt)
    const p = pitch(dt)
    const lift = .5 + p * .34 - y * .16
    return {
      x: x * .94,
      y: y * amount * 1.65,
      pitch: amount * 7.45 * p * Math.PI / 180,
      yaw: amount * 3.35 * yaw(dt) * Math.PI / 180,
      roll: amount * 1.65 * roll(dt),
      shadowX: x * .76,
      shadowY: 3 + amount * (lift * 5 - 2) + y * amount * .6,
      opacity: .54 + amount * (lift * .52 - .12),
    }
  }
}
