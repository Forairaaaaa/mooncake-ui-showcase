/** @jsxImportSource preact */
interface Props { chapters: { slug: string, title: string }[] }

export function Masthead({ chapters }: Props) {
  return (
    <>
      <header>
        <a class="brand" href="#cover" data-repository="https://github.com/Forairaaaaa/mooncake-ui"
          rel="noopener noreferrer">MooncakeUI</a>
        <details>
          <summary>
            <span class="sr">Switch page, </span>
            <span class="chapter-label">
              {chapters.map((chapter, i) => (
                <span class={i === 0 ? 'current' : undefined} aria-hidden={i !== 0}>{chapter.title}</span>
              ))}
            </span>
            <svg width="12" height="8" viewBox="0 0 12 8" fill="none" aria-hidden="true">
              <path d="m1.5 1.5 4.5 4.5 4.5-4.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
          </summary>
          <nav aria-label="Chapters">
            {chapters.map((chapter, i) => (
              <a href={'#' + chapter.slug}><small>{String(i + 1).padStart(2, '0')}</small>{chapter.title}</a>
            ))}
          </nav>
        </details>
      </header>
      <span class="count">1/{chapters.length}</span>
      <span id="announcement" class="sr" role="status"></span>
    </>
  )
}
