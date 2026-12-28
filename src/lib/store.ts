import { z } from 'zod'
import { cfg } from './ui'
const id = z.string().regex(/^[a-z0-9-]{1,100}$/),
  item = z.object({
    id,
    saved: z.number().nonnegative(),
    status: z.enum(['unread', 'reading', 'read']),
    segment: id.optional(),
    progress: z.number().min(0).max(1),
    visited: z.number().nonnegative(),
  })
const schema = z.object({
  version: z.literal(1),
  papers: z.array(item).max(5000),
  terms: z.array(id).max(5000),
  queries: z.array(z.string().max(300)).max(50),
})
const key = 'biohorizons.library.v1'
export type Library = z.infer<typeof schema>
const empty = (): Library => ({
  version: 1,
  papers: [],
  terms: [],
  queries: [],
})
let memory = empty(),
  volatile = false
export function read(): Library {
  if (!volatile)
    try {
      const raw = localStorage.getItem(key)
      memory = raw ? schema.parse(JSON.parse(raw)) : empty()
    } catch {
      volatile = true
    }
  return memory
}
export function write(next: Library) {
  memory = schema.parse(next)
  if (!volatile)
    try {
      localStorage.setItem(key, JSON.stringify(memory))
    } catch {
      volatile = true
    }
  window.dispatchEvent(new Event('bh-change'))
  return memory
}
export const temporary = () => volatile
export function updatePaper(
  id: string,
  changes: Partial<Library['papers'][0]>,
) {
  let db = read(),
    old = db.papers.find((p) => p.id === id)
  const entry = {
    id,
    saved: 0,
    status: 'unread' as const,
    progress: 0,
    visited: 0,
    ...old,
    ...changes,
  }
  const all = [entry, ...db.papers.filter((p) => p.id !== id)],
    recent = all
      .filter((p) => p.visited)
      .sort((a, b) => b.visited - a.visited)
      .slice(0, cfg.collection.recent)
      .map((p) => p.id)
  return write({
    ...db,
    papers: all
      .filter((p) => p.saved || recent.includes(p.id))
      .map((p) =>
        p.visited && !recent.includes(p.id) ? { ...p, visited: 0 } : p,
      ),
  })
}
export function savePaper(id: string) {
  updatePaper(id, {
    saved: read().papers.find((p) => p.id === id)?.saved ? 0 : Date.now(),
  })
}
export function saveTerm(id: string) {
  let db = read()
  write({
    ...db,
    terms: db.terms.includes(id)
      ? db.terms.filter((k) => k !== id)
      : [...db.terms, id],
  })
}
export function remember(q: string) {
  q = q.trim().slice(0, 300)
  if (q) {
    let db = read()
    write({
      ...db,
      queries: [q, ...db.queries.filter((x) => x !== q)].slice(
        0,
        cfg.search.history,
      ),
    })
  }
}
export function importLibrary(raw: string) {
  if (new Blob([raw]).size > 2000000) throw Error('File exceeds 2 MB')
  let val = schema.parse(JSON.parse(raw)),
    old = read(),
    merged = new Map(old.papers.map((p) => [p.id, p]))
  for (let p of val.papers) {
    let prev = merged.get(p.id)
    merged.set(p.id, {
      ...(prev && prev.visited > p.visited ? prev : p),
      saved: Math.max(prev?.saved || 0, p.saved),
    })
  }
  const papers = [...merged.values()].sort((a, b) => b.visited - a.visited),
    keep = new Set(
      papers
        .filter((p) => p.visited)
        .slice(0, cfg.collection.recent)
        .map((p) => p.id),
    )
  return write({
    version: 1,
    papers: papers
      .filter((p) => p.saved || keep.has(p.id))
      .map((p) => (keep.has(p.id) ? p : { ...p, visited: 0 })),
    terms: [...new Set([...old.terms, ...val.terms])],
    queries: [...new Set([...old.queries, ...val.queries])].slice(
      0,
      cfg.search.history,
    ),
  })
}
export function reset() {
  write(empty())
}
export function download(name: string, content: Blob) {
  let url = URL.createObjectURL(content),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
