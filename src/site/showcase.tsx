/** @jsxImportSource preact */
import { renderToString } from 'preact-render-to-string'
import revisions from '../../tools/upstreams.json' with {type: 'json'}
import { themes } from '../catalog.ts'
import { Chapter } from '../components/Chapter.tsx'
import { Deck } from '../components/Deck.tsx'
import { Masthead } from '../components/Masthead.tsx'
import { loadStories } from './stories.tsx'

export function renderShowcase(base: string) {
  const stories = loadStories()
  const chapters = [{slug: 'cover', title: 'Cover'}, ...stories.map(entry => entry.data)]
  const papers = Object.fromEntries(stories.map(({data}) => ['#' + data.slug, themes[data.theme][0]]))
  const demos = {
    games: base + 'demos/games-' + revisions.moon + '/games.js',
    // Vite dev resolves a directory URL to the showcase rather than the public iframe.
    tab5: base + 'demos/tab5-' + revisions.tab5 + '/index.html',
    ipod: base + 'demos/ipod-' + revisions.moon + '/mcui_example.js',
    stopwatch: base + 'demos/stopwatch-' + revisions.stopwatch + '/stopwatch.js',
  }

  const markup = renderToString(
    <>
      <Masthead chapters={chapters} />
      <main data-games={demos.games}>
        <section id="cover" data-title="Cover" tabIndex={-1} aria-labelledby="cover-title">
          <div class="composition">
            <h1 id="cover-title" data-layer="title"><span>MooncakeUI</span> <span>showcase</span></h1>
            <Deck />
          </div>
        </section>
        {stories.map(({data, body}) => <Chapter story={data} body={body} src={demos[data.demo]} />)}
      </main>
    </>
  )
  return { markup, papers }
}
