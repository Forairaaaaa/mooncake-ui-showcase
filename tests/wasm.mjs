import assert from 'node:assert/strict'
import factory from '../build/web/games.js'
import watchFactory from '../build/devices/stopwatch.js'
const api = await factory()
assert.equal(api._Create(3,0), 0)
assert.equal(api._Paint(0,0,0,-1,0), 0)
// Two quick right turns on the cover should read the queued heading,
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
