import assert from 'node:assert/strict'
import factory from '../build/web/games.js'
import rachelFactory from '../build/devices/rachel.js'
import monicaFactory from '../build/devices/monica.js'
import phoebeFactory from '../build/devices/phoebe.js'
import watchFactory from '../build/devices/stopwatch.js'
const api = await factory()
assert.equal(api._Create(4,0), 0)
// The same cover handle alternates between the two surface sizes.
const flight = api._Create(3,1)
for (const [kind,w,h] of [[3,736,160],[1,360,360],[3,736,160],[0,360,360]]) {
  api._Restart(flight,kind,37)
  assert.equal(api._Width(flight),w)
  assert.equal(api._Length(flight),w*h*4)
  const ptr = api._Paint(flight,0,0,-1,0)
  assert.ok(ptr)
  const pixel = (x,y) => [...api.HEAPU8.slice(ptr+4*(w*y+x),ptr+4*(w*y+x+1))]
  assert.equal(pixel(0,0)[3],0)
  if (kind !== 3) continue
  const silhouette = (x,y) => [-2,-1,0,1,2].map(row =>
    [-2,-1,0,1,2,3].map(col => pixel(x+10*col,y+10*row)[3] ? '#' : '.').join(''))
  assert.deepEqual(silhouette(104,80),['......','..#...','..##..','..#...','......'])
  assert.deepEqual(silhouette(402,71),['......','..#...','.##...','..#...','......'])
  assert.deepEqual(pixel(164,80),[245,110,110,255])
  assert.deepEqual(pixel(444,44),[65,65,65,255])
  for(let i=0;i<25;i++) api._Step(flight,0,1)
  assert.ok(api._Paint(flight,0,0,-1,0))
  assert.deepEqual(pixel(104,30),[65,65,65,255])
  assert.equal(api._Score(flight),10)
}
api._Destroy(flight)
assert.equal(api._Paint(0,0,0,-1,0), 0)
// Two quick right turns in Trail should read the queued heading,
// even before Trail has advanced a cell.
const trail = api._Create(0,1)
api._Restart(trail,0,123456789)
const heading = api._TrailHeading(trail)
for (let i=1; i<=2; i++) {
  api._Input(trail,(api._TrailHeading(trail)+1)%4)
  assert.equal(api._TrailHeading(trail),(heading+i)%4)
}
for (let i=0; i<16; i++) api._Step(trail,0,0)
assert.equal(api._TrailHeading(trail),(heading+2)%4)
api._Destroy(trail)

const papers = [[0xe8,0xe2,0xfc,255], [0xe8,0xf0,0xff,255], [0xdf,0xf5,0xe8,255]]
for (const [face,paper] of papers.entries()) {
  const handle = api._Create(face,0)
  assert.ok(handle)
  const seed = 123456789
  api._Restart(handle,face,seed)
  assert.equal(api._Length(handle), 360*360*4)
  const paint = (pop=0,dim=0,intro=-1,burst=0) => api._Paint(handle,pop,dim,intro,burst)
  const pixels = paint()
  assert.ok(pixels)
  const frame = () => api.HEAPU8.slice(pixels, pixels + api._Length(handle))
  const before = frame()
  assert.deepEqual([...before.subarray(0,4)],paper)
  assert.equal(paint(),0)
  paint(1)
  assert.notDeepEqual(frame(),before)
  paint()
  assert.deepEqual(frame(),before)
  api._Step(handle,1)
  assert.ok(paint())
  assert.notDeepEqual(frame(),before)
  // Each game draws a transient burst at the first scoring event.
  let steps = 1
  while (!api._Score(handle) && steps < 360) {
    api._Step(handle,1)
    steps++
  }
  assert.ok(api._Score(handle)>0)
  if (face===1) {
    assert.equal(steps,5)
    assert.equal(api._Score(handle),10)
  }
  paint()
  const scored = frame()
  assert.ok(paint(0,0,-1,.3))
  const burst = frame()
  let marks = 0
  for (let i=0; i<burst.length; i+=4) {
    if (burst[i+1] < scored[i+1] - 50) marks++
  }
  assert.ok(marks > 40 && marks < 300)
  assert.ok(paint())
  assert.deepEqual(frame(),scored)
  for (; steps<360; steps++) api._Step(handle,1)
  assert.ok(api._Score(handle)>0)
  assert.ok(paint())
  assert.notDeepEqual(frame(),before)
  api._Restart(handle,face,seed)
  api._Input(handle,face ? 2 : 3)
  for (let j=0; j<15000 && !api._Ended(handle); j++) api._Step(handle,0)
  assert.ok(api._Ended(handle))
  paint()
  const lost = frame()
  assert.ok(paint(0,1))
  assert.notDeepEqual(frame(),lost)
  api._Restart(handle,face,seed)
  assert.equal(api._Ended(handle),0)
  paint()
  assert.deepEqual(frame(),before)
  api._Restart(handle,face,987654321)
  paint()
  assert.notDeepEqual(frame(),before)
  api._Restart(handle,(face+1)%papers.length,seed)
  paint()
  assert.notDeepEqual(frame(),before)
  api._Restart(handle,face,seed)
  paint(0,0,0)
  const empty = frame()
  assert.deepEqual([...empty.subarray(0,4)],paper)
  // At 60 ms the whole starting shape is visible, with no second group yet.
  paint(0,0,60)
  const opening = frame()
  let cells = 0
  for (let i=0; i<opening.length; i+=4) {
    if (opening[i] < 160) cells++
    assert.ok(opening[i+1] > 100)
  }
  // The Stack base now spans two rows. Only those grounded cells have entered.
  if (face===1) {
    let base = 0
    for (let y=18; y<20; y++) for (let x=0; x<14; x++) {
      if (before[4*((28+16*y)*360+31+16*x)]===0x62) base++
    }
    assert.ok(cells > base*100 && cells < base*130)
  } else assert.ok(cells > 320 && cells < 770)
  paint(0,0,100)
  assert.notDeepEqual(frame(),empty)
  assert.notDeepEqual(frame(),before)
  paint(0,0,620)
  assert.deepEqual(frame(),before)
  api._Destroy(handle)
}

// Sample the LCD at the integer positions from Rachel's smooth_menu/lv_anim.
const rachel = await rachelFactory()
assert.equal(rachel._display_init(240,240,0),0)
function rachelFrame(dt=16) {
  const state = rachel._rachel_frame(dt,12*60, false)
  assert.ok(rachel._display_draws() >= 0)
  return state
}
const shade = (x,y) => rachel.HEAPU8[rachel._display_pixels()+4*(y*240+x)]
assert.equal(rachelFrame(0),2)
assert.ok(shade(40,0)<60 && shade(120,210)<60)
assert.equal(rachelFrame(300),2)
assert.ok(shade(120,173)<60 && shade(120,174)>220) // bottom panel, 240 → 158
rachelFrame(700)
assert.ok(shade(40,0)<60 && shade(120,158)>220)
rachelFrame(300) // the clock starts a second after the panel
assert.ok(shade(40,18)>220 && shade(40,19)<60)
assert.equal(rachelFrame(301),1)
assert.equal(rachelFrame(),0)
// The icon on either side is 78 pixels away and 26 pixels lower.
for (const [x,top] of [[42,73],[120,47],[198,73]]) {
  assert.ok(shade(x,top-1)<60 && shade(x,top)>220)
}
rachel._rachel_input(-1)
assert.equal(rachelFrame(80),2)
// The selector has moved from x=94 to x=52, leaving 36 px to Settings.
assert.ok(shade(84,58)<60 && shade(84,59)>220)
assert.ok(shade(162,60)<60 && shade(162,61)>220)
rachelFrame(300)
assert.ok(shade(42,73)<60 && shade(120,47)>220)
rachel._rachel_input(0)
rachelFrame(90) // the expanding square is 195 px across
assert.ok(shade(22,78)<60 && shade(23,78)>220)
rachelFrame(270)
assert.ok(shade(35,41)<60) // the list has only just started to open
rachelFrame(410)
assert.ok(shade(35,41)>180 && shade(35,70)<60)
rachel._rachel_input(1)
rachelFrame(50)
assert.ok(shade(24,61)<60 && shade(24,62)>180)
rachelFrame(50)
assert.ok(shade(35,41)<60 && shade(35,70)>180)
// Height and position have settled. Width still overshoots 84 and returns.
assert.ok(shade(90,70)<60)
rachelFrame(200)
assert.ok(shade(93,70)>180)
assert.equal(rachelFrame(110),1)
assert.ok(shade(93,70)<60)
rachel._rachel_hold(true)
rachelFrame(410)
assert.ok(shade(24,70)<60 && shade(24,71)>180 && shade(100,72)>180)
rachel._rachel_input(0)
rachelFrame(100)
assert.ok(shade(24,68)>180)
rachelFrame(310)
rachelFrame(410)
assert.ok(shade(180,41)>180) // Display → Brightness
// A short tap squeezes the highlight from 24 px to 18 px and releases
// in place. Holding A reaches the same pose without leaving the list.
const brightness = rachel._rachel_label()
rachel._rachel_tap(60,50)
assert.equal(rachelFrame(100),2)
assert.ok(shade(24,41)<60 && shade(24,42)>180)
assert.equal(rachelFrame(410),1)
assert.equal(rachel._rachel_label(),brightness)
assert.ok(shade(24,39)>180)
rachel._rachel_hold(true)
assert.equal(rachelFrame(410),1)
assert.ok(shade(24,41)<60 && shade(24,42)>180)
rachel._rachel_input(0)
assert.equal(rachelFrame(410),1)
assert.equal(rachel._rachel_label(),brightness)
assert.equal(rachelFrame(),0)
rachel._rachel_input(2)
rachelFrame(410)
rachel._rachel_input(2)
rachelFrame(90)
assert.ok(shade(26,78)<60 && shade(27,78)>220) // closing, 320 → 62
assert.equal(rachelFrame(270),1)
assert.ok(shade(120,47)>220 && shade(42,73)<60)

// The camera stays put through hour 6. Only the next row crosses the LCD edge.
for (const action of [0,1,1,1,0,0,1,1,1,1,1,1]) {
  rachel._rachel_input(action)
  assert.equal(rachel._rachel_frame(0,720,true),1)
}
assert.ok(shade(16,212)<60 && shade(16,213)>180)
rachel._rachel_input(1)
rachelFrame(100)
assert.ok(shade(16,228)<60 && shade(16,229)>180)
rachelFrame(310)
assert.ok(shade(16,215)<60 && shade(16,216)>180)
rachel._display_stop()

// Sample the ball just beyond the right edge of the two widget outlines.
// At 60% of Phoebe's 300 ms easeOutBack, the 80 px hop overshoots by 7 px.
const monica = await monicaFactory()
assert.equal(monica._display_init(368,448,0),0)
const clockPixels = monica._display_pixels()
let previous
for (let frame=0; frame<=60; ++frame) {
  monica._monica_frame(frame,12*60,12,31,4)
  assert.ok(monica._display_draws() >= 0)
  const pixels = monica.HEAPU8.subarray(clockPixels,clockPixels+368*448*4)
  if (previous) assert.ok(!previous.equals(pixels), 'Duplicate bloom frame ' + frame)
  previous = Buffer.from(pixels)
}
monica._display_stop()

const phoebe = await phoebeFactory()
assert.equal(phoebe._display_init(144,168,0),0)
function phoebeFrame(dt, seconds = 34567, reduced = false) {
  const state = phoebe._phoebe_frame(dt,2024,10,26,6,seconds,reduced)
  assert.ok(phoebe._display_draws() >= 0)
  return state
}
const mono = (x,y) => phoebe.HEAPU8[phoebe._display_pixels()+4*(144*y+x)]
function ballRows() {
  const rows = []
  for (let y=0;y<168;y++) if (mono(136,y)<100) rows.push(y)
  return [rows[0],rows.at(-1)]
}
assert.equal(phoebeFrame(0),1)
assert.equal(phoebeFrame(10),0)
assert.equal(phoebeFrame(990,34568),1)
assert.ok(mono(8,155)>200 && mono(40,75)<40)
phoebe._phoebe_input(1)
assert.equal(phoebeFrame(1001),1)
assert.deepEqual(ballRows(),[undefined,undefined])
phoebe._phoebe_input(0)
phoebeFrame(1001)
assert.deepEqual(ballRows(),[68,79])
phoebe._phoebe_input(1)
assert.equal(phoebeFrame(50),2)
assert.deepEqual(ballRows(),[117,128])
phoebeFrame(130)
assert.deepEqual(ballRows(),[155,166])
assert.equal(phoebeFrame(121),1)
assert.deepEqual(ballRows(),[148,159])
phoebe._phoebe_hold(true)
phoebeFrame(401)
assert.deepEqual(ballRows(),[undefined,undefined])
phoebe._phoebe_hold(false)
phoebeFrame(601)
assert.deepEqual(ballRows(),[148,159])
phoebe._phoebe_input(-1)
assert.equal(phoebeFrame(0,34567,true),1)
assert.deepEqual(ballRows(),[68,79])
phoebe._display_stop()

// Walk the firmware's carousel in software, including the turn from the
// final icon to the first. A changing label alone is not a rendered app.
const watch = await watchFactory()
assert.equal(watch._display_init(466,466,0),0)
let now = 0
const step = (keys=0,down=0) => watch._watch_frame(now+=17,233,218,down,keys)
const settle = () => { for (let i=0; i<50; ++i) step() }
const image = () => {
  assert.ok(watch._display_draws() >= 0)
  const pixels = watch._display_pixels()
  const frame = watch.HEAPU8.slice(pixels,pixels + 466*466*4)
  assert.ok(frame.some((value,i) => i%4!==3 && value>100))
  return frame
}
assert.equal(step(),1)
assert.equal(watch._watch_page(),3)
const dial = image()
// Hovering the watch during a simulated A press cancels its release.
step(8)
settle()
step(1)
step(32)
settle()
assert.equal(watch._watch_selection(),3)
step(1)
step()
settle()
assert.equal(watch._watch_selection(),2)
step(2)
step()
settle()
for (const id of [3,4,5,6,7,8,1,2]) {
  step(8)
  assert.equal(watch._watch_page(),0)
  if (id !== 3) { step(2); step() }
  settle()
  assert.equal(watch._watch_selection(),id)
  const icon = image()
  assert.notDeepEqual(icon,dial)
  step(0,1)
  step()
  settle()
  assert.equal(watch._watch_page(),id)
  assert.notDeepEqual(image(),icon)
}
step(4)
assert.equal(watch._watch_page(),3)
settle()
assert.equal(step(),0)
watch._display_stop()
