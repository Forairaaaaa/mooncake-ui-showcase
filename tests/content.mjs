import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('build',{recursive:true})
const cwd = mkdtempSync('build/content-')
for (const item of ['index.html','vite.config.ts','package.json','tsconfig.json','src','tools/upstreams.json']) {
  cpSync(item,cwd + '/' + item,{recursive:true})
}
symlinkSync(resolve('node_modules'),cwd + '/node_modules','junction')
const dir = cwd + '/src/stories/alternate'
cpSync('src/stories/tab5', dir, {recursive:true})
writeFileSync(dir + '/sample.svg','<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"></svg>')
const fixture = readFileSync(dir + '/index.md','utf8')
  .replace('slug: tab5','slug: alternate')
  .replace('order: 3','order: 6')
  .replace('side: left','side: right')
  .replace('theme: ice','theme: lilac')
  .replace('author: Forairaaaaa','author: A Guest')
  .replace('authorUrl: https://github.com/Forairaaaaa\n','')
  .replace('title: Tab5','title: Alternate\ntitleAlign: left\ntitleScale: 0.85') + '\n\n' +
  '> A longer note for layout testing.\n\n'.repeat(20) + `
![Sample](./sample.svg#thumbnail "Compact")

![Sample](./sample.svg "Full")
`

function build(content, invalid) {
  writeFileSync(dir + '/index.md', content)
  const result = spawnSync(process.execPath,[resolve('node_modules/vite/bin/vite.js'),'build'],
    {cwd,encoding:'utf8',env:{...process.env,NO_COLOR:'1',FORCE_COLOR:'0'}})
  const log = result.stdout + result.stderr
  if (invalid) {
    assert.notEqual(result.status,0,'Accepted invalid entry')
    assert.match(log,invalid)
    return
  }
  assert.equal(result.status,0,log)
  return readFileSync(cwd + '/dist/index.html','utf8')
}
const draft = build(fixture.replace('draft: false','draft: true'))
assert.doesNotMatch(draft, /id="alternate"|A longer note/)
assert.match(draft,/>1\/6</)
const live = build(fixture)
assert.match(live,/id="alternate"[^>]+data-side="right"[^>]+#f9f7ff/i)
assert.match(live,/>1\/7</)
assert.match(live,/<address class="byline">By A Guest<\/address>/)
assert.match(live,/<a href="https:\/\/github.com\/Forairaaaaa" rel="author">Forairaaaaa<\/a>/)
assert.match(live,/<blockquote>/)
assert.match(live,/<figure data-size="full"/)
assert.match(live,/<figure data-size="thumbnail"/)
assert.match(live,/<figcaption>Compact<\/figcaption>/)
assert.match(live,/width="160" height="90" alt="Sample"/)
const asset = live.match(/src="\/mooncake-ui-showcase\/(assets\/sample-[^"]+\.svg)"/)
assert.ok(asset && existsSync(cwd + '/dist/' + asset[1]), 'Missing bundled story image')
assert.match(live,/data-align="left"[^>]+--title-scale:0.85/)
build(fixture.replace('order: 6','order: 3'),/Duplicate order in (alternate|tab5)/)
build(fixture.replace('slug: alternate','slug: tab5'),/Duplicate slug in (alternate|tab5)/)
build(fixture.replace('slug: alternate','slug: cover'),/slug/)
build(fixture.replace('demo: tab5','demo: unknown'),/demo/)
build(fixture.replace('author: A Guest','author: ""'),/author/)
build(fixture.replace('author: A Guest','author: A Guest\nauthorUrl: javascript:alert(1)'),/authorUrl/)
build(fixture.replace('![Sample]','![]'),/needs figure alt text/)
build(fixture.replace(' "Compact"',''),/needs figure alt text and caption/)
build(fixture.replace('./sample.svg','../sample.svg'),/must be local to the story/)
console.log('Draft, publication and invalid story builds passed')
