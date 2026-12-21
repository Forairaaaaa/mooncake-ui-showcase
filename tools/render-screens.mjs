// Render cold-start LCDs with the same software backend as the live devices.
// The asset baker already supplies Pillow for encoding the raw framebuffer.
import {execFileSync} from 'node:child_process'
import player from '../build/devices/cover/mcui_example.js'
import rachel from '../build/devices/rachel.js'
import phoebe from '../build/devices/phoebe.js'
import watch from '../build/devices/stopwatch.js'

async function render(create, name, width, height, draw) {
  const api = await create()
  if (api._display_init(width, height, 0) !== 0 || !draw(api) || api._display_draws() < 0) {
    throw Error('Unable to render the first frame of ' + name)
  }
  const start = api._display_pixels()
  const rgba = api.HEAPU8.slice(start, start + 4 * width * height)
  api._display_stop()
  // Leave the clock strip blank until the watch knows the reader's local time.
  if (create === watch) rgba.fill(0, 0, 4 * width * 44)
  execFileSync(process.argv[2], ['-c', [
    'from PIL import Image',
    'import sys',
    'screen = Image.frombytes("RGBA", (int(sys.argv[1]), int(sys.argv[2])), sys.stdin.buffer.read())',
    'screen.save(sys.argv[3], quality=92)',
  ].join('\n'), String(width), String(height), 'build/devices/' + name + '.webp'], {input:rgba})
}

await render(watch, 'stopwatch', 466, 466, api => api._watch_frame(0, 0, 0, 0, 0))
await render(rachel, 'rachel', 240, 240, api => api._rachel_frame(0, -1, true))
await render(phoebe, 'phoebe', 144, 168, api => api._phoebe_frame(0, 2024, 10, 26, 6, 17*3600+37*60, true))
await render(player, 'cover/mcui_example', 640, 480, api => {
  if (!api._player_init()) return false
  api._player_input(3, 6, 0) // Same initial menu key as bindPlayer.
  return api._player_frame(16)
})
