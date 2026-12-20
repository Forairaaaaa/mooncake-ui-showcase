import { defineConfig, type Plugin } from 'vite'
import { renderShowcase } from './src/site/showcase.tsx'

const base = '/mooncake-ui-showcase/'

// Render before Vite processes HTML so local figures follow the normal asset pipeline.
const showcase: Plugin = {
  name: 'showcase',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const { markup, papers } = renderShowcase(base)
      return html
        .replace('/* chapter-colors */ {}', () => JSON.stringify(papers))
        .replace('<!-- showcase -->', () => markup)
    },
  },
  configureServer(server) {
    server.watcher.on('all', (event, path) => {
      if (path.includes('/src/stories/') && ['add', 'change', 'unlink'].includes(event)) {
        server.ws.send({ type: 'full-reload' })
      }
    })
  },
}

export default defineConfig({
  base,
  plugins: [showcase],
  // tools/tab5.html is an unexpanded WASM host template, not a Vite entry.
  optimizeDeps: { entries: ['index.html'] },
  server: { port: 4321, watch: { ignored: ['**/.cache/**', '**/build/**'] } },
  preview: { port: 4321 },
  build: { assetsInlineLimit: 0 },
})
