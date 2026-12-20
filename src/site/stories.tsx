/** @jsxImportSource preact */
import { globSync, readFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { imageSize } from 'image-size'
import { Marked } from 'marked'
import { renderToString } from 'preact-render-to-string'
import { parse } from 'yaml'
import { checkFigure, publish, story } from '../catalog.ts'
import { CrossFrame } from '../components/Panel.tsx'

function renderArticle(file: string, body: string) {
  const dir = dirname(file)
  let copy = body.trim()
  const markdown = new Marked({
    renderer: {
      paragraph({tokens}) {
        const image = tokens[0]
        if (tokens.length !== 1 || image.type !== 'image') return false
        const {href, text: alt, title: caption} = image
        checkFigure(href, alt, caption ?? undefined)
        // Keep the author's Markdown, but a local image path won't travel with it.
        copy = copy.replace(image.raw, () => `*${caption}*`)
        const thumbnail = href.endsWith('#thumbnail')
        const path = join(dir, href.replace(/#thumbnail$/, ''))
        if (relative(dir, path).startsWith('..') || /^(?:\w+:|\/)/.test(href)) {
          throw Error('Figures must be local to the story: ' + href)
        }
        const {width, height} = imageSize(readFileSync(path))
        return renderToString(
          <figure data-size={thumbnail ? 'thumbnail' : 'full'}
            style={thumbnail ? {'--thumbnail-ratio': String(width / height)} : undefined}>
            <span class="illustration" style={{aspectRatio: width + ' / ' + height}}>
              <CrossFrame/>
              <img src={'/' + path.replaceAll('\\', '/')} width={width} height={height} alt={alt} loading="lazy"/>
            </span>
            <figcaption>{caption}</figcaption>
          </figure>
        )
      },
      image() { throw Error('Put each captioned figure in its own paragraph') },
      html() { throw Error('Use Markdown instead of raw HTML in stories') },
    },
  })
  const html = markdown.parse(body, {async: false})
  return {body:html, copy}
}

export function loadStories() {
  const entries = globSync('src/stories/**/index.md').map(file => {
    try {
      const source = readFileSync(file, 'utf8')
      const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(source)
      if (!frontmatter) throw Error('Missing YAML front matter')
      const data = story.parse(parse(frontmatter[1]))
      const note = data.draft ? {body:'',copy:''} : renderArticle(file, source.slice(frontmatter[0].length))
      return {id: relative('src/stories', dirname(file)), data, ...note}
    } catch (error) {
      throw Error(file + ': ' + error, { cause: error })
    }
  })
  return publish(entries)
}
