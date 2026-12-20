import { gsap } from 'gsap'
import type { Scene, Transition } from '../scenes'

interface ScenePair {
  from: Scene
  to: Scene
  count: HTMLElement
  pagePosition: number
}

export type Track = (timeline: gsap.core.Timeline, pair: ScenePair) => void

const duration = .57
const expand = gsap.parseEase('power1.inOut')
const remaining = .2

function revealCircle({count, pagePosition}: ScenePair) {
  const box = count.getBoundingClientRect()
  const cx = box.x + box.width/2, cy = box.y + box.height/2
  // The first page starts by the right edge, the last along the footer.
  // Both offsets vanish at the page number, between pages 3 and 4 of 5.
  const bend = .625
  const right = (innerWidth - cx) * .84
  const bottom = Math.min(innerHeight - cy, innerHeight * .08) * .52
  const x = cx + right * (1 - (pagePosition / bend) ** 3)
  const y = cy + bottom * (1 - ((1 - pagePosition) / (1 - bend)) ** 2.5)
  const radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2
  const start = 50 / radius
  const mask = (t: number) => t < .12 ? start * t / .12 : start + (1-start) * expand((t-.12)/.88)
  const clip = (r: number) => `circle(${r}px at ${x}px ${y}px)`
  return {clip, radius, start, mask}
}

// Briefly flex the visible edge, leaving the scroll position and timeline intact.
function nudgeReveal(pair: ScenePair, progress: number) {
  const {clip,radius,mask} = revealCircle(pair)
  const r = radius * mask(progress)
  const lift = Math.max(14, Math.min(32, innerHeight * .035))
  return pair.to.root.animate([
    {clipPath:clip(r),easing:'cubic-bezier(.16, 1, .3, 1)'},
    {clipPath:clip(r + lift),offset:.37,easing:'cubic-bezier(.35, 0, .18, 1)'},
    {clipPath:clip(r)},
  ], 480)
}

// Transforming the spread would trap its device below the reading gradients.
// Keep the cover composition and each chapter's three layers moving as units.
function paper(scene: Scene) {
  return scene.body ? [scene.title, scene.body, scene.panel] : scene.title.parentElement!
}

const reveal: Track = (timeline, pair) => {
  const {from, to} = pair
  const {clip,radius,start,mask} = revealCircle(pair)
  // Both pages travel together under the stationary clip. Each is centred
  // at its own end of the timeline, including on a reverse or cancelled turn.
  const x = Math.min(32, innerWidth * .02)
  const y = Math.min(20, innerHeight * .02)
  timeline.set(to.root, {zIndex: 2}, 0)
    .fromTo(to.root, {clipPath: clip(0)}, {clipPath: clip(radius), ease: mask, duration}, 0)
    .fromTo(paper(from), {x: 0, y: 0}, {x: -x, y: -y, duration, ease: mask}, 0)
    .fromTo(paper(to), {x, y}, {x: 0, y: 0, duration, ease: mask}, 0)
  // Invert the second half of power1.inOut at 80% of the actual radius.
  const at = 1 - .88 * Math.sqrt(remaining / (2 * (1 - start)))
  timeline.addLabel('entry', duration * at)
}

// The earlier chapter is always first, including on the return trip.
export function composeTransition(...tracks: Track[]) {
  return (from: Scene, to: Scene, count: HTMLElement, pagePosition: number): Transition => {
    const pair = {from, to, count, pagePosition}
    function build() {
      const timeline = gsap.timeline({paused:true})
      for (const track of tracks) track(timeline, pair)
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
      nudge(progress) {
        return nudgeReveal(pair, progress)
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
