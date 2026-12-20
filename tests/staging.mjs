import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { checkSite } from '../tools/check-site.mjs'
import pins from '../tools/upstreams.json' with {type:'json'}

const dir = mkdtempSync('build/staging-')
cpSync('dist',dir,{recursive:true})
checkSite(dir)
for (const file of [
  'notices/gsap.txt','notices/montserrat.txt','notices/stopwatch.txt','notices/stopwatch-fonts.txt',
  'demos/games-'+pins.moon+'/games.wasm',
  'demos/ipod-'+pins.moon+'/mcui_example.wasm',
  'demos/ipod-'+pins.moon+'/mcui_example.webp',
  'demos/stopwatch-'+pins.stopwatch+'/stopwatch.wasm',
  'demos/stopwatch-'+pins.stopwatch+'/stopwatch.webp',
]) {
  const path = dir + '/' + file
  renameSync(path,path+'.off')
  assert.throws(() => checkSite(dir), /Missing or empty/)
  renameSync(path+'.off',path)
}
const index = dir + '/index.html'
const html = readFileSync(index,'utf8')
writeFileSync(index,html.replace('tab5-' + pins.tab5 + '/index.html', 'tab5-' + pins.tab5 + '/'))
assert.throws(() => checkSite(dir), /Wrong demo base/)
writeFileSync(index,html.replaceAll('/mooncake-ui-showcase/', '/'))
assert.throws(() => checkSite(dir), /base/)
