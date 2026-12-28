import fs from 'node:fs'
import { chromium } from 'playwright'
import lighthouse from 'lighthouse'
import { preview } from 'astro'
process.env.ASTRO_TELEMETRY_DISABLED = '1'
const server = process.argv[2]
  ? null
  : await preview({ server: { host: '127.0.0.1', port: 4394 } })
const url = process.argv[2] || 'http://127.0.0.1:' + server.port + '/en/'
const browser = await chromium.launch({
  args: ['--remote-debugging-port=9253'],
})
try {
  const result = await lighthouse(url, {
    port: 9253,
    logLevel: 'error',
    onlyCategories: ['performance', 'accessibility'],
    output: 'json',
  })
  const { lhr } = result
  if (lhr.runtimeError || !lhr.finalDisplayedUrl.startsWith(url))
    throw Error('Audit navigation failed: ' + JSON.stringify(lhr.runtimeError))
  const report = {
    url: lhr.finalDisplayedUrl,
    measuredAt: lhr.fetchTime,
    version: lhr.lighthouseVersion,
    formFactor: lhr.configSettings.formFactor,
    categories: Object.fromEntries(
      Object.entries(lhr.categories).map(([k, c]) => [
        k,
        Math.round(c.score * 100),
      ]),
    ),
    metrics: Object.fromEntries(
      [
        'largest-contentful-paint',
        'total-blocking-time',
        'cumulative-layout-shift',
      ].map((k) => [k, lhr.audits[k].displayValue]),
    ),
    accessibilityIssues: lhr.categories.accessibility.auditRefs
      .map((r) => lhr.audits[r.id])
      .filter((a) => a.score === 0)
      .map((a) => ({
        title: a.title,
        nodes: a.details?.items?.slice(0, 4).map((i) => i.node?.selector),
      })),
  }
  console.log(report)
  fs.mkdirSync('docs', { recursive: true })
  fs.writeFileSync(
    'docs/lighthouse.json',
    JSON.stringify(report, null, 2) + '\n',
  )
} finally {
  await browser.close()
  await server?.stop()
}
