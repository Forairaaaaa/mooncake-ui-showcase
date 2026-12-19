import assert from 'node:assert/strict'
import factory from '../build/web/games.js'
const api = await factory()
assert.equal(api._Status(0), -1)
assert.equal(api._Paint(0), 0)
for (let i = 0; i < 10; i++) {
  const handle = api._Create()
  assert.ok(handle)
  assert.equal(api._Length(handle), 360*360*4)
  const pixels = api._Paint(handle)
  assert.ok(pixels)
  const before = api.HEAPU8.slice(pixels, pixels + api._Length(handle))
  assert.equal(api._Paint(handle),0)
  api._Input(handle, 3, 1)
  for (let j=0; j<8; j++) api._Step(handle)
  assert.ok(api._Paint(handle))
  assert.notDeepEqual(before, api.HEAPU8.slice(pixels,pixels + before.length))
  api._Select(handle, 1)
  assert.ok(api._Paint(handle))
  assert.equal(api._Status(handle),0)
  api._Destroy(handle)
}
