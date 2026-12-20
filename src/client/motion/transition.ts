import { gsap } from 'gsap'
import type { Scene, Transition } from '../scenes'

interface ScenePair {
  from: Scene
  to: Scene
  count: HTMLElement
}

export type Track = (timeline: gsap.core.Timeline, pair: ScenePair) => void

const circle: Track = (timeline, {to, count}) => {
  const page = to.root
  const box = count.getBoundingClientRect()
  const x = box.x + box.width/2, y = box.y + box.height/2
  const radius = Math.hypot(Math.max(x,innerWidth-x), Math.max(y,innerHeight-y)) + 2
  const clip = (r: number) => `circle(${r}px at ${x}px ${y}px)`
  const duration = .57
  timeline.set(page, {zIndex: 2}, 0)
    .fromTo(page, {clipPath: clip(0)}, {
      clipPath: clip(50), ease: 'none', duration: duration * .12,
    }, 0)
    .fromTo(page, {clipPath: clip(50)}, {
      clipPath: clip(radius), ease: 'power1.inOut', duration: duration * .88, immediateRender: false,
    }, duration * .12)
}

// All scene layers share a single reversible playhead. The first scene is
// always the earlier chapter, even when the user enters from the other end.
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

export const sceneTransition = composeTransition(circle)
