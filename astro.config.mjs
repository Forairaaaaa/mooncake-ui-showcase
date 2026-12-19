import { defineConfig } from 'astro/config'
import mdx from '@astrojs/mdx'

export default defineConfig({
  site: 'https://forairaaaaa.github.io',
  base: '/mooncake-ui-showcase/',
  trailingSlash: 'always',
  integrations: [mdx()],
  devToolbar: { enabled: false },
})
