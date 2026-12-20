import { gsap } from 'gsap'
import type { Scene, Transition } from '../scenes'

interface ScenePair {
  from: Scene
  to: Scene
  count: HTMLElement
}

export type Track = (timeline: gsap.core.Timeline, pair: ScenePair) => void

const duration = .57
const expand = gsap.parseEase('power1.inOut')
const remaining = .2

function revealCircle(count: HTMLElement) {
  const box = count.getBoundingClientRect()
  const x = box.x + box.width/2, y = box.y + box.height/2
  const radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2
  const start = 50 / radius
  const mask = (t: number) => t < .12 ? start * t / .12 : start + (1-start) * expand((t-.12)/.88)
  const clip = (r: number) => `circle(${r}px at ${x}px ${y}px)`
  return {clip, radius, start, mask}
}

// Briefly flex the visible edge, leaving the scroll position and timeline intact.
export function nudgeReveal(page: HTMLElement, count: HTMLElement, progress: number) {
  const {clip,radius,mask} = revealCircle(count)
  const r = radius * mask(progress)
  const lift = Math.max(14, Math.min(32, innerHeight * .035))
  return page.animate([
    {clipPath:clip(r),easing:'cubic-bezier(.16, 1, .3, 1)'},
    {clipPath:clip(r + lift),offset:.37,easing:'cubic-bezier(.35, 0, .18, 1)'},
    {clipPath:clip(r)},
  ], 480)
}

const reveal: Track = (timeline, {from, to, count}) => {
  const {clip,radius,start,mask} = revealCircle(count)
  // The upper paper always belongs to the later chapter. Going back seeks
  // this same circle and returns the underlying spread to its starting point.
  // Transforming the spread would trap its device below the page's reading
  // gradients. Move the three layers together without changing their stack.
  const paper = from.body ? [from.title, from.body, from.panel] : from.title.parentElement!
  timeline.set(to.root, {zIndex: 2}, 0)
    .fromTo(to.root, {clipPath: clip(0)}, {clipPath: clip(radius), ease: mask, duration}, 0)
    .fromTo(paper, {x: 0, y: 0}, {
      x: -Math.min(32, innerWidth * .02), y: -Math.min(20, innerHeight * .02),
      duration, ease: mask,
    }, 0)
  // Invert the second half of power1.inOut at 80% of the actual radius.
  const at = 1 - .88 * Math.sqrt(remaining / (2 * (1 - start)))
  timeline.addLabel('entry', duration * at)
}

// The earlier chapter is always first, including on the return trip.
export function composeTransition(...tracks: Track[]) {
  return (from: Scene, to: Scene, count: HTMLElement): Transition => {
    function build() {
      const timeline = gsap.timeline({paused:true})
      for (const track of tracks) track(timeline, {from, to, count})
      return timeline
    }
    let timeline = build()
    return {
      get duration() { return timeline.totalDuration() },
      get entry() {
        if ('entry' in timeline.labels) return timeline.labels.entry / timeline.totalDuration()
      },
      draw(progress) {
        timeline.totalProgress(progress, true)
      },
      measure() {
        const progress = timeline.totalProgress()
        // Rebuild from clean layer styles. Invalidating in place can capture
        // an intermediate value as the start of a delayed track.
        timeline.revert()
        timeline = build()
        timeline.totalProgress(progress, true)
      },
      reset() {
        timeline.revert()
      },
    }
  }
}

export const sceneTransition = composeTransition(reveal)
