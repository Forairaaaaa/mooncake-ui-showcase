// Keep the initial LCD visible on a cache hit. A slow start still gets a
// visible loading message and the existing retry controls on failure.
export function loading(status: HTMLElement, fail: () => void) {
  const hint = window.setTimeout(() => status.toggleAttribute('data-slow', true), 600)
  const timeout = window.setTimeout(fail, 15000)
  return () => {
    clearTimeout(hint)
    clearTimeout(timeout)
    status.removeAttribute('data-slow')
  }
}
