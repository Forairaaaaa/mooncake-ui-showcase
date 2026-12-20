// A chapter can be mounted before its hash reaches the address bar.
export function articleCopy(section: HTMLElement, article: HTMLElement) {
  const button = article.querySelector<HTMLButtonElement>('.copy-article')!
  const status = article.querySelector<HTMLElement>('.article-end [role=status]')!
  const manual = article.querySelector<HTMLElement>('.manual-copy')!
  const text = manual.querySelector('textarea')!
  const link = new URL(location.href)
  link.search = ''
  link.hash = section.id
  const source = text.defaultValue + '\n\n' + link.href
  let timer = 0

  function reset() {
    clearTimeout(timer)
    button.removeAttribute('data-copied')
    status.textContent = ''
    manual.hidden = true
  }

  button.hidden = false
  button.addEventListener('click', async () => {
    reset()
    try {
      await navigator.clipboard.writeText(source)
    } catch {
      // Keep the same text available on HTTP and when permission is denied.
      if (section.hidden || section.inert) return
      text.value = source
      manual.hidden = false
      text.focus({preventScroll:true})
      text.select()
      manual.scrollIntoView({block:'nearest'})
      return
    }
    if (section.hidden || section.inert) return
    button.setAttribute('data-copied', '')
    status.textContent = 'Article copied'
    timer = window.setTimeout(reset, 1600)
  })
  text.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      reset()
      button.focus({preventScroll:true})
    }
  })
  return reset
}
