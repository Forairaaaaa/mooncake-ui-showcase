import { z } from 'astro/zod'

export const themes = {
  ice: ['#f0f7ff', '#aed3ff'],
  butter: ['#fffdf5', '#ffdf76'],
  lilac: ['#faf8ff', '#cbbaf7'],
  silver: ['#ededed', '#bdbdbd'],
}

export const demos = {
  tab5: {
    url: 'https://m5stack.github.io/M5Tab5-UserDemo/',
    label: 'Tab5 touchscreen',
  },
}

export const story = z.object({
  slug: z.string().regex(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/).refine(v => v !== 'cover'),
  order: z.number().int().positive(),
  draft: z.boolean(),
  title: z.string().trim().min(1),
  heading: z.string().trim().min(1),
  description: z.string().trim().min(1),
  lang: z.string().min(2),
  theme: z.enum(['ice', 'butter', 'lilac', 'silver']),
  side: z.enum(['left', 'right']),
  demo: z.enum(['tab5']),
})

export function publish<T extends { id: string, data: z.infer<typeof story> }>(entries: T[]) {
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
