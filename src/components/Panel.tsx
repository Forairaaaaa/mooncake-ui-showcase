/** @jsxImportSource preact */
import type { ComponentChildren } from 'preact'

export function CrossFrame({outline = true, children}: {outline?: boolean, children?: ComponentChildren}) {
  return (
    <svg class="cross-frame" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <path d={(outline ? 'M0 0H100V100H0Z ' : '') + 'M0 0L100 100 M0 100L100 0'}
        fill="none" stroke="currentColor" vector-effect="non-scaling-stroke"/>
      {children}
    </svg>
  )
}

export function Panel({children}: {children: ComponentChildren}) {
  return (
    <div class="device-anchor" data-layer="panel">
      <div class="panel-placeholder" hidden aria-hidden="true">
        <CrossFrame/>
      </div>
      {children}
    </div>
  )
}
