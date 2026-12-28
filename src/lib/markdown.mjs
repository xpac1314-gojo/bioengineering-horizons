import { unified } from 'unified'
import parse from 'remark-parse'
import gfm from 'remark-gfm'
import math from 'remark-math'
import html from 'remark-rehype'
import sanitize, { defaultSchema } from 'rehype-sanitize'
import katex from 'rehype-katex'
import stringify from 'rehype-stringify'
const schema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [['className', /^language-./, 'math-inline', 'math-display']],
  },
}
export async function render(md, plugin = null, options = {}) {
  const pipeline = unified()
    .use(parse)
    .use(gfm)
    .use(math)
    .use(html)
    .use(sanitize, schema)
    .use(katex, { trust: false })
  if (plugin) pipeline.use(plugin, options)
  return String(await pipeline.use(stringify).process(md))
}
