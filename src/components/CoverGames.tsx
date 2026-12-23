/** @jsxImportSource preact */
import { KeyHint, Playfield } from './Deck.tsx'
import { CrossFrame } from './Panel.tsx'
import { games } from '../games.ts'

function EmptyFrame() {
  return <div class="empty-frame" aria-hidden="true"><CrossFrame outline={false}/></div>
}

const controls = [
  ['Move left', 'ArrowLeft', 'M19 12H5m6-6-6 6 6 6'],
  ['Rotate', 'ArrowUp', 'M5 12a7 7 0 1 1 2 5M5 5v7h7'],
  ['Drop', 'ArrowDown', 'M12 3v13m-6-6 6 6 6-6M5 20h14'],
  ['Move right', 'ArrowRight', 'M5 12h14m-6-6 6 6-6 6'],
]

export function CoverGames() {
  return (
    <div class="cover-games" data-layer="panel">
      <EmptyFrame/>
      <div class="stack-game" data-face={games.findIndex(game => game.name === 'Stack')} data-state="loading">
        <div class="cards stack-board" role="group" aria-label="Stack" aria-describedby="stack-help" tabIndex={0}>
          <div class="faces">
            <div class="board" data-depth="0">
              <Playfield/>
              <div class="stack-controls" role="group" aria-label="Stack controls">
                <KeyHint cover/>
                {controls.map(([label, key, path]) =>
                  <button type="button" aria-label={label} aria-keyshortcuts={key} title={label}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d={path}/>
                    </svg>
                  </button>)}
              </div>
            </div>
          </div>
        </div>
        <button class="retry" type="button" hidden>Retry</button>
        <span class="sr" id="stack-help">Tap to take over. Use arrow keys, WASD or tap near the edges. Up rotates, down drops.</span>
        <span class="sr" role="status"/>
      </div>
      <EmptyFrame/>
    </div>
  )
}
