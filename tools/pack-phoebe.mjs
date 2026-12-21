// Repack Phoebe's uncompressed LVGL glyphs for MooncakeUI. LVGL packs
// nibbles continuously inside a glyph, BitmapFont starts each row on a byte.
import {readFileSync,writeFileSync} from 'node:fs'

function convert(size) {
  const source = readFileSync(process.argv[2]+'/ui_font_RajdhaniBold'+size+'.c','utf8')
  const data = source.match(/glyph_bitmap\[\] = \{([\s\S]*?)\};/)[1].match(/0x[\da-f]+/gi).map(Number)
  const line = Number(source.match(/\.line_height = (\d+)/)[1])
  const baseline = line - Number(source.match(/\.base_line = (\d+)/)[1])
  const records = [...source.matchAll(/\{\.bitmap_index = (\d+), \.adv_w = (\d+), \.box_w = (\d+), \.box_h = (\d+), \.ofs_x = (-?\d+), \.ofs_y = (-?\d+)\}/g)].slice(1)
  if (records.length !== 95 || !source.includes('.bpp = 4')) throw Error('Unexpected Rajdhani format')
  const bytes = [], glyphs = []
  for (const [i,record] of records.entries()) {
    const [start,advance,w,h,x,y] = record.slice(1).map(Number)
    const char = String.fromCharCode(32+i)
    if (!(size >= 36 ? /[0-9:/]/ : /[ 0-9A-Za-z%./:]/).test(char)) continue
    glyphs.push([32+i,w,h,x,-h-y,Math.round(advance/16),bytes.length])
    for (let row=0;row<h;row++) {
      for (let col=0;col<w;col++) {
        const p = row*w+col
        const nibble = (data[start+(p>>1)] >> (p%2 ? 0 : 4)) & 15
        if (col%2) bytes[bytes.length-1] |= nibble
        else bytes.push(nibble<<4)
      }
    }
  }
  return `constexpr uint8_t pixels${size}[] = {${bytes}};
constexpr Glyph glyphs${size}[] = {${glyphs.map(g=>'{'+g+'}')}};
constexpr BitmapFont font${size}{${line},${baseline},FontBpp::k4Bit,glyphs${size},${glyphs.length},pixels${size},sizeof(pixels${size})};`
}

writeFileSync(process.argv[3],[16,24,36,48].map(convert).join('\n')+'\n')
