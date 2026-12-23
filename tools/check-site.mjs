import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import pins from './upstreams.json' with { type: 'json' }

const base = '/mooncake-ui-showcase/'

export function checkSite(dir) {
  const file = name => {
    const path = join(dir, name)
    if (!existsSync(path) || !statSync(path).isFile() || !statSync(path).size) {
      throw Error('Missing or empty asset ' + name)
    }
    return path
  }
  const html = readFileSync(file('index.html'), 'utf8')
  const staged = JSON.parse(readFileSync(file('notices/revisions.json'), 'utf8'))
  for (const [key, value] of Object.entries(pins)) {
    if (staged[key] !== value) throw Error('Revision mismatch for ' + key)
  }
  for (const name of ['lora','libre-baskerville','cormorant-garamond','montserrat','mooncake-ui','pretext',
                      'rachel','phoebe','stopwatch','stopwatch-fonts','showcase','emscripten','musl','libcxx','zlib','tab5','stb','pngdec','jpegdec','animatedgif','third-party']) {
    file('notices/' + name + '.txt')
  }
  if (staged.coverFlow?.interTight) file('notices/inter-tight.txt')
  for (const name of ['COPYING.txt','Open-Sans.txt','NOTICE.txt']) file('monica/' + name)
  const expected = JSON.parse(readFileSync('package.json','utf8')).dependencies.gsap
  if (staged.gsap !== expected || !readFileSync(file('notices/gsap.txt'),'utf8').includes(expected)) {
    throw Error('GSAP version or notice mismatch')
  }
  const games = 'demos/games-' + pins.moon + '/'
  const tab = 'demos/tab5-' + pins.tab5 + '/'
  const ipod = 'demos/ipod-' + pins.moon + '/mcui_example'
  const rachel = 'demos/rachel-' + pins.rachel + '/rachel'
  const monica = 'demos/monica-' + pins.monica + '/monica'
  const phoebe = 'demos/phoebe-' + pins.phoebe + '/phoebe'
  const watch = 'demos/stopwatch-' + pins.stopwatch + '/stopwatch'
  const modules = [games+'games',ipod,monica,rachel,phoebe,watch]
  if (modules.some(path => !html.includes(base + path + '.js')) || !html.includes(base + tab + 'index.html')) {
    throw Error('Wrong demo base or revision')
  }
  file(games+'games.js')
  const devices = [
    [ipod,'_player_init','_player_frame','_player_input'],
    [rachel,'_rachel_frame','_rachel_input','_rachel_hold','_rachel_label'],
    [monica,'_monica_frame'],
    [phoebe,'_phoebe_frame','_phoebe_input','_phoebe_hold','_phoebe_screen','_phoebe_label'],
    [watch,'_watch_frame','_watch_selection','_watch_page','_watch_brightness','_watch_badge_pixels'],
  ]
  for (const [path,...entries] of devices) {
    const loader = readFileSync(file(path+'.js'),'utf8')
    for (const name of [...entries,'_display_init','webgl2']) {
      if (!loader.includes(name)) throw Error('Missing ' + name + ' in ' + path)
    }
  }
  file(tab+'canon_in_d.mp3')
  const host = readFileSync(file(tab+'index.html'), 'utf8')
  for (const expected of ['<output>', 'status.hidden = true', 'Could not start', 'app.js', 'id="lcd-tab5"',
                          'app._web_frame', 'device.tab5Input']) {
    if (!host.includes(expected)) throw Error('Tab5 loader contract changed at ' + expected)
  }
  const module = readFileSync(file(tab+'app.js'), 'utf8')
  if (!module.includes('_web_frame') || !module.includes('webgl2')) {
    throw Error('Expected the WebGL Tab5 build')
  }
  for (const name of [...modules.map(path => path+'.wasm'),tab+'app.wasm']) {
    const binary = readFileSync(file(name))
    if (!WebAssembly.validate(binary)) throw Error('Invalid WASM binary ' + name)
    console.log(name, binary.length, 'bytes')
  }
  for (const [, url] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    if (/^(https:|data:|#)/.test(url)) continue
    if (!url.startsWith(base)) throw Error('Wrong project base for ' + url)
    const name = url.slice(base.length).split('#')[0]
    const asset = file(name.endsWith('/') ? name+'index.html' : name)
    if (name.endsWith('.css')) {
      for (const [, ref] of readFileSync(asset, 'utf8').matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
        if (ref.startsWith('data:image/png;base64,')) continue
        if (!ref.startsWith(base)) throw Error('Wrong CSS asset base for ' + ref)
        file(ref.slice(base.length))
      }
    }
  }
}
if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) checkSite('dist')
