import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

mkdirSync('build',{recursive:true})
const cwd = mkdtempSync('build/content-')
for (const item of ['astro.config.mjs','package.json','tsconfig.json','src','tools/upstreams.json']) {
  cpSync(item,cwd + '/' + item,{recursive:true})
}
const dir = cwd + '/src/stories/alternate'
cpSync('src/stories/tab5', dir, {recursive:true})
const fixture = readFileSync(dir + '/index.mdx','utf8')
  .replace('slug: tab5','slug: alternate')
  .replace('order: 1','order: 2')
  .replace('side: left','side: right')
  .replace('theme: ice','theme: lilac')
  .replace('title: Tab5','title: Alternate\ntitleAlign: left\ntitleScale: 0.85') + '\n\n' +
  '> A longer note for layout testing.\n\n'.repeat(20) + `
import Figure from '../../components/Figure.astro'

export const sample = {src: '/sample', width: 160, height: 90, format: 'png'}

<Figure src={sample} size="thumbnail" alt="Sample" caption="Compact" />

<Figure src={sample} size="full" alt="Sample" caption="Full" />
`

function build(content, invalid) {
  writeFileSync(dir + '/index.mdx', content)
  const result = spawnSync(process.execPath,[resolve('node_modules/astro/bin/astro.mjs'),'build'],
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
assert.match(draft,/>1\/2</)
const live = build(fixture)
assert.match(live,/id="alternate"[^>]+data-side="right"[^>]+#f9f7ff/i)
assert.match(live,/>1\/3</)
assert.match(live,/<blockquote>/)
assert.match(live,/<figure data-size="full"/)
assert.match(live,/<figure data-size="thumbnail"/)
assert.match(live,/data-align="left"[^>]+--title-scale:0.85/)
build(fixture.replace('order: 2','order: 1'),/Duplicate order in (alternate|tab5)/)
build(fixture.replace('slug: alternate','slug: tab5'),/Duplicate slug in (alternate|tab5)/)
build(fixture.replace('slug: alternate','slug: cover'),/slug/)
build(fixture.replace('demo: tab5','demo: unknown'),/demo/)
build(fixture.replace(/alt="[^"]+"/,'alt=""'),/needs figure alt text/)
console.log('Draft, publication and invalid story builds passed')
