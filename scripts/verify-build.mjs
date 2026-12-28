import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(process.argv[2] || 'dist'),
  base = (process.argv[3] || '/').replace(/\/?$/, '/'),
  bad = []
function list(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((f) =>
      f.isDirectory() ? list(path.join(dir, f.name)) : [path.join(dir, f.name)],
    )
}
const files = list(root),
  pages = files.filter((f) => f.endsWith('.html'))
for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8')
  for (const [, target] of html.matchAll(
    /\s(?:href|src|component-url|renderer-url)="(\/[^"]*)"/g,
  )) {
    const local = decodeURIComponent(target.split(/[?#]/)[0])
    if (!local.startsWith(base)) {
      bad.push([file, target])
      continue
    }
    const dest = path.join(root, local.slice(base.length))
    if (!fs.existsSync(dest)) bad.push([file, target])
  }
}
const rows = JSON.parse(
  fs.readFileSync(path.join(root, 'search-index.json'), 'utf8'),
)
for (const lang of ['kk', 'zh', 'en'])
  for (const row of rows)
    if (!fs.existsSync(path.join(root, lang, row.path, 'index.html')))
      bad.push([lang, row.path])
if (files.some((f) => /^studio[\\/]/.test(path.relative(root, f))))
  bad.push(['studio', 'public build'])
if (bad.length) throw Error(JSON.stringify(bad.slice(0, 8)))
console.log(
  pages.length +
    ' HTML files, ' +
    rows.length +
    ' search records, local links and assets validated under ' +
    base,
)
