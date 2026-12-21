// Extract the Open Sans alpha masks and advances from Monica's LVGL fonts.
// Run from the project root with a checkout of Forairaaaaa/Monica in .cache/monica.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { gzipSync } from 'node:zlib'
import pins from './upstreams.json' with {type:'json'}

const cwd = process.argv[2] ?? '.cache/monica'
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {cwd,encoding:'utf8'}).trim(), pins.monica)
const assets = cwd + '/Firmware/SourceCode/components/mooncake/src/builtin_apps/assets/'

// Leave four pixels either side for the italic overhangs.
function font(name, chars) {
  const source = readFileSync(assets + 'fonts/fonts/ui_font_OpenSansMedium' + name + '.c','utf8')
  const bitmap = source.split('glyph_bitmap[] = {')[1].split('};')[0].match(/0x[\da-f]+/gi).map(Number)
  const metrics = source.match(/{\.bitmap_index[^}]+}/g)
  const line = Number(source.match(/\.line_height = (\d+)/)[1])
  const baseline = line - Number(source.match(/\.base_line = (\d+)/)[1])
  const glyphs = []
  for (const ch of new Set(chars)) {
    const entry = metrics[ch.charCodeAt(0) - 32 + 1]
    const [index, adv, w, h, left, bottom] = entry.match(/-?\d+/g).map(Number)
    const advance = (adv + 8) >> 4
    const top = baseline - bottom - h
    assert(left >= -4 && left + w <= advance + 4 && top >= 0 && top + h <= line)
    const stride = advance + 8
    const pixels = Array(stride * line).fill(0)
    for (let y = 0; y < h; ++y) {
      for (let x = 0; x < w; ++x) {
        pixels[(top + y) * stride + 4 + left + x] = bitmap[index + y * w + x]
      }
    }
    glyphs.push([ch, advance, pixels])
  }
  return {line, glyphs}
}

const clock = font('96', '0123456789:')
const info = font('Italic24', '0123456789~/ SunMonTuesWedThurFriSat. steps')
writeFileSync('devices/monica/fonts.json.gz', gzipSync(JSON.stringify([clock, info]), {level:9}))
