import JSZip from 'jszip'
import { meta, aligned } from '../src/lib/schema.mjs'
const safe =
  /^(?:[a-z0-9-]+\/)?(?:meta\.json|(?:kk|zh|en)\.md|cover\.(?:webp|jpg|png))$/
const max = 8 * 1024 * 1024
function checkPath(p) {
  if (!safe.test(p) || p.includes('..')) throw Error('文件路径或类型无效')
}
export async function unpack(file) {
  if (file.size > max) throw Error('ZIP 超过 8 MiB')
  const bytes = await file.arrayBuffer(),
    view = new DataView(bytes)
  let end = bytes.byteLength - 22
  while (
    end >= Math.max(0, bytes.byteLength - 65557) &&
    view.getUint32(end, true) !== 0x06054b50
  )
    end--
  if (
    end < 0 ||
    end + 22 > bytes.byteLength ||
    view.getUint32(end, true) !== 0x06054b50 ||
    view.getUint16(end + 10, true) > 12
  )
    throw Error('ZIP 条目过多或格式无效')
  let at = view.getUint32(end + 16, true),
    total = 0
  const paths = new Set()
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw Error('目录无效')
    const len = view.getUint16(at + 28, true),
      p = new TextDecoder().decode(bytes.slice(at + 46, at + 46 + len))
    if (p.endsWith('/')) {
      if (!/^[a-z0-9-]+\/$/.test(p)) throw Error('目录路径无效')
    } else {
      checkPath(p)
      let name = p.split('/').pop()
      if (paths.has(name)) throw Error('文件重复')
      paths.add(name)
    }
    total += view.getUint32(at + 24, true)
    if (total > max) throw Error('解压体积过大')
    at +=
      46 + len + view.getUint16(at + 30, true) + view.getUint16(at + 32, true)
  }
  const zip = await JSZip.loadAsync(bytes),
    files = []
  let consumed = 0
  for (const entry of Object.values(zip.files)) {
    if (entry.dir) continue
    const original = entry.unsafeOriginalName || entry.name
    checkPath(original)
    const chunks = []
    await new Promise((resolve, reject) => {
      const stream = entry.internalStream('uint8array')
      stream
        .on('data', (chunk) => {
          consumed += chunk.length
          if (consumed > max) {
            stream.pause()
            reject(Error('解压体积过大'))
            return
          }
          chunks.push(chunk)
        })
        .on('error', reject)
        .on('end', resolve)
        .resume()
    })
    files.push(new File(chunks, entry.name.split('/').pop()))
  }
  return fromFiles(files)
}
export async function fromFiles(files) {
  if (files.length > 12 || [...files].reduce((n, f) => n + f.size, 0) > max)
    throw Error('文件数量或体积超过限制')
  const doc = { bodies: {} },
    used = new Set()
  for (const f of files) {
    checkPath(f.webkitRelativePath || f.name)
    if (used.has(f.name)) throw Error('文件重复')
    used.add(f.name)
    if (f.name === 'meta.json')
      doc.meta = meta.parse(JSON.parse(await f.text()))
    else if (f.name.startsWith('cover.')) {
      const b = new Uint8Array(await f.arrayBuffer())
      let valid = f.name.endsWith('.png')
        ? b[0] === 137 && b[1] === 80
        : f.name.endsWith('.jpg')
          ? b[0] === 255 && b[1] === 216
          : String.fromCharCode(...b.slice(8, 12)) === 'WEBP'
      if (!valid) throw Error('封面格式无效')
      doc.cover = await new Promise((ok, fail) => {
        let r = new FileReader()
        r.onload = () => ok({ name: f.name, data: r.result })
        r.onerror = fail
        r.readAsDataURL(f)
      })
    } else doc.bodies[f.name.slice(0, 2)] = await f.text()
  }
  if (!doc.meta) throw Error('缺少 meta.json')
  aligned(doc.bodies)
  return doc
}
export async function pack(doc) {
  const p = meta.parse(doc.meta)
  aligned(doc.bodies)
  const zip = new JSZip(),
    dir = zip.folder(p.id)
  dir.file('meta.json', JSON.stringify(p, null, 2))
  for (const l of ['kk', 'zh', 'en']) dir.file(l + '.md', doc.bodies[l])
  if (doc.cover)
    dir.file(doc.cover.name, doc.cover.data.split(',')[1], { base64: true })
  return zip.generateAsync({ type: 'blob' })
}
