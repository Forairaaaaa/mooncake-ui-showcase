/** @jsxImportSource preact */
import { renderToString } from 'preact-render-to-string'
import revisions from '../../tools/upstreams.json' with {type: 'json'}
import { themes } from '../catalog.ts'
import { Chapter } from '../components/Chapter.tsx'
import { CoverGames } from '../components/CoverGames.tsx'
import { Masthead } from '../components/Masthead.tsx'
import { PlayerFace } from '../components/PlayerFace.tsx'
import { StopwatchFace } from '../components/StopwatchFace.tsx'
import { loadStories } from './stories.tsx'

function CoverTitle() {
  const name = 'MooncakeUI', subtitle = 'showcase'
  const line = (word: string) => <span>{[...word].map(letter => <i>{letter}</i>)}</span>
  return (
    <h1 id="cover-title" data-layer="title" aria-label={name + ' ' + subtitle}>
      {line(name)} {line(subtitle)}
    </h1>
  )
}

// Interleave the two opening sentences and the strapline from the MooncakeUI README.
function CoverCopy() {
  const words = (text: string) => text.split(/( )/).map(word => word === ' ' ? word : <i>{word}</i>)
  const overprint = (...lines: string[]) => (
    <div class="overprint" aria-hidden="true">
      {lines.map(line => <span>{words(line)}</span>)}
    </div>
  )
  return (
    <div class="cover-copy">
      {overprint(
        'MooncakeUI is an Agent-native C++20 graphics engine',
        'and UI toolkit for embedded devices.',
        'Built around a lightweight 2D compositor',
        'with opt-in interaction and widget layers,',
      )}
      <p>{words('Game-engine creative freedom for embedded UI')}</p>
      {overprint(
        'with full control over every pixel, byte, and frame.',
        'it leaves how the interface looks, moves, and feels',
        'up to your application—while keeping memory layout,',
        'rendering paths, and display updates',
        'directly tunable for your hardware.',
      )}
    </div>
  )
}

export function renderShowcase(base: string) {
  const stories = loadStories()
  const chapters = [{slug: 'cover', title: 'Cover'}, ...stories.map(entry => entry.data)]
  const papers = Object.fromEntries(stories.map(({data}) => ['#' + data.slug, themes[data.theme][0]]))
  papers['#cover'] = '#f6f6f6'
  const demos = {
    monica: 'demos/monica-' + revisions.monica + '/monica.js',
    phoebe: 'demos/phoebe-' + revisions.phoebe + '/phoebe.js',
    rachel: 'demos/rachel-' + revisions.rachel + '/rachel.js',
    arcade: base + 'demos/games-' + revisions.moon + '/games.js',
    // Vite dev resolves a directory URL to the showcase rather than the public iframe.
    tab5: 'demos/tab5-' + revisions.tab5 + '/index.html',
    ipod: 'demos/ipod-' + revisions.moon + '/mcui_example.js',
    stopwatch: 'demos/stopwatch-' + revisions.stopwatch + '/stopwatch.js',
  }

  const markup = renderToString(
    <>
      <Masthead chapters={chapters} />
      <main data-games={demos.arcade}>
        <section id="cover" data-title="Cover" tabIndex={-1} aria-labelledby="cover-title"
          style={{'--paper': papers['#cover']}}>
          <a class="github" href="https://github.com/Forairaaaaa/mooncake-ui-showcase" target="_blank" rel="noopener noreferrer"
            aria-label="GitHub" title="Open the showcase repository in a new tab">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656"/>
            </svg>
          </a>
          <div class="composition">
            <CoverTitle/>
            <div class="cover-stream" aria-hidden="true">
              {stories.filter(({data}) => data.demo === 'ipod' || data.demo === 'stopwatch').map(({data}) =>
                <span data-source={data.slug}>{data.description}</span>)}
              <PlayerFace outline/>
              <StopwatchFace outline/>
            </div>
            <CoverCopy />
            <CoverGames />
          </div>
        </section>
        {stories.map(({data, body, copy}) =>
          <Chapter story={data} body={body} copy={copy} base={base} src={demos[data.demo]} />)}
      </main>
    </>
  )
  return { markup, papers }
}
