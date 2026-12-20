export function activateFigures() {
  // Keep lazy images lazy. A cached image may already have fired load.
  for (const image of document.querySelectorAll<HTMLImageElement>('figure .illustration img[src]')) {
    async function ready() {
      try { await image.decode() } catch { if (!image.naturalWidth) return }
      image.parentElement!.setAttribute('data-ready', '')
    }
    if (image.complete) void ready()
    else image.addEventListener('load', ready, {once:true})
  }

  // Without scripting the full illustration stays in the reading flow.
  for (const image of document.querySelectorAll<HTMLElement>('figure[data-size=thumbnail] > .illustration')) {
    const toggle = document.createElement('button')
    toggle.type = 'button'
    toggle.setAttribute('aria-expanded', 'false')
    image.replaceWith(toggle)
    toggle.append(image)
    toggle.addEventListener('click', () => {
      const expand = toggle.getAttribute('aria-expanded') === 'false'
      toggle.setAttribute('aria-expanded', String(expand))
      if (expand) toggle.scrollIntoView({block:'nearest', inline:'nearest'})
    })
  }
}
