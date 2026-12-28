import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import defaults from '../src/data/config.json'
import { configSchema, meta, aligned } from '../src/lib/schema.mjs'
import { render } from '../src/lib/markdown.mjs'
import { pack, unpack, fromFiles } from './archive.mjs'
import { download } from '../src/lib/store'
import 'katex/dist/katex.min.css'
import './style.css'
import ConfigFields from './ConfigFields'
const langs = ['kk', 'zh', 'en'],
  key = 'bh.studio.v1',
  fresh = () => ({
    meta: {
      id: 'draft-' + Date.now(),
      title: { kk: '', zh: '', en: '' },
      original: '',
      authors: [],
      journal: '',
      date: '',
      added: new Date().toISOString().slice(0, 10),
      area: 'genetics',
      type: 'article',
      kind: 'student-commentary',
      status: 'draft',
      source: '',
      doi: '',
      volume: '',
      issue: '',
      pages: '',
      license: 'unconfirmed',
      oa: 'unknown',
      scope: 'commentary',
      cover: 'assets/literature/literature-placeholder.webp',
      credit: 'BIOHORIZONS · illustration',
      translator: 'BIOHORIZONS',
      review: 'student',
      keywords: [],
      terms: [],
      featured: false,
    },
    bodies: Object.fromEntries(
      langs.map((l) => [
        l,
        '<!-- segment: context -->\n## ' +
          { kk: 'Зерттеу сұрағы', zh: '研究问题', en: 'Research question' }[l] +
          '\n\n',
      ]),
    ),
  })
function start() {
  try {
    let x = JSON.parse(localStorage.getItem(key))
    if (
      Array.isArray(x) &&
      x.length &&
      x.every(
        (d) =>
          d.meta?.title &&
          langs.every((l) => typeof d.bodies?.[l] === 'string'),
      )
    )
      return x
  } catch {}
  return [fresh()]
}
function App() {
  const [docs, setDocs] = useState(start),
    [idx, index] = useState(0),
    [lang, L] = useState('zh'),
    [view, V] = useState('split'),
    [html, H] = useState(''),
    [msg, M] = useState(''),
    [config, C] = useState(false),
    [conf, confSet] = useState(() => {
      try {
        return (
          localStorage.getItem('bh.studio.config') ||
          JSON.stringify(defaults, null, 2)
        )
      } catch {
        return JSON.stringify(defaults, null, 2)
      }
    }),
    [raw, R] = useState(null)
  const doc = docs[idx],
    p = doc.meta
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(docs))
    } catch {
      M('浏览器存储不可用，当前修改仅保留在会话中。请导出备份。')
    }
  }, [docs])
  useEffect(() => {
    let active = true
    render(doc.bodies[lang]).then((h) => {
      if (active) H(h)
    })
    return () => {
      active = false
    }
  }, [doc, lang])
  function edit(next) {
    setDocs(docs.map((x, i) => (i === idx ? next : x)))
    M('')
    R(null)
  }
  function change(k, v) {
    edit({ ...doc, meta: { ...p, [k]: v } })
  }
  function body(s) {
    edit({ ...doc, bodies: { ...doc.bodies, [lang]: s } })
  }
  function add(d) {
    setDocs([...docs, d])
    index(docs.length)
    R(null)
    M('')
  }
  async function act(fn) {
    try {
      await fn()
    } catch (e) {
      M(String(e.message || e))
    }
  }
  function validate() {
    meta.parse(p)
    aligned(doc.bodies)
    if (docs.some((d, i) => i !== idx && d.meta.id === p.id))
      throw Error('草稿 ID 重复')
  }
  function saveConfig() {
    let val = configSchema.parse(JSON.parse(conf))
    localStorage.setItem('bh.studio.config', JSON.stringify(val))
    return val
  }
  return (
    <>
      <header>
        <b>BIOHORIZONS</b>
        <span>Content Studio</span>
        <small>本机工作区</small>
      </header>
      <main>
        <aside>
          <button onClick={() => C(false)}>文献草稿</button>
          <button onClick={() => C(true)}>全局配置</button>
          <hr />
          {docs.map((d, i) => (
            <button
              aria-pressed={idx === i && !config}
              key={i}
              onClick={() => {
                index(i)
                C(false)
                R(null)
                M('')
              }}
            >
              {d.meta.title.zh || d.meta.id}
            </button>
          ))}
          <button
            onClick={() => {
              add(fresh())
              C(false)
            }}
          >
            ＋ 新建草稿
          </button>
        </aside>
        <section>
          <h1>{config ? '全局配置' : '文献编辑'}</h1>
          {config ? (
            <>
              <p>
                编辑 12 个分区。将导出的配置放入 src/data/config.json
                后重新构建。
              </p>
              <ConfigFields raw={conf} onChange={confSet} />
              <textarea
                aria-label="配置 JSON"
                rows="23"
                value={conf}
                onChange={(e) => confSet(e.target.value)}
              />
              <div>
                <button
                  onClick={() =>
                    act(() => {
                      saveConfig()
                      M('配置已保存到本机')
                    })
                  }
                >
                  校验并保存
                </button>
                <button
                  onClick={() =>
                    act(() =>
                      download(
                        'config.json',
                        new Blob([JSON.stringify(saveConfig(), null, 2)]),
                      ),
                    )
                  }
                >
                  导出配置
                </button>
                <label>
                  导入配置
                  <input
                    type="file"
                    accept=".json"
                    onChange={(e) =>
                      act(async () => {
                        let f = e.target.files[0]
                        if (f.size > 100000) throw Error('文件过大')
                        confSet(
                          JSON.stringify(
                            configSchema.parse(JSON.parse(await f.text())),
                            null,
                            2,
                          ),
                        )
                      })
                    }
                  />
                </label>
                <button
                  onClick={() => confSet(JSON.stringify(defaults, null, 2))}
                >
                  恢复默认
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="bar">
                <button
                  onClick={() =>
                    add({
                      ...structuredClone(doc),
                      meta: {
                        ...p,
                        id: 'draft-' + Date.now(),
                        status: 'draft',
                      },
                    })
                  }
                >
                  复制草稿
                </button>
                <button
                  onClick={() => {
                    if (confirm('删除此本机草稿？')) {
                      let next = docs.filter((_, i) => i !== idx)
                      setDocs(next.length ? next : [fresh()])
                      index(0)
                      R(null)
                    }
                  }}
                >
                  删除草稿
                </button>
                <label>
                  导入 ZIP
                  <input
                    type="file"
                    accept=".zip"
                    onChange={(e) =>
                      act(async () => add(await unpack(e.target.files[0])))
                    }
                  />
                </label>
                <label>
                  导入文件夹
                  <input
                    type="file"
                    webkitdirectory=""
                    multiple
                    onChange={(e) =>
                      act(async () => add(await fromFiles(e.target.files)))
                    }
                  />
                </label>
              </div>
              <div className="fields">
                {['id', 'original', 'journal', 'date', 'doi', 'source'].map(
                  (k, i) => (
                    <label key={k}>
                      {
                        [
                          '文献 ID',
                          '原始论文标题',
                          '期刊',
                          '发表日期',
                          'DOI',
                          '原文链接',
                        ][i]
                      }
                      <input
                        value={p[k]}
                        onChange={(e) => change(k, e.target.value)}
                      />
                    </label>
                  ),
                )}
                <label>
                  作者（每行一位）
                  <textarea
                    rows="2"
                    value={p.authors.join('\n')}
                    onChange={(e) =>
                      change('authors', e.target.value.split('\n'))
                    }
                  />
                </label>
              </div>
              <details>
                <summary>完整元数据 · JSON</summary>
                <textarea
                  aria-label="元数据 JSON"
                  rows="12"
                  value={raw ?? JSON.stringify(p, null, 2)}
                  onChange={(e) => R(e.target.value)}
                />
                <button
                  onClick={() =>
                    act(() => {
                      edit({
                        ...doc,
                        meta: meta.parse(JSON.parse(raw ?? JSON.stringify(p))),
                      })
                      M('元数据已应用')
                    })
                  }
                >
                  应用元数据
                </button>
              </details>
              <div className="bar">
                {langs.map((l) => (
                  <button
                    key={l}
                    aria-pressed={lang === l}
                    onClick={() => L(l)}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
                <select
                  aria-label="视图"
                  value={view}
                  onChange={(e) => V(e.target.value)}
                >
                  <option value="split">分屏预览</option>
                  <option value="edit">Markdown 编辑</option>
                  <option value="preview">完整预览</option>
                </select>
              </div>
              <label>
                当前语言标题
                <input
                  value={p.title[lang]}
                  onChange={(e) =>
                    change('title', { ...p.title, [lang]: e.target.value })
                  }
                />
              </label>
              <div className="bar">
                {Object.entries({
                  段落: '<!-- segment: next -->\n## Heading',
                  表格: '| A | B |\n| --- | --- |\n| 1 | 2 |',
                  公式: '$$\nx^2\n$$',
                  图片: '![说明](https://example.org/figure.webp)',
                  参考文献: '[原始来源](' + p.source + ')',
                }).map(([name, s]) => (
                  <button
                    key={name}
                    onClick={() => body(doc.bodies[lang] + '\n\n' + s + '\n')}
                  >
                    {name}
                  </button>
                ))}
              </div>
              <div className={'editor ' + view}>
                {view !== 'preview' && (
                  <textarea
                    aria-label="Markdown"
                    rows="14"
                    value={doc.bodies[lang]}
                    onChange={(e) => body(e.target.value)}
                  />
                )}
                {view !== 'edit' && (
                  <article dangerouslySetInnerHTML={{ __html: html }} />
                )}
              </div>
              <label>
                封面（WebP、PNG、JPEG，最大 1 MiB）
                <input
                  type="file"
                  accept="image/webp,image/png,image/jpeg"
                  onChange={(e) =>
                    act(async () => {
                      let f = e.target.files[0],
                        ext = {
                          'image/png': 'png',
                          'image/jpeg': 'jpg',
                          'image/webp': 'webp',
                        }[f.type]
                      if (!ext || f.size > 1048576)
                        throw Error('封面类型或大小无效')
                      let bitmap = await createImageBitmap(f)
                      bitmap.close()
                      let data = await new Promise((ok) => {
                        let r = new FileReader()
                        r.onload = () => ok(r.result)
                        r.readAsDataURL(f)
                      })
                      edit({
                        ...doc,
                        meta: {
                          ...p,
                          cover: 'assets/literature/' + p.id + '.' + ext,
                        },
                        cover: { name: 'cover.' + ext, data },
                      })
                    })
                  }
                />
              </label>
              {doc.cover && (
                <img width="130" src={doc.cover.data} alt="草稿封面" />
              )}
              <div className="bar">
                <button
                  onClick={() =>
                    act(() => {
                      aligned(doc.bodies)
                      M('三语段落 ID 对齐')
                    })
                  }
                >
                  检查段落
                </button>
                <button
                  onClick={() =>
                    act(() => {
                      validate()
                      M('可准备发布。当前仅为本机草稿。')
                    })
                  }
                >
                  发布准备检查
                </button>
                <button
                  onClick={() =>
                    act(async () => {
                      validate()
                      download(p.id + '.zip', await pack(doc))
                      M('ZIP 已导出。发布需提交源文件并通过部署工作流。')
                    })
                  }
                >
                  导出文献 ZIP
                </button>
              </div>
            </>
          )}
          <output role="status">{msg}</output>
        </section>
      </main>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
