/** @jsxImportSource preact */

// A1238 in mm. Wheel and key positions measured on Apple's silver 160 GB front view.
const marks = {
  menu: {width:46, path:`M0 12 .8 0h2.6l2.9 8.7L9.2 0h2.6l.8 12h-2l-.5-9.1-3 8.9H5.5l-3-8.9L2 12Z
                           M15.5 0h7.1v1.8h-5v3.1h4.6v1.8h-4.6v3.5h5.2V12h-7.3Z
                           M25.4 12V0h2.3l5 8.8V0h2v12h-2.2l-5.1-8.9V12Z
                           M37.2 0h2.1v7.1c0 2.1.8 3.1 2.3 3.1s2.3-1 2.3-3.1V0H46v7c0 3.3-1.5 5-4.4 5s-4.4-1.7-4.4-5Z`},
  prev: {width:22, path:'M0 0h2.5v12H0zM12 0v12L2 6zm10 0v12L12 6z'},
  next: {width:22, path:'M19.5 0H22v12h-2.5zM0 0v12l10-6zm10 0v12l10-6z'},
  play: {width:28, path:'M0 0v12l12-6zm18 0h3v12h-3zm7 0h3v12h-3z'},
}

interface MarkProps {
  name: keyof typeof marks
  x?: number
  y?: number
  size?: number
}

// Buttons centre their own artwork. The printed plate positions it on the wheel.
export function WheelMark({name, x = 0, y = 0, size}: MarkProps) {
  const {width,path} = marks[name]
  const height = size && size * 12 / width
  return (
    <svg viewBox={`0 0 ${width} 12`} aria-hidden="true" width={size} height={height}
      x={size && x - size/2} y={height && y - height/2}>
      <path d={path}/>
    </svg>
  )
}

export function PlayerFace({outline = false}: {outline?: boolean}) {
  return (
    <svg class={outline ? 'ipod-outline' : 'player-face'} viewBox="0 0 61.8 103.5" aria-hidden="true">
      <rect x=".05" y=".05" width="61.7" height="103.4" rx="6.35" fill="#dadbdd" stroke="#bcbec1" stroke-width=".1"/>
      <rect x="4.65" y="4.55" width="52.5" height="39.8" rx="1.1" fill="#303034"/>
      <rect x="5.32" y="5.22" width="51.16" height="38.46" rx=".43" fill="#202023"/>
      {outline && <g class="screen-sketch" transform="translate(30.9 5.22)" stroke-width=".45">
        <path d="M-10.2 6.4H10.2V26.8H-10.2Z"/>
        {[-1,1].map(side => (
          <g transform={`scale(${side} 1)`}>
            <path d="M10.2 10.1 17.1 6.2V27.3L10.2 25.5M17.1 8.8 21.8 6.4V27L17.1 25.7"/>
            <path opacity=".5" d="M10.2 27.8v2.4M17.1 28.3v3.6M21.8 28v2.4"/>
          </g>
        ))}
        <path d="M-11 31.7H11M-5.4 34.5H5.4"/>
      </g>}
      {/* Keep both clearances concentric, even at fractional CSS sizes. */}
      <g transform="translate(30.9 73.15)">
        <circle r="19.23" fill="#bfc1c4"/>
        <circle r="19.1" fill="#f8fafb"/>
        <circle r="7.12" fill="#c2c4c7"/>
        <circle class="select-cap" r="7" fill="#e0e1e3"/>
        {outline && <>
          <WheelMark name="menu" x={0} y={-15.85} size={8.8}/>
          <WheelMark name="prev" x={-14.9} y={0} size={4.3}/>
          <WheelMark name="next" x={14.9} y={0} size={4.3}/>
          <WheelMark name="play" x={0} y={15.85} size={5.35}/>
        </>}
      </g>
    </svg>
  )
}
