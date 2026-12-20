/** @jsxImportSource preact */
import { games } from '../games.ts'

const keycaps = [
  ['KeyW', 18, 0],
  ['KeyA', 0, 18], ['KeyS', 18, 18], ['KeyD', 36, 18],
  ['ArrowUp', 18, 54, 0],
  ['ArrowLeft', 0, 72, -90], ['ArrowDown', 18, 72, 180], ['ArrowRight', 36, 72, 90],
] as const

function Playfield() {
  return (
    <>
      <div class="playfield">
        <canvas width="360" height="360"></canvas>
        <strong class="score">000</strong>
      </div>
      <div class="key-hint">
        <span class="takeover">Over to You!</span>
        <svg class="hint-rays" viewBox="0 0 18 56" stroke="currentColor" stroke-width="3" stroke-linecap="round">
          <path d="M5 4l10 6 M2 29l11-1 M7 52l9-7" />
        </svg>
        <svg class="key-map" viewBox="0 0 52 88" fill="currentColor">
          {keycaps.map(([code,x,y,angle]) => (
            <g transform={`translate(${x} ${y})`}>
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
    </>
  )
}

interface Props {
  first?: typeof games[number]['name']
  chapter?: string
}

export function Deck({first = 'Stack', chapter}: Props) {
  const hint = chapter ? chapter + '-hint' : 'hint'
  const front = games.findIndex(game => game.name === first)
  return (
    <div class="deck" data-layer={chapter ? undefined : 'panel'} data-mono={chapter ? undefined : ''}
      data-face={front} data-state="loading">
      <div class="cards" role="group" aria-label={first} aria-describedby={hint} tabIndex={0}>
        {chapter && <div class="deck-shadow" aria-hidden="true"><div class="shadow"/></div>}
        <div class="faces" aria-hidden="true">
          {games.map((game,i) => <div class="board" data-depth={(i - front + games.length) % games.length}>
            {game.name === first && <Playfield/>}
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
