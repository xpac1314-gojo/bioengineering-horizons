import fs from 'node:fs'
import sharp from 'sharp'
const out = 'public/assets/'
for (const name of [
  'brand',
  'hero',
  'categories',
  'literature',
  'illustrations',
])
  fs.mkdirSync(out + name, { recursive: true })
const svg = (w, h, body) =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  w +
  '" height="' +
  h +
  '" viewBox="0 0 ' +
  w +
  ' ' +
  h +
  '">' +
  body +
  '</svg>'
const circle = (x, y, r, fill, rest = '') =>
  '<circle cx="' +
  x +
  '" cy="' +
  y +
  '" r="' +
  r +
  '" fill="' +
  fill +
  '" ' +
  rest +
  '/>'
const line = (x, y, a, b, c, w) =>
  '<line x1="' +
  x +
  '" y1="' +
  y +
  '" x2="' +
  a +
  '" y2="' +
  b +
  '" stroke="' +
  c +
  '" stroke-width="' +
  w +
  '" stroke-linecap="round"/>'
const logo = svg(
  56,
  56,
  '<rect width="56" height="56" rx="13" fill="#087d74"/><g transform="rotate(36 28 28)" fill="none" stroke="#f2ffeb" stroke-width="3" stroke-linecap="round"><path d="M18 6C18 22 38 27 38 49M38 6C38 22 18 27 18 49M19 9H37M21 15H35M24 21H32M23 36H33M20 42H36M19 48H37"/></g>',
)
fs.writeFileSync(out + 'brand/logo.svg', logo)
let seed = 61
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const bead = (x, y, r, z, color) =>
  circle(
    x,
    y,
    r,
    'url(#' + color + ')',
    'opacity="' + (0.78 + (0.22 * (z + 1)) / 2) + '"',
  )
const grad = (id, c1, c2, c3) =>
  '<radialGradient id="' +
  id +
  '" cx=".3" cy=".22" r=".8"><stop stop-color="' +
  c1 +
  '"/><stop offset=".35" stop-color="' +
  c2 +
  '"/><stop offset="1" stop-color="' +
  c3 +
  '"/></radialGradient>'
let defs =
  '<defs>' +
  grad('a', '#d6fffc', '#52c3bb', '#125458') +
  grad('b', '#f5e9ad', '#cbab64', '#745b36') +
  grad('c', '#d3ebe3', '#7aa9a4', '#3a6666') +
  '</defs>'
function helix() {
  let layer = []
  const pos = (t, p) => {
    let angle = t * 0.024 + p,
      x = Math.cos(angle) * 66,
      y = t,
      z = Math.sin(angle)
    return [362 + x * 0.86 + y * 0.49, 205 + y * 0.86 - x * 0.49, z]
  }
  for (let t = -288; t <= 290; t += 12) {
    let a = pos(t, 0),
      b = pos(t, Math.PI)
    layer.push([0, line(...a.slice(0, 2), ...b.slice(0, 2), '#74a8a1', 3.1)])
    for (let k = 1; k < 10; k++) {
      let u = k / 10
      layer.push([
        a[2] * (1 - u) + b[2] * u - 0.15,
        bead(
          a[0] * (1 - u) + b[0] * u,
          a[1] * (1 - u) + b[1] * u,
          3.7,
          0,
          k < 5 ? 'c' : 'b',
        ),
      ])
    }
  }
  for (let t = -290; t < 290; t += 3) {
    for (let j = 0; j < 2; j++) {
      let a = pos(t, j * Math.PI)
      for (let k = 0; k < 4; k++) {
        let r = 2.5 + random() * 2.7
        layer.push([
          a[2] + random() * 0.05,
          bead(
            a[0] + (random() - 0.5) * 10,
            a[1] + (random() - 0.5) * 8,
            r,
            a[2],
            j ? 'c' : 'a',
          ),
        ])
      }
    }
  }
  return layer
    .sort((a, b) => a[0] - b[0])
    .map((x) => x[1])
    .join('')
}
let cloud = ''
for (let i = 0; i < 100; i++) {
  let x = random() * 680,
    y = random() * 435
  cloud += circle(x, y, 0.6 + random() * 1.2, '#649894', 'opacity=".45"')
  if (i % 8 === 0) cloud += line(x, y, x + 25, y - 12, '#94b9af', 0.5)
}
const molecule = helix()
await sharp(Buffer.from(svg(680, 432, defs + cloud + molecule)))
  .webp({ quality: 92 })
  .toFile(out + 'hero/hero-dna.webp')
const palette = [
  ['#d4ece4', '#217469'],
  ['#dce6f1', '#6587a8'],
  ['#e5e1ef', '#8c7ea7'],
  ['#efe2cc', '#ac875c'],
  ['#d6e7df', '#588779'],
  ['#ecdad9', '#ad797b'],
]
for (let [i, id] of [
  'genetics',
  'cell',
  'synthetic',
  'protein',
  'bioinformatics',
  'tissue',
].entries()) {
  let [bg, ink] = palette[i],
    shapes = ''
  if (i === 0)
    shapes = '<g transform="translate(-15 0) scale(.75)">' + molecule + '</g>'
  if (i === 1 || i === 5)
    for (let j = 0; j < (i === 1 ? 24 : 95); j++) {
      let x = random() * 500,
        y = random() * 200,
        r = (i === 1 ? 14 : 7) + random() * 16
      shapes +=
        circle(
          x,
          y,
          r,
          ink,
          'fill-opacity=".16" stroke="' + ink + '" stroke-width="1.3"',
        ) + circle(x + 3, y - 2, r * 0.45, ink, 'opacity=".5"')
    }
  if (i === 2 || i === 4) {
    let pts = Array.from({ length: 90 }, () => [random() * 500, random() * 200])
    for (let [j, p] of pts.entries()) {
      for (let q of pts.slice(j + 1))
        if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 47)
          shapes += line(...p, ...q, ink, 0.9)
      shapes += circle(...p, i === 2 ? 4 : 2, ink)
    }
  }
  if (i === 3)
    for (let j = 0; j < 13; j++) {
      let x = random() * 480,
        y = random() * 185
      shapes +=
        '<path d="M' +
        x +
        ' ' +
        y +
        'q-90 -65 -70 5t65 3t-30 -45t-55 50" fill="none" stroke="' +
        ink +
        '" stroke-width="8" stroke-opacity=".65"/>'
    }
  await sharp(
    Buffer.from(
      svg(
        480,
        190,
        defs + '<rect width="100%" height="100%" fill="' + bg + '"/>' + shapes,
      ),
    ),
  )
    .webp({ quality: 85 })
    .toFile(out + 'categories/category-' + id + '.webp')
}
fs.copyFileSync(
  out + 'categories/category-genetics.webp',
  out + 'literature/literature-placeholder.webp',
)
fs.writeFileSync(
  out + 'hero/science-pattern.svg',
  svg(
    28,
    28,
    '<path d="M28 0H0V28" stroke="#668f85" opacity=".16" fill="none"/>',
  ),
)
for (let id of [
  'empty-search',
  'empty-collection',
  'empty-glossary',
  'error-404',
  'paper-placeholder',
])
  fs.writeFileSync(
    out + 'illustrations/' + id + '.svg',
    svg(
      120,
      82,
      '<g fill="none" stroke="#418b81" stroke-width="2"><path d="M32 20h47v44H32zM41 31h26M41 39h18"/><circle cx="76" cy="48" r="11"/><path d="m85 57 10 10"/></g>',
    ),
  )
