import fs from 'node:fs'
import { Cite, plugins } from '@citation-js/core'
import '@citation-js/plugin-csl'
import '@citation-js/plugin-bibtex'
const templates = plugins.config.get('@csl').templates
for (const [k, f] of [
  ['mla', 'modern-language-association'],
  ['gb', 'china-national-standard-gb-t-7714-2015-numeric'],
])
  templates.add(k, fs.readFileSync('public/assets/csl/' + f + '.csl', 'utf8'))
export function citations(p) {
  const cite = new Cite([
    {
      id: p.id,
      type: 'article-journal',
      title: p.original,
      author: p.authors.map((n) => ({
        family: n.split(' ').pop(),
        given: n.split(' ').slice(0, -1).join(' '),
      })),
      issued: { 'date-parts': [p.date.split('-').map(Number)] },
      'container-title': p.journal,
      volume: p.volume,
      issue: p.issue,
      page: p.pages,
      DOI: p.doi,
      URL: p.source,
    },
  ])
  return Object.fromEntries(
    [
      ['APA', 'apa'],
      ['MLA', 'mla'],
      ['Vancouver', 'vancouver'],
      ['GB/T 7714', 'gb'],
      ['BibTeX', 'bibtex'],
    ].map(([name, template]) => [
      name,
      template === 'bibtex'
        ? cite.format('bibtex')
        : cite
            .format('bibliography', { format: 'text', template, lang: 'en-US' })
            .trim(),
    ]),
  )
}
