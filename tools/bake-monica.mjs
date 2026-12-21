// Expand the offline captures into read-only WASM data. Each frame stores
// absolute cubic control points in 1/64 LCD pixels, with no raster frames.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'

const read = name => JSON.parse(gunzipSync(readFileSync(process.argv[2]+'/'+name+'.json.gz')))
const frames = read('wreath')
const starts = [0], paths = [], coords = []
let maxPoints = 0, maxPaths = 0
for (const frame of frames) {
  const start = coords.length
  for (const [r,g,b,width,close,xy] of frame) {
    assert.ok(xy.length%6 === 2 && xy.length <= 255*2)
    assert.ok(xy.every(p=>Number.isInteger(p) && p>=-32768 && p<=32767))
    paths.push([coords.length,r,g,b,width,xy.length/2,Number(close)])
    coords.push(...xy)
  }
  maxPaths = Math.max(frame.length,maxPaths)
  maxPoints = Math.max((coords.length-start)/2,maxPoints)
  starts.push(paths.length)
}
const masks = []
const fonts = read('fonts').map(({line,glyphs})=>{
  const table = Array.from({length:128},()=>[0,0])
  for (const [ch,advance,pixels] of glyphs) {
    assert.equal(pixels.length,(advance+8)*line)
    table[ch.charCodeAt(0)] = [masks.length,advance]
    masks.push(...pixels)
  }
  return '{'+line+',{'+table.map(g=>'{'+g+'}')+'}}'
})
writeFileSync(process.argv[3],`
constexpr int maxPoints = ${maxPoints}, maxPaths = ${maxPaths};
constexpr int frameStarts[] = {${starts}};
constexpr Outline outlines[] = {
${paths.map(p=>'{'+p+'}').join(',\n')}
};
constexpr int16_t coordinates[] = {${coords}};
constexpr uint8_t masks[] = {${masks}};
constexpr Lettering fonts[] = {${fonts}};
`)
