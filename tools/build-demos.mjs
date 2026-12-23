import { createHash } from 'node:crypto'
import { execFileSync, spawnSync } from 'node:child_process'
import { resolve } from 'node:path'
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import versions from './upstreams.json' with {type: 'json'}

function run(cwd, command, ...args) {
  execFileSync(command, args, {cwd, stdio:'inherit'})
}

function checkout(folder, repo, revision) {
  const path = resolve('.cache', folder)
  if (!existsSync(path + '/.git')) {
    mkdirSync(path, {recursive:true})
    run(path, 'git', 'init', '-q')
    run(path, 'git', 'remote', 'add', 'origin', 'https://github.com/' + repo + '.git')
  }
  const source = execFileSync('git', ['remote','get-url','origin'], {cwd:path, encoding:'utf8'}).trim()
  if (source !== 'https://github.com/' + repo + '.git') throw Error('Unexpected origin in ' + path)
  if (spawnSync('git', ['cat-file','-e',revision + '^{commit}'], {cwd:path}).status !== 0) {
    run(path, 'git', 'fetch', '--depth=1', 'origin', revision)
  }
  run(path, 'git', 'checkout', '--detach', revision)
  run(path, 'git', 'diff', '--exit-code', 'HEAD', '--')
  return path
}

const tab = checkout('tab5', 'm5stack/M5Tab5-UserDemo', versions.tab5)
const moon = checkout('moon', 'Forairaaaaa/mooncake-ui', versions.moon)
const rachel = checkout('rachel', 'Forairaaaaa/Rachel', versions.rachel)
const phoebe = checkout('phoebe', 'Forairaaaaa/Phoebe', versions.phoebe)
const smooth = checkout('phoebe-smooth', 'Forairaaaaa/smooth_ui_toolkit', versions.smooth)
const watch = checkout('stopwatch', 'm5stack/M5StopWatch-UserDemo', versions.stopwatch)
const sdk = tab + '/.cache/emsdk'
if (!process.argv.includes('--games-only')) {
  run(tab, 'python3', 'fetch_repos.py')
  // Only the site target builds the GLES renderer, popup shaders and LCD filter.
  run(tab, './platforms/web/build.sh')
}
const root = 'public/demos/'
const tabDir = root + 'tab5-' + versions.tab5
const site = tab + '/build/web/site'
const revision = createHash('sha256')
for (const file of ['app.js','app.wasm']) {
  const source = site + '/tab5/' + file
  revision.update(readFileSync(source))
  cpSync(source, tabDir + '/' + file)
}
cpSync(site + '/canon_in_d.mp3', tabDir + '/canon_in_d.mp3')
const host = readFileSync('tools/tab5.html', 'utf8')
  .replace('@revision@', revision.digest('hex').slice(0,16))
  .replace('@screen@', () => readFileSync(tab + '/platforms/web/screen.js', 'utf8'))
writeFileSync(tabDir + '/index.html', host)

// Apply the web-only display adapters to disposable copies. Keep pinned checkouts clean.
const ports = 'build/devices/ports'
const patches = ['devices/web.patch','devices/watch.patch']
const portKey = createHash('sha256').update(versions.moon).update(versions.stopwatch)
  .update(Buffer.concat(patches.map(patch => readFileSync(patch)))).digest('hex')
if (!existsSync(ports + '/revision.txt') || readFileSync(ports + '/revision.txt','utf8') !== portKey) {
  for (const name of ['app.cc','click_wheel.cc','prepare_assets.py']) {
    cpSync(moon + '/examples/apps/l1_cover_flow/' + name, ports + '/' + name)
  }
  for (const name of ['view.cpp','stopwatch_view.h']) {
    cpSync(watch + '/main/apps/app_stopwatch/view/' + name, ports + '/' + name)
  }
  cpSync(watch + '/main/apps', ports + '/apps', {
    recursive:true, filter: source => !source.endsWith('/app_fluidbox'),
  })
  cpSync(watch + '/simu/hal/hal_audio.cpp', ports + '/hal_audio.cpp')
  // Use the upstream desktop launcher's heap-backed strips instead of ESP SRAM.
  for (const name of ['view.cpp','view.h']) {
    cpSync(watch + '/simu/apps/app_launcher/view/' + name, ports + '/apps/app_launcher/view/' + name)
  }
  for (const patch of patches) run('.', 'git', 'apply', '--no-index', '--directory=' + ports, patch)
  writeFileSync(ports + '/revision.txt',portKey)
}

const em = sdk + '/upstream/emscripten'
if (JSON.parse(readFileSync(em + '/emscripten-version.txt','utf8')) !== versions.emsdk) {
  throw Error('Expected local Emscripten ' + versions.emsdk)
}
process.env.EM_CONFIG = sdk + '/.emscripten'
process.env.EM_CACHE = sdk + '/upstream/emscripten/cache'
run('.', 'bash', '-ec', [
  'source "$1/emsdk_env.sh"',
  'emcmake cmake -S games -B build/web -G Ninja -DCMAKE_BUILD_TYPE=Release',
  'cmake --build build/web',
  'python="${EMSDK_PYTHON:-python3}"',
  'export PYTHONPATH="$PWD/build/devices/python"',
  'if ! "$python" -c "import PIL" 2>/dev/null; then',
  '  "$python" -m pip install --disable-pip-version-check --no-cache-dir --only-binary=:all: --target "$PYTHONPATH" Pillow==11.3.0',
  'fi',
  'emcmake cmake -S devices -B build/devices -G Ninja -DCMAKE_BUILD_TYPE=Release -DMCUI_COVER_FLOW_PYTHON="$(command -v "$python")"',
  'cmake --build build/devices',
  'node tools/render-screens.mjs "$python"'
].join('\n'), 'build-showcase', sdk)
for (const ext of ['js','wasm']) {
  cpSync('build/devices/monica.' + ext, root + 'monica-' + versions.monica + '/monica.' + ext)
}
for (const ext of ['js','wasm','webp']) {
  cpSync('build/devices/cover/mcui_example.' + ext, root + 'ipod-' + versions.moon + '/mcui_example.' + ext)
  cpSync('build/devices/rachel.' + ext, root + 'rachel-' + versions.rachel + '/rachel.' + ext)
  cpSync('build/devices/phoebe.' + ext, root + 'phoebe-' + versions.phoebe + '/phoebe.' + ext)
  cpSync('build/devices/stopwatch.' + ext, root + 'stopwatch-' + versions.stopwatch + '/stopwatch.' + ext)
}
mkdirSync('public/notices', {recursive:true})
// Rachel wraps LVGL's MIT-licensed animation paths in utils/smooth_menu/lv_anim.
writeFileSync('public/notices/rachel.txt', [
  'Animation paths from LVGL v8.3.10, Copyright (c) 2021 LVGL Kft',
  'https://github.com/lvgl/lvgl/blob/v8.3.10/LICENCE.txt',
  '',
  readFileSync(rachel + '/LICENSE', 'utf8'),
].join('\n'))
writeFileSync('public/notices/phoebe.txt',[
  'Phoebe launcher and dial layout, adapted for MooncakeUI',
  readFileSync(phoebe + '/LICENSE','utf8'),
  'Smooth UI Toolkit v1.1.2',
  readFileSync(smooth + '/LICENSE','utf8'),
  'fpm (https://github.com/MikeLankamp/fpm)',
  readFileSync('devices/notices/fpm.txt','utf8'),
  'Rajdhani Bold, repacked from the Phoebe LVGL bitmaps',
  readFileSync('devices/notices/rajdhani.txt','utf8'),
].join('\n'))
cpSync(watch + '/LICENSE', 'public/notices/stopwatch.txt')
cpSync(watch + '/main/assets/fonts/montserrat/OFL.txt', 'public/notices/stopwatch-fonts.txt')
const cover = 'build/devices/cover/example_app/'
const catalog = readFileSync(cover + 'generated/l1_cover_flow_assets.h','utf8')
const albums = catalog.match(/constexpr int AlbumCount\(\) { return (\d+); }/)
if (!albums) throw Error('Unrecognized Cover Flow catalog')
if (albums[1] !== '0' && !catalog.includes('render::PixelFormat::kArgb8888')) {
  throw Error('Expected full-colour Cover Flow artwork')
}
const interTight = catalog.includes('The Inter Project Authors')
if (interTight) cpSync(cover + 'downloads/InterTight-OFL.txt', 'public/notices/inter-tight.txt')
if (albums[1] === '0') console.warn('Cover Flow uses the built-in demo catalog. iTunes artwork was unavailable.')
const gameDir = root + 'games-' + versions.moon
for (const file of ['games.js','games.wasm']) cpSync('build/web/' + file, gameDir + '/' + file)
for (const font of ['lora', 'cormorant-garamond', 'libre-baskerville']) {
  cpSync('node_modules/@fontsource/' + font + '/LICENSE', 'public/notices/' + font + '.txt')
}
cpSync(tab + '/app/assets/fonts/OFL.txt', 'public/notices/montserrat.txt')
for (const id of ['stb','jpegdec','pngdec','animatedgif']) {
  cpSync(tab + '/dependencies/mooncake-ui/third_party/' + id + '/LICENSE', 'public/notices/' + id + '.txt')
}
cpSync(tab + '/LICENSE', 'public/notices/tab5.txt')
cpSync('LICENSE', 'public/notices/showcase.txt')
cpSync('node_modules/@chenglou/pretext/LICENSE', 'public/notices/pretext.txt')
const gsap = JSON.parse(readFileSync('node_modules/gsap/package.json','utf8'))
const notice = readFileSync('node_modules/gsap/gsap-core.js','utf8').match(/\/\*![\s\S]*?\*\//)?.[0]
if (!notice?.includes('GreenSock') || !notice.includes(gsap.version)) throw Error('Missing GSAP notice')
writeFileSync('public/notices/gsap.txt', notice + '\n')
cpSync(em + '/LICENSE', 'public/notices/emscripten.txt')
cpSync(em + '/system/lib/libc/musl/COPYRIGHT', 'public/notices/musl.txt')
cpSync(em + '/system/lib/libcxx/LICENSE.TXT', 'public/notices/libcxx.txt')
const zlibHeader = readFileSync(moon + '/third_party/pngdec/zlib.h','utf8')
writeFileSync('public/notices/zlib.txt',zlibHeader.slice(0,zlibHeader.indexOf('*/')+2))
cpSync(moon + '/LICENSE', 'public/notices/mooncake-ui.txt')
cpSync(tab + '/dependencies/mooncake-ui/third_party/THIRD_PARTY_LICENSES.md', 'public/notices/third-party.txt')
writeFileSync('public/notices/revisions.json', JSON.stringify({
  ...versions, gsap:gsap.version, tabMoon:JSON.parse(readFileSync(tab + '/repos.json','utf8'))[0].commit,
  coverFlow: {
    interTight, albumsFromItunes: Number(albums[1]),
    source: 'MooncakeUI l1_cover_flow/prepare_assets.py, iTunes Lookup API artwork and track listings when available',
  },
  tabMedia: 'Tab5 UserDemo at the revision above, including embedded artwork and platforms/tab5/audio/canon_in_d.mp3',
  fonts: Object.fromEntries(Object.entries(JSON.parse(readFileSync('package.json','utf8')).dependencies)
    .filter(([name])=>name.startsWith('@fontsource/'))),
}, null, 2))
