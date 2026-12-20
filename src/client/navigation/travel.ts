export type Input = 'wheel' | 'touch'

// Time constants in milliseconds. A finger stays close to the image, while
// a wheel impulse has a longer acceleration and deceleration.
const followTime = {wheel: 150, touch: 48}

// Alternate one span of reveal with one span of fully visible paper. A long
// scroll can cross several chapters without having to land on an exact pixel.
function chapter(distance: number) {
  const lower = Math.floor(distance / 2)
  return lower + Math.min(1, distance - 2 * lower)
}

export class Travel {
  private aim = 0
  private scroll = 0
  private visible = 0
  private origin = 0
  private source: Input = 'wheel'

  constructor(private readonly count: number) {}

  get position() { return chapter(this.visible) }
  get destination() { return chapter(this.aim) }
  get moving() { return this.visible !== this.aim }

  seek(index: number) {
    this.scroll = this.visible = this.aim = this.origin = 2 * index
  }

  private target(value: number) {
    this.aim = value
    // Drop momentum past a reversed target, keeping the current image intact.
    const low = Math.min(this.visible, value), high = Math.max(this.visible, value)
    this.scroll = Math.max(low, Math.min(high, this.scroll))
  }

  input(delta: number, height: number, source: Input, fresh: boolean) {
    this.source = source
    if (fresh) {
      // Skip any remaining blank travel when starting on a resting chapter.
      const page = this.position
      if (Number.isInteger(page) && page === this.destination) {
        this.scroll = this.visible = this.aim = Math.max(0, 2 * page - (delta < 0 ? 1 : 0))
      }
      this.origin = this.aim
    }
    const span = height * (source === 'touch' ? .6 : .8)
    const next = Math.max(0, Math.min(2 * (this.count - 1), this.aim + delta / span))
    this.target(Math.abs(next - Math.round(next)) < 1e-8 ? Math.round(next) : next)
  }

  cancel() { this.target(this.origin) }

  advance(ms: number) {
    // Scroll follows input, then the reveal follows scroll. Integrate both
    // exponential filters together so 60 and 120 Hz trace the same curve.
    const t = ms / followTime[this.source]
    const decay = Math.exp(-t)
    const lag = this.scroll - this.aim
    this.scroll = this.aim + lag * decay
    this.visible = this.aim + (this.visible - this.aim + t * lag) * decay
    if (Math.abs(this.aim - this.visible) < .0005) this.visible = this.scroll = this.aim
  }
}
