import { z } from 'zod'

export const themes = {
  ice: ['#f0f7ff', '#aed3ff'],
  butter: ['#fbf9ef', '#fee57c'],
  lilac: ['#f9f7ff', '#d0c3f4'],
  leaf: ['#f5faef', '#bdd9a5'],
  honey: ['#fcf6ef', '#eacdad'],
  silver: ['#ececec', '#c1c1c1'],
  mint: ['#f6fbf7', '#9ddbbd'],
}

export const demos = {
  phoebe: {
    url: 'https://github.com/Forairaaaaa/Phoebe',
    label: 'Phoebe watch',
    link: 'See the original watch',
  },
  rachel: {
    url: 'https://github.com/Forairaaaaa/Rachel',
    label: 'Rachel handheld',
    link: 'See the original handheld',
  },
  monica: {
    url: 'https://github.com/Forairaaaaa/Monica',
    label: 'Monica watch',
    link: 'See the original watch',
  },
  tab5: {
    url: 'https://m5stack.github.io/M5Tab5-UserDemo/',
    label: 'Tab5 touchscreen',
    link: 'Open the standalone demo',
  },
  stopwatch: {
    url: 'https://github.com/m5stack/M5StopWatch-UserDemo',
    label: 'M5Stack StopWatch',
    link: 'Explore the StopWatch source',
  },
  ipod: {
    url: 'https://github.com/Forairaaaaa/mooncake-ui/tree/main/examples/apps/l1_cover_flow',
    label: 'iPod classic Cover Flow',
    link: 'Explore the Cover Flow source',
  },
  arcade: {
    url: 'https://github.com/Forairaaaaa/mooncake-ui-showcase/tree/main/games',
    label: 'Game cards',
    link: 'Explore the game code',
  },
}

export const story = z.object({
  slug: z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/).refine(v => v !== 'cover'),
  order: z.number().int().positive(),
  draft: z.boolean(),
  title: z.string().trim().min(1),
  titleAlign: z.enum(['auto', 'left', 'right']).default('auto'),
  titleScale: z.number().min(.5).max(1.5).default(1),
  heading: z.string().trim().min(1),
  author: z.string().trim().min(1),
  authorUrl: z.url({protocol:/^https?$/}).optional(),
  description: z.string().trim().min(1),
  lang: z.string().min(2),
  theme: z.enum(['ice', 'butter', 'lilac', 'honey', 'silver', 'mint', 'leaf']),
  side: z.enum(['left', 'right']),
  demo: z.enum(['ipod', 'tab5', 'monica', 'rachel', 'phoebe', 'stopwatch', 'arcade']),
})

export type Story = z.infer<typeof story>

export function publish<T extends { id: string, data: Story }>(entries: T[]) {
  const live = entries.filter(entry => !entry.data.draft)
  for (const field of ['slug', 'order'] as const) {
    const seen = new Map<string | number, string>()
    for (const entry of live) {
      const key = entry.data[field]
      if (seen.has(key)) {
        throw Error('Duplicate ' + field + ' in ' + entry.id + ' and ' + seen.get(key))
      }
      seen.set(key, entry.id)
    }
  }
  return live.sort((a, b) => a.data.order - b.data.order)
}

export function checkFigure(file: string, alt?: string, caption?: string) {
  if (!alt?.trim() || !caption?.trim()) throw Error(file + ' needs figure alt text and caption')
}
