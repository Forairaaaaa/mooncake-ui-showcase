/** @jsxImportSource preact */
import { KeyHint, Playfield } from './Deck.tsx'
import { CrossFrame } from './Panel.tsx'

const controls = [
  ['Move left', 'ArrowLeft', 'M19 12H5m6-6-6 6 6 6'],
  ['Move up', 'ArrowUp', 'M12 19V5m-6 6 6-6 6 6', 'Rotate', 'M5 12a7 7 0 1 1 2 5M5 5v7h7'],
  ['Move down', 'ArrowDown', 'M12 5v14m-6-6 6 6 6-6', 'Drop', 'M12 3v13m-6-6 6 6 6-6M5 20h14'],
  ['Move right', 'ArrowRight', 'M5 12h14m-6-6 6 6-6 6'],
]

function CoverBoard() {
  return (
    <div class="cover-game" data-face="0" data-state="loading">
      <div class="cards cover-board" role="group" aria-label="Stack" aria-describedby="cover-help" tabIndex={0}>
        <div class="faces">
          <div class="board" data-depth="0">
            <Playfield/>
            <div class="cover-controls" role="group" aria-label="Game controls">
              <KeyHint cover/>
              {controls.map(([label, key, path, stackLabel, stackPath]) =>
                <button type="button" aria-label={label} aria-keyshortcuts={key} title={label}
                  data-move={stackLabel && label} data-stack={stackLabel}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d={path} data-move={stackPath && path} data-stack={stackPath}/>
                  </svg>
                </button>)}
            </div>
          </div>
        </div>
      </div>
      <button class="retry" type="button" hidden>Retry</button>
      <span class="sr" id="cover-help">Tap to take over. Use arrow keys, WASD or tap near the edges. <span/></span>
      <span class="sr" role="status"/>
    </div>
  )
}

function EmptySlot({name}: {name:'Trail' | 'Flight'}) {
  return (
    <div data-slot={name}>
      <button class="empty-frame" type="button" aria-label={'Switch to ' + name} disabled>
        <CrossFrame outline={false}>
          <text fill="none" stroke="currentColor">{name}</text>
        </CrossFrame>
      </button>
    </div>
  )
}

export function CoverGames() {
  return (
    <div class="cover-games" data-layer="panel">
      <EmptySlot name="Trail"/>
      <div data-slot="Stack"><CoverBoard/></div>
      <EmptySlot name="Flight"/>
    </div>
  )
}
