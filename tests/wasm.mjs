import assert from 'node:assert/strict'
import factory from '../build/web/games.js'
const api = await factory()
assert.equal(api._Create(3,0), 0)
assert.equal(api._Paint(0,0,0,-1,0), 0)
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
  let steps = 0
  while (!api._Score(handle) && steps < 360) {
    api._Step(handle,1)
    steps++
  }
  assert.ok(api._Score(handle)>0)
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
  assert.ok(cells > 320 && cells < 770)
  paint(0,0,100)
  assert.notDeepEqual(frame(),empty)
  assert.notDeepEqual(frame(),before)
  paint(0,0,620)
  assert.deepEqual(frame(),before)
  api._Destroy(handle)
}
