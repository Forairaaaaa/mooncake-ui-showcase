/** @jsxImportSource preact */
import { demos } from '../catalog.ts'

export function Tab5({ src }: { src: string }) {
  return (
    <div class="device-anchor" data-layer="panel">
      <div class="device" data-src={src} data-label={demos.tab5.label}>
        <div class="shadow" aria-hidden="true"></div>
        <div class="tablet">
          {/* M5Stack platforms/web/index.html, Tab5 front panel in millimetres. */}
          <svg viewBox="0 0 128 80" aria-hidden="true">
            <rect width="128" height="80" rx="4.35" fill="var(--rim)"/>
            <rect x=".15" y=".15" width="127.7" height="79.7" rx="4.2" fill="var(--shell)"/>
            <rect x="1.18" y="1.18" width="125.64" height="77.64" rx="3.17" fill="#2c2c30"/>
            <rect x="8.55" y="8.7" width="110.9" height="62.6" rx=".35" fill="#202023"/>
            <g fill="#212125">
              <circle cx="23.5" cy="3.55" r=".52"/>
              <circle cx="57.5" cy="3.55" r=".52"/>
              <circle cx="123.55" cy="40" r="1.65"/>
            </g>
            <circle cx="123.55" cy="40" r=".94" fill="#1b1b1f"/>
            <circle cx="123.33" cy="39.8" r=".36" fill="#313136"/>
          </svg>
          <div class="lcd">
            <div class="screen-status" role="status">
              <span>Loading Tab5…</span>
              <button hidden>Retry</button>
              <a href={demos.tab5.url} hidden>Open original demo ↗</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
