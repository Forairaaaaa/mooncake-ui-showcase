export interface Scene {
  index: number
  root: HTMLElement
  title: HTMLElement
  panel: HTMLElement
  body: HTMLElement | null
}

export interface Transition {
  readonly duration: number
  readonly entry?: number
  measure(): void
  draw(progress: number): void
  nudge(progress: number): Animation
  reset(): void
}

export function readScenes(main: HTMLElement): Scene[] {
  return Array.from(main.querySelectorAll<HTMLElement>(':scope > section'), (root, index) => {
    const layer = (name: string) => root.querySelector<HTMLElement>('[data-layer="' + name + '"]')
    const title = layer('title')
    const panel = layer('panel')
    const body = layer('body')
    if (!title || !panel) throw Error('Missing scene layers in ' + root.id)
    if (body) observeTitle(title, body)
    return {index, root, title, panel, body}
  })
}

// Measure the actual word after fonts load and when the available column changes.
function observeTitle(title: HTMLElement, body: HTMLElement) {
  const spread = title.parentElement!
  const word = title.querySelector('span')!
  const observer = new ResizeObserver(() => {
    if (!spread.clientWidth) return
    const available = Math.min(body.clientWidth, spread.clientWidth / 2)
    title.toggleAttribute('data-wide', word.offsetWidth > available)
  })
  observer.observe(title)
  observer.observe(word)
  observer.observe(body)
}
