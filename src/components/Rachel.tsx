/** @jsxImportSource preact */

// Rachel v201.step in the v2023.11.1 release. Front projection in mm.
// The upper left of the case bounds is (-16.38913, 2.75882) in the XY plane.
const width = 59.63496, height = 37.38686
const outline = `M16.41428 0H43.22068
  A4 4 0 0 1 44.57116 .23487L56.06029 4.35581A4 4 0 0 1 57.50122 5.25598
  L58.42638 6.15739A4 4 0 0 1 59.63496 9.02235V31.18446
  A4.5 4.5 0 0 1 58.2749 34.40793L56.52721 36.11033A4.5 4.5 0 0 1 53.38727 37.38686
  H41.47221A10 10 0 0 1 39.02296 37.08228L37.80802 36.77536A10 10 0 0 0 35.35877 36.47078
  H24.2762A10 10 0 0 0 21.82695 36.77536L20.612 37.08228A10 10 0 0 1 18.16275 37.38686
  H6.24769A4.5 4.5 0 0 1 3.10775 36.11033L1.36006 34.40793A4.5 4.5 0 0 1 0 31.18446
  V9.02235A4 4 0 0 1 1.20859 6.15739L2.13374 5.25598A4 4 0 0 1 3.57468 4.35581
  L15.0638 .23487A4 4 0 0 1 16.41428 0Z`

// The shoulder is 1.5 mm wide at the top. The lower bevel widens over each grip.
const face = `M16.414 1.5H43.221Q43.65 1.5 44.065 1.647L55.554 5.768
  Q56.065 5.95 56.454 6.33L57.38 7.232A2.5 2.5 0 0 1 58.135 9.022V26.807
  Q58.135 27.69 57.764 28.343L56.7 30.212Q56.401 30.737 55.849 31.083
  L51.877 33.466Q51.4 33.76 50.822 33.801L41.299 34.509H18.336L8.813 33.801
  Q8.236 33.76 7.758 33.466L3.786 31.083Q3.234 30.737 2.935 30.212
  L1.871 28.343Q1.5 27.69 1.5 26.807V9.022A2.5 2.5 0 0 1 2.255 7.232
  L3.181 6.33Q3.57 5.95 4.081 5.768L15.57 1.647Q15.985 1.5 16.414 1.5Z`

function Case() {
  return (
    <svg viewBox={`0 0 ${width} ${height}`} aria-hidden="true">
      <path d={outline} fill="#fdfcfa" stroke="color-mix(in srgb, var(--tint) 25%, #e9e9e9)" stroke-width=".08"/>
      {/* Ease the seam out from the centre so it clears the A button. */}
      <path d={face} transform="translate(-.6 -.37) scale(1.02)"
        fill="none" stroke="color-mix(in srgb, var(--tint) 25%, #e6e6e6)" stroke-width=".06"/>
      <rect x="16.08913" y="3.00882" width="27.5" height="27.5" rx="2.5"
        fill="#fcfbf9" stroke="color-mix(in srgb, var(--tint) 25%, #eee)" stroke-width=".06"/>
      <rect x="18.08913" y="5.00882" width="23.5" height="23.5" rx=".5"
        fill="#303034" stroke="#303034" stroke-width=".34"/>
      <path d="M48.817 25.927l3.864 -1.035M48.817 27.927l3.864 -1.035M48.817 29.927l3.864 -1.035"
        stroke="color-mix(in srgb, var(--tint) 25%, #777)" stroke-width=".72" stroke-linecap="round"/>
    </svg>
  )
}

// The transparent margin of each viewBox extends the hit area around its cap.
function key(x:number, y:number, span:number) {
  return {left: x/width*100+'%', top: y/height*100+'%', width: span/width*100+'%'}
}
const faceKeys = [
  ['top',52.3556,8.55003,-1,'Previous'],
  ['left',48.34239,12.69024,1,'Next'],
  ['right',56.34341,12.69024,0,'A · Open'],
  ['bottom',52.3302,16.72885,2,'B · Back'],
] as const
const smallKeys = [
  ['start',8.51512,25.44107,0,'Start · Open'],
  ['select',10.41512,29.84107,2,'Select · Back'],
] as const

export function Rachel() {
  return (
    <>
      <Case/>
      <canvas width="240" height="240" tabIndex={0} data-drag=""
        aria-label="Rachel. Use the arrow keys to move, Enter to open and Escape to go back."/>
      <div class="rachel-controls" inert role="group" aria-label="Handheld controls">
        <button class="stick" style={key(7.19422,12.61395,12)} data-drag="" aria-label="Joystick · Move or press to open">
          <svg viewBox="-6 -6 12 12" aria-hidden="true">
            <circle r="5"/>
          </svg>
        </button>
        {faceKeys.map(([name,x,y,action,label]) => (
          <button class={name} style={key(x,y,5.6)} data-action={action} aria-label={label}>
            <svg viewBox="-2.8 -2.8 5.6 5.6" aria-hidden="true">
              <circle r="1.88"/>
            </svg>
          </button>
        ))}
        {smallKeys.map(([name,x,y,action,label]) => (
          <button class={'small-key '+name} style={key(x,y,8)} data-action={action} aria-label={label}>
            <svg viewBox="-4 -2 8 4" aria-hidden="true">
              <rect x="-2.68" y="-1.18" width="5.36" height="2.36" rx="1.18"/>
            </svg>
          </button>
        ))}
      </div>
    </>
  )
}
