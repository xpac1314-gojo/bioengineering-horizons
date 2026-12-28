import { langs, segments } from './schema.mjs'
import { render } from './markdown.mjs'
import terms from '../data/terms.json' with { type: 'json' }

// Only annotate text nodes in prose. Links, headings, code and formulas keep their own semantics.
export function annotateTerms(options) {
  return (tree) => {
    const skip = new Set([
      'a',
      'code',
      'pre',
      'math',
      'script',
      'style',
      'button',
      'h1',
      'h2',
      'h3',
      'h4',
      'h5',
      'h6',
    ])
    function visit(node) {
      if (node.tagName === 'img' && /^\/?assets\//.test(node.properties.src)) {
        node.properties.src =
          (import.meta.env?.BASE_URL || '/').replace(/\/?$/, '/') +
          node.properties.src.replace(/^\//, '')
        node.properties.loading = 'lazy'
      }
      if (
        !node.children ||
        skip.has(node.tagName) ||
        node.properties?.className?.includes('katex')
      )
        return
      node.children = node.children.flatMap((child) => {
        if (child.type !== 'text') {
          visit(child)
          return [child]
        }
        const parts = []
        let rest = child.value
        while (rest) {
          let best
          for (const t of options.terms) {
            if (options.seen.has(t.id)) continue
            const name = t.name[options.lang],
              pos = rest.toLocaleLowerCase().indexOf(name.toLocaleLowerCase())
            if (
              pos >= 0 &&
              (!best ||
                pos < best.pos ||
                (pos === best.pos && name.length > best.name.length))
            )
              best = { t, name, pos }
          }
          if (!best) {
            parts.push({ type: 'text', value: rest })
            break
          }
          const { t, name, pos } = best
          parts.push(
            { type: 'text', value: rest.slice(0, pos) },
            {
              type: 'element',
              tagName: 'button',
              properties: {
                className: ['termMark'],
                'data-term': t.id,
                title: t.definition[options.lang],
              },
              children: [
                { type: 'text', value: rest.slice(pos, pos + name.length) },
              ],
            },
          )
          rest = rest.slice(pos + name.length)
          options.seen.add(t.id)
        }
        return parts
      })
    }
    visit(tree)
  }
}
export async function prepareSections(paper) {
  const marked = Object.fromEntries(langs.map((l) => [l, new Set()])),
    bodies = Object.fromEntries(
      langs.map((l) => [l, segments(paper.bodies[l])]),
    )
  const sections = []
  for (const [i, s] of bodies.en.entries()) {
    const html = {},
      heading = {}
    const shared =
      langs.every((l) => bodies[l][i].md === s.md) &&
      s.md.startsWith('<!-- shared-figure -->')
    for (const l of langs) {
      const md = bodies[l][i].md.replace(/^<!-- shared-figure -->\s*/, '')
      heading[l] = md.split('\n')[0].replace(/^#+\s*/, '')
      html[l] =
        md === '[translation-missing]'
          ? ''
          : await render(md, annotateTerms, {
              lang: l,
              terms: terms.filter((t) => paper.terms.includes(t.id)),
              seen: marked[l],
            })
    }
    sections.push({ id: s.id, html, heading, shared })
  }
  return sections
}
