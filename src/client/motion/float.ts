// Adapted from M5Stack M5Tab5-UserDemo platforms/web/main.js (MIT).
// Keep the centred board's motion, including velocity when a hover reverses.
export class Spring {
  speed = 0
  value: number
  constructor(value: number) { this.value = value }

  // Exact damped spring step. Zero angular frequency is critical damping.
  // A positive frequency lets the mass cross equilibrium with momentum.
  advance(seconds: number, target: number, rate: number, frequency = 0) {
    const delta = this.value - target
    const v = this.speed + delta * rate
    const decay = Math.exp(-rate * seconds)
    const cos = Math.cos(frequency * seconds)
    const sin = frequency ? Math.sin(frequency * seconds) / frequency : seconds
    const offset = delta * cos + v * sin
    this.speed = (v * cos - delta * frequency * frequency * sin - rate * offset) * decay
    this.value = target + offset * decay
    if (Math.abs(this.value - target) < .0002 && Math.abs(this.speed) < .005) {
      this.value = target
      this.speed = 0
    }
    return this.value
  }
}

export class PanelSpring extends Spring {
  step(seconds: number, target: number) {
    // A low crest at ~350 ms, then cut the subpixel tail on the way back.
    this.advance(seconds, target, 8.6, 9)
    if (Math.abs(this.value - target) < .004 && Math.abs(this.speed) < .14) {
      this.value = target
      this.speed = 0
    }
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
  // Let late-loading screens join the current movement without a pose jump.
  const drift = new Spring(0)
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
