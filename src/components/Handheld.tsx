/** @jsxImportSource preact */
import { demos } from '../catalog.ts'
import { Panel } from './Panel.tsx'
import { Phoebe } from './Phoebe.tsx'
import { Rachel } from './Rachel.tsx'

interface Props { kind: 'ipod' | 'stopwatch' | 'rachel' | 'phoebe', base: string, src: string }

export function Handheld({ kind, base, src }: Props) {
  const player = kind === 'ipod'
  // Vite adds the project base to img URLs. Runtime data attributes need it explicitly.
  const poster = '/' + src.replace(/\.js$/, '.webp')
  return (
    <Panel>
      <div class="device handheld" data-kind={kind} data-src={base + src} role="group" aria-label={demos[kind].label}>
        <div class="shadow" aria-hidden="true"></div>
        <div class="housing">
          {kind === 'phoebe' ? <Phoebe/> : kind === 'rachel' ? <Rachel/> : player ? <>
            {/* A1238, in mm. Wheel and key placements measured on Apple's silver 160 GB front view. */}
            <svg class="player-face" viewBox="0 0 61.8 103.5" aria-hidden="true">
              <rect x=".05" y=".05" width="61.7" height="103.4" rx="6.35" fill="#dadbdd" stroke="#bcbec1" stroke-width=".1"/>
              <rect x="4.65" y="4.55" width="52.5" height="39.8" rx="1.1" fill="#303034"/>
              <rect x="5.32" y="5.22" width="51.16" height="38.46" rx=".43" fill="#202023"/>
              {/* Keep both clearances concentric, even at fractional CSS sizes. */}
              <g transform="translate(30.9 73.15)">
                <circle r="19.23" fill="#bfc1c4"/>
                <circle r="19.1" fill="#f8fafb"/>
                <circle r="7.12" fill="#c2c4c7"/>
                <circle class="select-cap" r="7" fill="#e0e1e3"/>
              </g>
            </svg>
            <canvas width="640" height="480" tabIndex={0} data-drag=""
              aria-label="Cover Flow. Arrow keys to browse, Enter to flip and Escape to go back."></canvas>
            <div class="wheel" data-drag="" inert role="group" aria-label="Click Wheel">
              <button class="menu-key" aria-label="Menu">
                <svg viewBox="0 0 46 12" aria-hidden="true">
                  <path d="M0 12 .8 0h2.6l2.9 8.7L9.2 0h2.6l.8 12h-2l-.5-9.1-3 8.9H5.5l-3-8.9L2 12Z
                           M15.5 0h7.1v1.8h-5v3.1h4.6v1.8h-4.6v3.5h5.2V12h-7.3Z
                           M25.4 12V0h2.3l5 8.8V0h2v12h-2.2l-5.1-8.9V12Z
                           M37.2 0h2.1v7.1c0 2.1.8 3.1 2.3 3.1s2.3-1 2.3-3.1V0H46v7c0 3.3-1.5 5-4.4 5s-4.4-1.7-4.4-5Z"/>
                </svg>
              </button>
              <button class="prev-key" aria-label="Previous">
                <svg viewBox="0 0 22 12" aria-hidden="true"><path d="M0 0h2.5v12H0zM12 0v12L2 6zm10 0v12L12 6z"/></svg>
              </button>
              <button class="next-key" aria-label="Next">
                <svg viewBox="0 0 22 12" aria-hidden="true"><path d="M19.5 0H22v12h-2.5zM0 0v12l10-6zm10 0v12l10-6z"/></svg>
              </button>
              <button class="play-key" aria-label="Play or pause indicator">
                <svg viewBox="0 0 28 12" aria-hidden="true"><path d="M0 0v12l12-6zm18 0h3v12h-3zm7 0h3v12h-3z"/></svg>
              </button>
              <button class="center-key" aria-label="Select"></button>
            </div>
          </> : <>
            {/* C152 front projection in mm, measured from M5_Hardware/Products/C152_StopWatch/Structures. */}
            <svg class="watch-face" viewBox="-26 -26 52 52" aria-hidden="true">
              {[-45,45].map(angle => (
                <g transform={`rotate(${angle})`}>
                  <path class={angle < 0 ? 'cap-a' : 'cap-b'} style={{color: angle < 0 ? '#ffd453' : '#689bf0'}}
                    fill="currentColor" stroke="color-mix(in srgb, currentColor 95%, black)"
                    stroke-width=".14" stroke-linejoin="round"
                    d="M-4.33 -25.72 L-3.6 -27.06 Q-3.33 -27.52 -2.835 -27.55
                       Q0 -27.85 2.835 -27.55 Q3.33 -27.52 3.6 -27.06 L4.33 -25.72 V-24 H-4.33Z"/>
                </g>
              ))}
              <g transform="rotate(-135)">
                <path class="cap-power" fill="#c23c28" d="M-4.27 -25.59 Q-4.16 -25.75 -3.95 -25.79 Q-2.38 -26.01 -.83 -26.1
                  C-.52 -26.1 -.47 -26.6 0 -26.6 S.52 -26.1 .83 -26.1 Q2.38 -26.01 3.95 -25.79 Q4.16 -25.75 4.27 -25.59 V-24 H-4.27Z"/>
              </g>
              <circle r="25.9" fill="#000" stroke="#343438" stroke-width=".2"/>
              <circle r="24.54" fill="none" stroke="#303034" stroke-width=".14"/>
            </svg>
            <button class="pusher pusher-a" data-key="1" aria-label="A · Lap or reset" aria-keyshortcuts="a"></button>
            <button class="pusher pusher-b" data-key="2" aria-label="B · Start or stop" aria-keyshortcuts="b"></button>
            <button class="pusher power" aria-label="Power · Press to reset or turn on, double press to turn off"
              aria-pressed="true"></button>
            <canvas width="466" height="466" tabIndex={0} data-drag=""
              aria-label="Stopwatch. B to start or stop. A to record a lap or reset."></canvas>
            <button class="watch-home" aria-keyshortcuts="Home" title="Return to the watch launcher">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
                stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
                <path d="m2.5 10.8 8.2-7.1q1.3-1.1 2.6 0l8.2 7.1M5 9.1v10q0 1.4 1.4 1.4h3.3v-6.6h4.6v6.6h3.3q1.4 0 1.4-1.4v-10"/>
              </svg>
              Home
            </button>
          </>}
          <div class="load-status" role="status">
            <img class="first-frame" alt="" src={poster} loading="lazy"/>
            <span>Loading…</span>
            <button hidden>Retry</button>
          </div>
        </div>
      </div>
    </Panel>
  )
}
