import Fuse from 'fuse.js'
import { base } from './ui'
export type Entry = {
  id: string
  kind: string
  path: string
  title: Record<string, string>
  text: string
  doi?: string
}
let pending: Promise<{ rows: Entry[]; fuse: Fuse<Entry> }>
export const normalize = (s: string) =>
  s
    .trim()
    .replace(/^(https?:\/\/(dx\.)?doi\.org\/|doi:\s*)/i, '')
    .toLowerCase()
export async function engine() {
  return (pending ??= (async () => {
    const r = await fetch(base + 'search-index.json')
    if (!r.ok) throw Error('Index unavailable')
    const rows: Entry[] = await r.json()
    return {
      rows,
      fuse: new Fuse<Entry>(rows, {
        keys: [
          { name: 'title.en', weight: 3 },
          { name: 'title.kk', weight: 3 },
          { name: 'title.zh', weight: 3 },
          'text',
          'doi',
        ],
        threshold: 0.33,
        ignoreLocation: true,
      }),
    }
  })().catch((e) => {
    pending = undefined
    throw e
  }))
}
export async function find(q: string) {
  const { rows, fuse } = await engine()
  if (!q.trim()) return []
  const doi = normalize(q),
    exact = rows.filter((x) => x.doi && normalize(x.doi) === doi)
  return exact.length ? exact : fuse.search(q.trim()).map((r) => r.item)
}
