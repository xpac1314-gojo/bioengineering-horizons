import { base } from '../lib/ui'
export function GET({ site }) {
  return new Response(
    'User-agent: *\nAllow: /\nSitemap: ' +
      new URL(base + 'sitemap-index.xml', site) +
      '\n',
  )
}
