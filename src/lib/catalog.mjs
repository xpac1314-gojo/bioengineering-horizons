import fs from 'node:fs'
import path from 'node:path'
import {
  meta,
  langs,
  aligned,
  configSchema,
  tri,
  http,
  slug,
} from './schema.mjs'
import config from '../data/config.json' with { type: 'json' }
import terms from '../data/terms.json' with { type: 'json' }
import areas from '../data/areas.json' with { type: 'json' }
export { config, areas, terms, langs }
export function catalog() {
  configSchema.parse(config)
  const root = 'src/content/literature'
  const records = fs
    .readdirSync(root, { withFileTypes: true })
    .filter((x) => x.isDirectory())
    .map((x) => {
      const dir = path.join(root, x.name)
      const p = meta.parse(
        JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')),
      )
      if (p.id !== x.name || !fs.existsSync(path.join('public', p.cover)))
        throw Error('Invalid folder or cover: ' + x.name)
      if (p.handout && !fs.existsSync(path.join('public/assets/handouts', p.handout)))
        throw Error('Missing reading handout: ' + p.handout)
      const bodies = Object.fromEntries(
        langs.map((l) => [
          l,
          fs.readFileSync(path.join(dir, l + '.md'), 'utf8'),
        ]),
      )
      aligned(bodies)
      for (const body of Object.values(bodies))
        for (const [, asset] of body.matchAll(
          /!\[[^\]]*\]\(\/?(assets\/[^)\s]+)\)/g,
        )) {
          if (
            asset.includes('..') ||
            !fs.existsSync(path.join('public', asset))
          )
            throw Error('Invalid article asset: ' + asset)
        }
      return { ...p, bodies }
    })
  if (new Set(terms.map((t) => t.id)).size !== terms.length)
    throw Error('Duplicate term')
  for (const t of terms) {
    slug.parse(t.id)
    tri.parse(t.name)
    tri.parse(t.definition)
    http.parse(t.source)
    if (
      !areas.some((a) => a.id === t.area) ||
      t.related.some((id) => !terms.some((v) => v.id === id)) ||
      t.papers.some((id) => !records.some((p) => p.id === id))
    )
      throw Error('Invalid term: ' + t.id)
  }
  return records.filter((p) => p.status === 'published')
}
