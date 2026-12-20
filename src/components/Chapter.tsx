/** @jsxImportSource preact */
import { renderToString } from 'preact-render-to-string'
import { demos, themes, type Story } from '../catalog.ts'
import { Deck } from './Deck.tsx'
import { Handheld } from './Handheld.tsx'
import { Tab5 } from './Tab5.tsx'

interface Props {
  story: Story
  body: string
  base: string
  src: string
}

export function Chapter({story, body, base, src}: Props) {
  const {slug, title, demo, side, lang, heading, theme, titleAlign, titleScale} = story
  const [paper, tint] = themes[theme]
  const headingId = slug + '-heading'
  const article = renderToString(<h2 id={headingId}>{heading}</h2>) + body +
    renderToString(<a class="demo-link" href={demos[demo].url}>{demos[demo].link} ↗</a>)

  return (
    <section id={slug} data-title={title} data-side={side} data-demo={demo} lang={lang}
      aria-labelledby={headingId} style={{'--paper': paper, '--tint': tint}} tabIndex={-1}>
      <div class="spread">
        <div class="display" data-layer="title" aria-hidden="true" data-align={titleAlign}
          style={{'--title-scale': titleScale}}>
          <span>{title}</span>
        </div>
        {demo === 'games' ? (
          <div class="device-anchor" data-layer="panel">
            <Deck first="Bricks" chapter={slug}/>
          </div>
        ) : demo === 'tab5' ? <Tab5 src={base + src}/> : <Handheld kind={demo} base={base} src={src}/>}
        <article data-layer="body" aria-labelledby={headingId} tabIndex={0}
          dangerouslySetInnerHTML={{__html: article}}/>
      </div>
    </section>
  )
}
