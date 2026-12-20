// Run with node tools/draw-cover-flow.mjs. The site ships just the SVG.
import {writeFileSync} from 'node:fs'

// One next-album input at rest in MooncakeUI 6f4fab74, l1_cover_flow/app.cc.
// Sampled from the incoming slot after every second 4 ms physics step.
// Each pair gives the remaining horizontal distance and yaw in radians.
const motion = [
  [93.7, 1.40788], [93.69, 1.40786], [93.639, 1.40775], [93.504, 1.40743],
  [93.242, 1.40675], [92.808, 1.4055], [92.165, 1.40345], [91.28, 1.40029],
  [90.13, 1.39572], [88.702, 1.3894], [86.994, 1.38101], [85.014, 1.37026],
  [82.777, 1.35693], [80.308, 1.34089], [77.637, 1.32209], [74.795, 1.30053],
  [71.819, 1.27631], [68.74, 1.24959], [65.594, 1.22054], [62.411, 1.18941],
  [59.22, 1.15644], [56.047, 1.1219], [52.913, 1.08606], [49.84, 1.04918],
  [46.842, 1.01152], [43.935, 0.97334], [41.128, 0.93486], [38.43, 0.8963],
  [35.847, 0.85786], [33.383, 0.81973], [31.041, 0.78206], [28.821, 0.74499],
  [26.723, 0.70866], [24.745, 0.67318], [22.886, 0.63862], [21.142, 0.60506],
  [19.509, 0.57257], [17.984, 0.54119], [16.561, 0.51096], [15.237, 0.4819],
  [14.006, 0.45403], [12.863, 0.42734], [11.805, 0.40184], [10.825, 0.37752],
  [9.919, 0.35436], [9.083, 0.33234], [8.311, 0.31143], [7.601, 0.29162],
  [6.947, 0.27285], [6.346, 0.25511], [5.793, 0.23836], [5.286, 0.22256],
  [4.821, 0.20768], [4.395, 0.19366], [4.005, 0.18049], [3.647, 0.16811],
  [3.321, 0.1565], [3.022, 0.14561], [2.749, 0.1354], [2.5, 0.12585],
  [2.273, 0.11692], [2.066, 0.10856], [1.877, 0.10076], [1.704, 0.09348],
  [1.548, 0.08669], [1.405, 0.08035], [1.275, 0.07446], [1.157, 0.06896],
  [1.049, 0.06385], [0.951, 0.0591], [0.863, 0.05468], [0.782, 0.05057],
  [0.709, 0.04676], [0.642, 0.04322], [0.582, 0.03993], [0.527, 0.03689],
]

// The same four sleeves every 200 ms, stored as [x, depth, yaw].
const frames = [
  [[-93.7, 56.896, -1.40788], [0, 0, 0], [93.7, 56.896, 1.40788], [127.596, 59.946, 1.46502]],
  [[-114.633, 58.891, -1.44511], [-57.627, 21.907, -0.67769], [43.935, 32.721, 0.97334], [110.709, 58.848, 1.45894]],
  [[-125.998, 59.809, -1.46243], [-90.017, 50.812, -1.28843], [5.793, 5.02, 0.23836], [96.454, 57.896, 1.42849]],
  [[-127.452, 59.931, -1.46474], [-93.4, 56.145, -1.39338], [0.527, 0.538, 0.03689], [93.972, 57.105, 1.41192]],
]

const sleeve = '#6a8195'
const slide = '#466580'
const turn = '#725e50'
const timeX = ms => 76 + ms * .82
const round = value => +value.toFixed(2)

// Project the corners of the 128 × 128 sleeve using the demo's camera.
function scene(poses, index) {
  const covers = poses.map(([x, depth, yaw], i) => {
    function project(u, v) {
      const scale = .46 * 236 / (236 + depth - u * Math.sin(yaw))
      return [round(scale * (x + u * Math.cos(yaw))), round(scale * (v - 16))]
    }
    const quad = [project(-64,-64), project(64,-64), project(64,64), project(-64,64)]
    const paint = i === 2 ? `fill="${sleeve}"` : 'fill="#dfe0e2" stroke="#a9adb1" stroke-width="1.25"'
    return {depth, shape: `<polygon points="${quad.join(' ')}" ${paint}/>`}
  })
  const time = index * 200
  const focus = time === 200
  return `  <g transform="translate(${timeX(time)} 0)">
    <g transform="translate(0 49)">
      ${covers.sort((a,b) => b.depth - a.depth).map(c => c.shape).join('\n      ')}
    </g>
    <path d="M0 88V246" stroke="${focus ? '#979da3' : '#cdced0'}" stroke-dasharray="3 6" stroke-width="1.25"/>
    <text y="279"${focus ? ' font-weight="600" fill="#3d4147"' : ''}>${time} ms</text>
  </g>`
}

function curve(axis, color) {
  const points = motion.map((row, i) => {
    const remaining = row[axis] / motion[0][axis]
    return [round(timeX(i * 8)), round(102 + remaining * 140)]
  })
  const [x, y] = points[200 / 8]
  return `  <polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="3"${axis === 1 ? ' stroke-dasharray="7 6"' : ''}/>
  <circle cx="${x}" cy="${y}" r="6" fill="${color}" stroke="#ececec" stroke-width="2"/>`
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="292" viewBox="0 0 640 292"
  font-family="-apple-system, BlinkMacSystemFont, Helvetica Neue, Arial, sans-serif" font-size="22"
  text-anchor="middle" fill="#575c63" stroke-linejoin="round" stroke-linecap="round">
  <title>One step in Cover Flow</title>
  <desc>The blue sleeve moves from the right to the centre. At 200 milliseconds it has completed 53% of its slide and 31% of its turn.</desc>
  <!-- Drawn by tools/draw-cover-flow.mjs from the MooncakeUI player. -->
  <path d="M76 102H568M76 172H568M76 242H568" stroke="#c9cbce" stroke-width="1.25"/>
  <g text-anchor="end">
    <text x="64" y="110">100%</text>
    <text x="64" y="180">50%</text>
    <text x="64" y="250">0%</text>
  </g>
${frames.map(scene).join('\n')}
${curve(0, slide)}
${curve(1, turn)}
  <g font-family="Georgia, serif" font-size="26" font-style="italic">
    <text x="214" y="144" text-anchor="end" fill="${slide}">Slide</text>
    <path d="M220 144L233 160" stroke="${slide}" stroke-width="1.5"/>
    <text x="289" y="222" text-anchor="start" fill="${turn}">Turn</text>
    <path d="M251 203L281 214" stroke="${turn}" stroke-width="1.5"/>
  </g>
</svg>
`
writeFileSync(new URL('../src/stories/ipod/timing.svg', import.meta.url), svg)
