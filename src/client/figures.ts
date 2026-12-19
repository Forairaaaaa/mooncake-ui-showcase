export function activateFigures() {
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
