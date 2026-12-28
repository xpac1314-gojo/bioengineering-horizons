import { describe, it, expect } from 'vitest'
import { catalog, terms, areas, config } from '../src/lib/catalog.mjs'
import { configSchema, aligned, meta, segments } from '../src/lib/schema.mjs'
import { render } from '../src/lib/markdown.mjs'
import { citations } from '../src/lib/citations.mjs'
import { pack, unpack } from '../studio/archive.mjs'
import { normalize } from '../src/lib/search'
const papers = catalog()
describe('Release catalog', () => {
  it('covers every field with a study and five terms', () => {
    for (const a of areas) {
      expect(papers.some((p) => p.area === a.id)).toBe(true)
      expect(terms.filter((t) => t.area === a.id)).toHaveLength(5)
    }
  })
  it('rejects invalid metadata and config', () => {
    expect(
      meta.safeParse({ ...papers[0], source: 'file:///test' }).success,
    ).toBe(false)
    expect(
      configSchema.safeParse({ ...config, dna: { period: 0 } }).success,
    ).toBe(false)
  })
  it('rejects inconsistent and repeated segment identifiers', () => {
    expect(() =>
      aligned({ ...papers[0].bodies, en: '<!-- segment: other -->\nA' }),
    ).toThrow()
    expect(() =>
      segments('<!-- segment: x -->\nA\n<!-- segment: x -->\nB'),
    ).toThrow()
  })
  it('normalizes DOI forms', () =>
    expect(normalize('https://doi.org/10.1234/AbC')).toBe('10.1234/abc'))
  it('renders equations and tables without raw HTML', async () => {
    const result = await render(
      'A $x^2$\n\n| A |\n|---|\n| 2 |\n\n<b>plain</b>',
    )
    expect(result).toContain('katex')
    expect(result).toContain('<table>')
    expect(result).not.toContain('<b>')
  })
  it('produces all requested citation styles from source metadata', () => {
    for (const p of papers) {
      const formats = citations(p)
      expect(Object.keys(formats)).toHaveLength(5)
      for (const text of Object.values(formats))
        expect(String(text).replace(/[{}]/g, '').toLowerCase()).toContain(
          p.original.toLowerCase().slice(0, 14),
        )
    }
  })
  it('round trips a complete archive', async () => {
    let { bodies, ...meta } = papers[0]
    const file = new File([await pack({ meta, bodies })], 'paper.zip')
    const restored = await unpack(file)
    expect(restored.meta.id).toBe(meta.id)
    expect(restored.bodies).toEqual(bodies)
  })
  it('rejects oversized archives before reading', async () => {
    await expect(unpack({ size: 10e6 })).rejects.toThrow()
  })
})
