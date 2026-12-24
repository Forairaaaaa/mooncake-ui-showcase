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
      <footer class="folio">
        <a class="personal-site" href="https://forairaaaaa.github.io/" target="_blank" rel="noopener noreferrer" hidden>
          Check out <em>my personal site&nbsp;<span aria-hidden="true">↗</span></em>
        </a>
        <span class="count">
          <span>1/{chapters.length}</span>
          <svg viewBox="0 0 48 22" fill="none" stroke="currentColor" stroke-width="2"
            stroke-linecap="round" aria-hidden="true">
            <path pathLength="1" d="M18 16l-4-9M30 16l4-9"/>
            <path pathLength="1" d="M12 19l-8-5M36 19l8-5"/>
          </svg>
        </span>
      </footer>
      <span id="announcement" class="sr" role="status"></span>
    </>
  )
}
