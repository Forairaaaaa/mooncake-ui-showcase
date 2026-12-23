/** @jsxImportSource preact */
import { arcadeGames as games } from '../games.ts'

const keycaps = [
  ['KeyW', 18, 0],
  ['KeyA', 0, 18], ['KeyS', 18, 18], ['KeyD', 36, 18],
  ['ArrowUp', 18, 54, 0],
  ['ArrowLeft', 0, 72, -90], ['ArrowDown', 18, 72, 180], ['ArrowRight', 36, 72, 90],
] as const

export function Playfield() {
  return (
    <span class="playfield" aria-hidden="true">
      <canvas width="360" height="360"></canvas>
      <strong class="score">000</strong>
    </span>
  )
}

function HintRays({right = false}: {right?: boolean}) {
  // Lead with the long stroke. The two shorter ones answer in a different
  // order on the other side of the cover.
  const strokes = right
    ? ['M22 16H7', 'M24 23l-11 5', 'M23 10l-9 -6']
    : ['M22 16H6', 'M24 9l-11 -6', 'M24 22l-9 6']
  return (
    <svg class="hint-rays" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      {strokes.map(d => <path pathLength=".5" d={d}/>)}
    </svg>
  )
}

export function KeyHint({cover = false}: {cover?: boolean}) {
  return (
    <div class="key-hint" aria-hidden="true">
      {!cover && <span class="takeover">Over to You!</span>}
      <HintRays/>
      {cover && <HintRays right/>}
      <svg class="key-map" viewBox={cover ? '0 0 116 34' : '0 0 52 88'} fill="currentColor">
        {keycaps.map(([code,x,y,angle]) => (
          <g transform={cover && angle !== undefined
            ? `translate(${x+64} ${y-54})` : `translate(${x} ${y})`}>
            <g data-code={code}>
              <rect width="16" height="16" rx="3" fill-opacity=".17" />
              {angle === undefined ? (
                <text x="8" y="12" text-anchor="middle">{code.slice(-1)}</text>
              ) : (
                <path transform={`rotate(${angle} 8 8)`} d="M8 12.4V4.8 M4.8 8 8 4.8 11.2 8"
                  fill="none" stroke="currentColor" stroke-width="1.5"
                  stroke-linejoin="round" stroke-linecap="round" />
              )}
            </g>
          </g>
        ))}
      </svg>
    </div>
  )
}

interface Props {
  first: typeof games[number]['name']
  chapter: string
}

export function Deck({first, chapter}: Props) {
  const hint = chapter + '-hint'
  const front = games.findIndex(game => game.name === first)
  return (
    <div class="deck"
      data-face={front} data-state="loading">
      <div class="cards" role="group" aria-label={first} aria-describedby={hint} tabIndex={0}>
        <div class="faces">
          {games.map((game,i) => <div class="board" data-depth={(i - front + games.length) % games.length}>
            {game.name === first && <><Playfield/><KeyHint/></>}
          </div>)}
        </div>
      </div>
      <button class="switch" aria-label="Switch game"></button>
      <span id={hint} class="sr">Tap the card to take over. Steer with the arrow keys, WASD or a tap near an edge. In Stack, press Down or S or tap near the bottom to drop the piece into place. In Bricks, use A and D, the left and right arrows or tap either side. Drag sideways with a mouse or press Enter to switch games.</span>
      <button class="retry" hidden>Retry</button>
      <span class="sr" role="status"></span>
    </div>
  )
}
