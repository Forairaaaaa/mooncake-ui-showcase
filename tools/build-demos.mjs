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

const em = sdk + '/upstream/emscripten'
if (JSON.parse(readFileSync(em + '/emscripten-version.txt','utf8')) !== versions.emsdk) {
  throw Error('Expected local Emscripten ' + versions.emsdk)
}
process.env.EM_CONFIG = sdk + '/.emscripten'
process.env.EM_CACHE = sdk + '/upstream/emscripten/cache'
run('.', 'bash', '-ec', [
  'source "$1/emsdk_env.sh"',
  'emcmake cmake -S games -B build/web -G Ninja -DCMAKE_BUILD_TYPE=Release',
  'cmake --build build/web'
].join('\n'), 'build-games', sdk)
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
  tabMedia: 'Tab5 UserDemo at the revision above, including embedded artwork, LCD captures and platforms/tab5/audio/canon_in_d.mp3',
  fonts: Object.fromEntries(Object.entries(JSON.parse(readFileSync('package.json','utf8')).dependencies)
    .filter(([name])=>name.startsWith('@fontsource/'))),
}, null, 2))
