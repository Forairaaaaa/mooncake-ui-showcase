import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
import { story } from './catalog'

export const collections = {
  stories: defineCollection({
    loader: glob({
      base: './src/stories',
      pattern: '**/index.mdx',
      generateId: ({ entry }) => entry.split('/')[0],
    }),
    schema: story,
  }),
}
