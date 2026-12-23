import assert from 'node:assert/strict'
import { cpSync, mkdtempSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { checkSite } from '../tools/check-site.mjs'
import pins from '../tools/upstreams.json' with {type:'json'}

const dir = mkdtempSync('build/staging-')
cpSync('dist',dir,{recursive:true})
checkSite(dir)
for (const file of [
  'demos/monica-'+pins.monica+'/monica.wasm',
  'monica/COPYING.txt','monica/Open-Sans.txt','monica/NOTICE.txt',
  'notices/gsap.txt','notices/pretext.txt','notices/montserrat.txt','notices/stopwatch.txt','notices/stopwatch-fonts.txt',
  'demos/games-'+pins.moon+'/games.wasm',
  'demos/ipod-'+pins.moon+'/mcui_example.wasm',
  'demos/ipod-'+pins.moon+'/mcui_example.webp',
  'notices/phoebe.txt',
  'demos/phoebe-'+pins.phoebe+'/phoebe.wasm',
  'demos/phoebe-'+pins.phoebe+'/phoebe.webp',
  'notices/rachel.txt',
  'demos/rachel-'+pins.rachel+'/rachel.wasm',
  'demos/rachel-'+pins.rachel+'/rachel.webp',
  'demos/stopwatch-'+pins.stopwatch+'/stopwatch.wasm',
  'demos/stopwatch-'+pins.stopwatch+'/stopwatch.webp',
]) {
  const path = dir + '/' + file
  renameSync(path,path+'.off')
  assert.throws(() => checkSite(dir), /Missing or empty/)
  renameSync(path+'.off',path)
}
for (const [file,entry] of [
  ['demos/monica-'+pins.monica+'/monica.js','_monica_frame'],
  ['demos/phoebe-'+pins.phoebe+'/phoebe.js','_phoebe_input'],
  ['demos/rachel-'+pins.rachel+'/rachel.js','_rachel_input'],
  ['demos/stopwatch-'+pins.stopwatch+'/stopwatch.js','_watch_selection'],
  ['demos/tab5-'+pins.tab5+'/index.html','device.tab5Input'],
]) {
  const path = dir + '/' + file
  const source = readFileSync(path,'utf8')
  writeFileSync(path,source.replaceAll(entry,'stale'))
  assert.throws(() => checkSite(dir), error => error.message.includes(entry))
  writeFileSync(path,source)
}
const index = dir + '/index.html'
const html = readFileSync(index,'utf8')
writeFileSync(index,html.replace('tab5-' + pins.tab5 + '/index.html', 'tab5-' + pins.tab5 + '/'))
assert.throws(() => checkSite(dir), /Wrong demo base/)
writeFileSync(index,html.replaceAll('/mooncake-ui-showcase/', '/'))
assert.throws(() => checkSite(dir), /base/)
