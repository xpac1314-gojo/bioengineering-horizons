import { defineCollection } from 'astro:content'
import { glob } from 'astro/loaders'
export const collections = {
  literature: defineCollection({
    loader: glob({ pattern: '*/meta.json', base: './src/content/literature' }),
  }),
}
