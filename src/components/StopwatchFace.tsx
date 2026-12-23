/** @jsxImportSource preact */

// C152 front projection in mm, measured from M5_Hardware/Products/C152_StopWatch/Structures.
export function StopwatchFace({outline = false}: {outline?: boolean}) {
  return (
    <svg class={outline ? 'stopwatch-outline' : 'watch-face'} viewBox="-26 -26 52 52" aria-hidden="true">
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
      {outline && <>
        <circle r="22.225"/>
        <g class="screen-sketch" stroke-width=".32">
          {Array.from({length:12}, (_,i) => (
            <line transform={`rotate(${i * 30})`} y1="-20.4" y2={i % 3 ? -18.8 : -17.7}/>
          ))}
          <path d="M-8.5 -5.8 0 0 12.6 -9.1" stroke-width=".62"/>
          <path d="M-1.4 -2.5 8.7 15.1" stroke-width=".23"/>
          <circle r=".85" fill="white"/>
        </g>
      </>}
    </svg>
  )
}
