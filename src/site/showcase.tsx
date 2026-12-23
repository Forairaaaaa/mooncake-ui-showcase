/** @jsxImportSource preact */
import { renderToString } from 'preact-render-to-string'
import revisions from '../../tools/upstreams.json' with {type: 'json'}
import { themes } from '../catalog.ts'
import { Chapter } from '../components/Chapter.tsx'
import { CoverGames } from '../components/CoverGames.tsx'
import { Hello } from '../components/Hello.tsx'
import { Masthead } from '../components/Masthead.tsx'
import { PlayerFace } from '../components/PlayerFace.tsx'
import { GitHubIcon } from '../components/SocialIcons.tsx'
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
  const chapters = [{slug: 'cover', title: 'Cover'}, ...stories.map(entry => entry.data), {slug: 'hello', title: 'Hello'}]
  const papers = Object.fromEntries(stories.map(({data}) => ['#' + data.slug, themes[data.theme][0]]))
  papers['#cover'] = papers['#hello'] = '#f6f6f6'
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
            <GitHubIcon/>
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
        <Hello paper={papers['#hello']}/>
      </main>
    </>
  )
  return { markup, papers }
}
