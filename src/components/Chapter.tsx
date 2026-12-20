/** @jsxImportSource preact */
import { renderToString } from 'preact-render-to-string'
import { demos, themes, type Story } from '../catalog.ts'
import { Deck } from './Deck.tsx'
import { Handheld } from './Handheld.tsx'
import { Monica } from './Monica.tsx'
import { Panel } from './Panel.tsx'
import { Tab5 } from './Tab5.tsx'

interface Props {
  story: Story
  body: string
  copy: string
  base: string
  src: string
}

function Demo({story, base, src}: Pick<Props, 'story' | 'base' | 'src'>) {
  switch (story.demo) {
    case 'arcade': return <Panel><Deck first="Bricks" chapter={story.slug}/></Panel>
    case 'monica': return <Monica src={base + src}/>
    case 'tab5': return <Tab5 src={base + src}/>
    default: return <Handheld kind={story.demo} base={base} src={src}/>
  }
}

export function Chapter({story, body, copy, base, src}: Props) {
  const {slug, title, demo, side, lang, heading, theme, titleAlign, titleScale} = story
  const [paper, tint] = themes[theme]
  const headingId = slug + '-heading'
  const article = renderToString(<>
    <h2 id={headingId}>{heading}</h2>
    <address class="byline">
      By {story.authorUrl ? <a href={story.authorUrl} rel="author">{story.author}</a> : story.author}
    </address>
  </>) + body +
    renderToString(<>
      <footer class="article-end">
        <a class="demo-link" href={demos[demo].url}>{demos[demo].link} ↗</a>
        <button hidden type="button" class="copy-article" aria-label="Copy article" title="Copy article">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor"
            stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <g>
              <rect x="4.5" y="4.5" width="7" height="7" rx="1.25"/>
              <path d="M8.5 2.75A1.25 1.25 0 0 0 7.25 1.5h-4.5A1.25 1.25 0 0 0 1.5 2.75v4.5A1.25 1.25 0 0 0 2.75 8.5"/>
            </g>
            <path class="check" d="m2.5 7 3 3 6-6" stroke-width="1.35"/>
          </svg>
        </button>
        <span class="sr" role="status"/>
      </footer>
      <label class="manual-copy" hidden>
        Use Copy on the selected text.
        <textarea readOnly rows={4} value={`# ${heading}\n\nBy ${story.author}\n\n${copy}`}/>
      </label>
    </>)

  return (
    <section id={slug} data-title={title} data-side={side} data-demo={demo} lang={lang}
      aria-labelledby={headingId} style={{'--paper': paper, '--tint': tint}} tabIndex={-1}>
      <div class="spread">
        <div class="display" data-layer="title" aria-hidden="true" data-align={titleAlign}
          style={{'--title-scale': titleScale}}>
          <span>{title}</span>
        </div>
        <Demo story={story} base={base} src={src}/>
        <article data-layer="body" aria-labelledby={headingId} tabIndex={0}
          dangerouslySetInnerHTML={{__html: article}}/>
      </div>
    </section>
  )
}
