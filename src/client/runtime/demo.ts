// The case already has one clock for floating and straightening. Spend only
// time on that clock, so a hidden tab can never replay a backlog of gestures.
type Step = { after: number, tap: () => void } | {
  after: number
  duration: number
  move: (progress: number) => void
  release: (cancel: boolean) => void
}

const previews = new WeakMap<HTMLElement, (ms:number, steady:boolean) => void>()

export function advanceDemo(device:HTMLElement, seconds:number, steady:boolean) {
  previews.get(device)?.(seconds * 1000, steady)
}

export function demo(device:HTMLElement, signal:AbortSignal, steps:Step[], lcd?:Window) {
  const main = device.closest('main')!
  let index = 0, elapsed = 0
  let visible = false
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.intersectionRatio >= .5
  }, {threshold:.5})
  observer.observe(device)

  function stop() {
    previews.delete(device)
    observer.disconnect()
    const step = steps[index]
    if ('move' in step && elapsed >= step.after) step.release(true)
    elapsed = 0
  }
  // Once the reader takes control, leave their state alone for this visit.
  // An iframe has its own event tree, including its own capture phase.
  for (const target of [device,lcd]) {
    for (const event of ['pointerdown','keydown','click']) {
      target?.addEventListener(event,stop,{signal,capture:true,once:true})
    }
  }
  signal.addEventListener('abort',stop,{once:true})

  previews.set(device,(ms,steady) => {
    const step = steps[index]
    if (steady || !visible || main.dataset.navigation !== 'settled' || device.matches(':focus-within')) {
      // An interrupted drag may have settled on either side. Don't guess
      // which target is now underneath the next tap.
      if (elapsed >= step.after) stop()
      elapsed = 0
      return
    }
    const previous = elapsed
    elapsed += ms
    if (elapsed < step.after) return
    if ('tap' in step) step.tap()
    else {
      if (previous < step.after) step.move(0)
      const progress = Math.min(1,(elapsed - step.after) / step.duration)
      step.move(progress * progress * (3 - 2 * progress))
      if (progress < 1) return
      step.release(false)
    }
    elapsed = 0
    index = (index + 1) % steps.length
  })
}
