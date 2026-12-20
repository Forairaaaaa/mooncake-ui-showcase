// Repack the original LVGL pixels without pulling the firmware into normal site builds.
// Run from the project root with a checkout of Forairaaaaa/Monica in .cache/monica.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import pins from './upstreams.json' with {type:'json'}

const cwd = process.argv[2] ?? '.cache/monica'
assert.equal(execFileSync('git', ['rev-parse', 'HEAD'], {cwd,encoding:'utf8'}).trim(), pins.monica)
const assets = cwd + '/Firmware/SourceCode/components/mooncake/src/builtin_apps/assets/'
const frameW = 366, frameH = 360, columns = 9, rows = 3
const width = columns * frameW, height = rows * frameH + 98
const pixels = Buffer.alloc(width * height * 4)
const offset = (x,y) => (y * width + x) * 4

// LV_COLOR_DEPTH=16, LV_COLOR_16_SWAP=0. The third byte is coverage.
for (let i = 0; i < rows * columns; ++i) {
  const source = readFileSync(assets + 'icon/anim/wf_spring_wreath/ui_img_anim_spring_wreath_' + i + '_png.c','utf8')
  const hex = source.split('[] = {')[1].split('};')[0].replace(/0x|[\s,]/g,'')
  const bytes = Buffer.from(hex, 'hex')
  assert.equal(bytes.length, frameW * frameH * 3)
  for (let y = 0; y < frameH; ++y) {
    let p = offset(i % columns * frameW, Math.floor(i / columns) * frameH + y)
    for (let x = 0; x < frameW; ++x) {
      const n = 3 * (y * frameW + x)
      const rgb = bytes.readUInt16LE(n)
      pixels[p++] = Math.round((rgb >> 11) * 255 / 31)
      pixels[p++] = Math.round(((rgb >> 5) & 63) * 255 / 63)
      pixels[p++] = Math.round((rgb & 31) * 255 / 31)
      pixels[p++] = bytes[n + 2]
    }
  }
}

// One extra strip holds both bitmap fonts, with four pixels either side for italic overhangs.
let column = 0
function font(name, chars) {
  const source = readFileSync(assets + 'fonts/fonts/ui_font_OpenSansMedium' + name + '.c','utf8')
  const bitmap = source.split('glyph_bitmap[] = {')[1].split('};')[0].match(/0x[\da-f]+/gi).map(Number)
  const metrics = source.match(/{\.bitmap_index[^}]+}/g)
  const line = Number(source.match(/\.line_height = (\d+)/)[1])
  const baseline = line - Number(source.match(/\.base_line = (\d+)/)[1])
  const glyphs = {}
  for (const ch of new Set(chars)) {
    const entry = metrics[ch.charCodeAt(0) - 32 + 1]
    const [index, adv, w, h, left, bottom] = entry.match(/-?\d+/g).map(Number)
    const advance = (adv + 8) >> 4
    const top = baseline - bottom - h
    assert(left >= -4 && left + w <= advance + 4 && top >= 0 && top + h <= line)
    for (let y = 0; y < h; ++y) {
      let p = offset(column + 4 + left, rows * frameH + top + y)
      for (let x = 0; x < w; ++x) {
        pixels[p++] = 0xef
        pixels[p++] = 0xf2
        pixels[p++] = 0xa5
        pixels[p++] = bitmap[index + y * w + x]
      }
    }
    glyphs[ch] = [column, advance]
    column += advance + 8
  }
  return {line, glyphs}
}

const clock = font('96', '0123456789:')
const info = font('Italic24', '0123456789~/ SunMonTuesWedThurFriSat. steps')
assert(column <= width)
// Use the same raw framebuffer encoder as render-screens.mjs.
execFileSync('python3', ['-c', [
  'from PIL import Image',
  'import sys',
  'sheet = Image.frombytes("RGBA", (int(sys.argv[1]), int(sys.argv[2])), sys.stdin.buffer.read())',
  'sheet.save("public/monica/spring-wreath.webp", lossless=True, method=6)',
].join('\n'), String(width), String(height)], {input:pixels})
writeFileSync('src/client/runtime/monica.json', JSON.stringify({frameW,frameH,columns,rows,clock,info}) + '\n')
