import { catalog, areas, terms } from '../lib/catalog.mjs'
export function GET() {
  const rows = [
    ...catalog().map((p) => ({
      id: p.id,
      kind: 'papers',
      path: 'library/' + p.id,
      title: p.title,
      doi: p.doi,
      text: [
        p.original,
        ...p.authors,
        ...p.keywords,
        ...Object.values(p.abstract || {}),
        ...Object.values(areas.find((a) => a.id === p.area).name),
        p.journal,
        ...Object.values(p.bodies),
      ].join(' '),
    })),
    ...areas.map((a) => ({
      id: a.id,
      kind: 'areas',
      path: 'areas/' + a.id,
      title: a.name,
      text: Object.values(a.name).join(' '),
    })),
    ...terms.map((t) => ({
      id: t.id,
      kind: 'terms',
      path: 'lexicon/' + t.id,
      title: t.name,
      text: [...Object.values(t.definition), ...t.synonyms].join(' '),
    })),
  ]
  return Response.json(rows)
}
