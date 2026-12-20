export type Input = 'wheel' | 'touch'
type Endpoint = 0 | 1

export class WheelBurst {
  owner: 'article' | 'chapter' | 'spent' | undefined
  private last = -Infinity

  begin(time: number, canRead: () => boolean) {
    if (time - this.last >= 160 || !this.owner) {
      this.owner = canRead() ? 'article' : 'chapter'
    }
    this.last = time
    return this.owner
  }

  consume() {
    if (this.owner === 'chapter') this.owner = 'spent'
  }
}

export class Travel {
  position = 0
  private aim = 0
  private distance = 0
  private quiet = 0
  private wheel = false
  private glide?: { from: number, to: Endpoint, duration: number, age: number }

  input(delta: number, height: number, source: Input) {
    const span = .8 * height
    this.wheel = source === 'wheel'
    this.distance = Math.max(0,Math.min(span,this.distance + delta))
    this.aim = this.distance / span
    if (this.wheel && delta > 0 && this.glide?.to === 1) {
      if (this.aim === 1 && this.glide.duration - this.glide.age > 124) this.finish(1,124)
      return
    }
    this.glide = undefined
    if (!this.commits || delta < 0 || delta >= 5) this.quiet = 0
    if (this.wheel && this.aim === 1) this.finish(1,124)
  }

  get commits() {
    return this.aim >= .5 || (this.wheel && this.distance >= 75)
  }

  release(flick: boolean, cancel: boolean) {
    this.finish(!cancel && (this.commits || flick) ? 1 : 0)
  }

  finish(to: Endpoint, duration = Math.max(100, Math.abs(to - this.position) * 475)) {
    this.glide = {from:this.position, to, duration, age:0}
  }

  advance(ms: number): Endpoint | undefined {
    if (!this.glide) {
      this.position += (this.aim - this.position) * -Math.expm1(-ms / 39)
      this.quiet += ms
      if (this.wheel && this.quiet >= 46) this.release(false, false)
      return
    }
    const glide = this.glide
    glide.age += ms
    const t = Math.min(1, glide.age / glide.duration)
    this.position = glide.from + (glide.to - glide.from) * t * (2 - t)
    if (t === 1) return glide.to
  }
}
