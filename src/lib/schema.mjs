import { z } from 'zod'
import areas from '../data/areas.json' with { type: 'json' }
import terms from '../data/terms.json' with { type: 'json' }
export const langs = ['kk', 'zh', 'en']
export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const str = z.string().trim().min(1)
export const tri = z.object({ kk: str, zh: str, en: str })
export const http = z
  .string()
  .url()
  .regex(/^https?:\/\//i)
const date = z.string().date()
export const meta = z.object({
  id: slug,
  status: z.enum(['draft', 'published']),
  title: tri,
  original: str,
  authors: z.array(str).min(1),
  area: z.enum(areas.map((x) => x.id)),
  type: z.enum(['article', 'review', 'resource']),
  kind: z.literal('student-commentary'),
  journal: str,
  date,
  added: date,
  doi: z.string().regex(/^10\.\d{4,9}\/[^\s<>]+$/i),
  source: http,
  volume: z.string(),
  issue: z.string(),
  pages: z.string(),
  license: str,
  oa: z.enum(['open', 'free', 'closed', 'unknown']),
  cover: z
    .string()
    .regex(/^assets\/(categories|literature)\/[a-z0-9-]+\.(webp|png|jpg)$/),
  credit: str,
  handout: z.string().regex(/^[a-z0-9-]+\.pdf$/).optional(),
  scope: z.literal('commentary'),
  translator: str,
  review: z.enum(['student', 'reviewed']),
  abstract: tri.optional(),
  keywords: z.array(str),
  terms: z.array(z.enum(terms.map((t) => t.id))),
  featured: z.boolean(),
})
export function segments(md) {
  const parts = [
    ...md.matchAll(
      /^<!-- segment: ([a-z][a-z0-9-]*) -->\s*\n([\s\S]*?)(?=^<!-- segment: |(?![\s\S]))/gm,
    ),
  ].map((m) => ({ id: m[1], md: m[2].trim() }))
  if (
    !parts.length ||
    parts.some((p) => !p.md) ||
    new Set(parts.map((s) => s.id)).size !== parts.length ||
    !md.trimStart().startsWith('<!-- segment: ')
  )
    throw Error('Invalid segment markers')
  return parts
}
export function aligned(bodies) {
  const arr = langs.map((l) => segments(bodies[l]))
  if (
    arr.some(
      (a) => a.map((x) => x.id).join() !== arr[0].map((x) => x.id).join(),
    )
  )
    throw Error('Segment IDs differ')
  return arr
}
export const configSchema = z.object({
  brand: z.object({ name: str, version: str }),
  languages: z.object({
    default: z.enum(langs),
    enabled: z
      .array(z.enum(langs))
      .length(3)
      .refine((a) => new Set(a).size === 3),
  }),
  home: z.object({
    featured: z.number().int().min(1).max(12),
    recent: z.number().int().min(1).max(12),
  }),
  navigation: z.object({
    links: z
      .array(z.enum(['', 'library', 'areas', 'lexicon', 'about']))
      .length(5)
      .refine((a) => new Set(a).size === 5),
  }),
  dna: z.object({ period: z.number().min(5).max(120) }),
  library: z.object({ pageSize: z.number().int().min(1).max(100) }),
  reader: z.object({
    fontSize: z.union([14, 16, 18, 20, 22].map((x) => z.literal(x))),
  }),
  search: z.object({
    delay: z.number().int().min(0).max(1000),
    history: z.number().int().min(1).max(50),
  }),
  collection: z.object({ recent: z.number().int().min(1).max(100) }),
  lexicon: z.object({ daily: z.boolean() }),
  footer: z.object({ university: http }),
  seo: z.object({ name: str }),
})
