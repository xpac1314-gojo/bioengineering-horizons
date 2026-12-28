import React, { useEffect, useState, useRef } from 'react'
import { Bookmark, Grid2X2, List, SlidersHorizontal } from 'lucide-react'
import { href, labels, names, base, cfg } from '../lib/ui'
import {
  read,
  write,
  temporary,
  savePaper,
  saveTerm,
  reset,
  importLibrary,
  download,
  updatePaper,
  remember,
} from '../lib/store'
import areas from '../data/areas.json'
import terms from '../data/terms.json'
export function useDB() {
  const [db, set] = useState({ papers: [], terms: [], queries: [] })
  useEffect(() => {
    const sync = () => set({ ...read() })
    sync()
    window.addEventListener('bh-change', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('bh-change', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])
  return db
}
export function BookmarkButton({ id, lang, term = false }) {
  const db = useDB(),
    on = term
      ? db.terms.includes(id)
      : Boolean(db.papers.find((x) => x.id === id)?.saved)
  return (
    <button
      aria-label={labels[lang].saved}
      aria-pressed={on}
      onClick={() => (term ? saveTerm(id) : savePaper(id))}
    >
      <Bookmark size={16} fill={on ? 'currentColor' : 'none'} />
    </button>
  )
}
export function Empty({ lang, kind = 'search' }) {
  return (
    <div className="empty">
      <img src={base + 'assets/illustrations/empty-' + kind + '.svg'} alt="" />
      <p>{labels[lang].empty}</p>
    </div>
  )
}
export function Paper({ p, lang }) {
  const t = labels[lang]
  return (
    <article className="paper">
      <img src={base + p.cover} alt="" loading="lazy" />
      <div>
        <small>
          {areas.find((a) => a.id === p.area).name[lang]} · {p.date.slice(0, 4)}
        </small>
        <h3>
          <a href={href(lang, 'library/' + p.id)}>{p.title[lang]}</a>
        </h3>
        <p>
          {p.authors.join(', ')} · {p.journal}
        </p>
        <small>
          {p.available
            .map((l) => (l === 'zh' ? '中文' : l.toUpperCase()))
            .join(' / ')}{' '}
          · {t.oa} · {value(p.oa, lang)}
        </small>
      </div>
      <BookmarkButton id={p.id} lang={lang} />
    </article>
  )
}
const translations = {
  article: ['Мақала', '研究论文', 'Article'],
  review: ['Шолу', '综述', 'Review'],
  resource: ['Ресурс', '资源论文', 'Resource'],
  open: ['Ашық', '开放', 'Open'],
  free: ['Еркін оқу', '免费阅读', 'Free to read'],
  closed: ['Жабық', '受限', 'Restricted'],
  unknown: ['Белгісіз', '未知', 'Unknown'],
  commentary: ['Талдау', '原创解读', 'Commentary'],
  saved: ['Сақталған күні', '收藏时间', 'Date saved'],
  list: ['Тізім', '列表', 'List'],
  grid: ['Тор', '网格', 'Grid'],
}
export const value = (s, l) =>
  translations[s]?.[['kk', 'zh', 'en'].indexOf(l)] || s
function Mark({ text, q }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  return q && i >= 0 ? (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  ) : (
    text
  )
}
export default function Browse({ lang, mode, papers = [], area = '' }) {
  const t = labels[lang],
    db = useDB(),
    [params, setParams] = useState({}),
    filterRef = useRef(null),
    [hits, setHits] = useState([]),
    [msg, setMsg] = useState(''),
    [ready, setReady] = useState(false)
  useEffect(() => {
    function sync() {
      setParams(Object.fromEntries(new URLSearchParams(location.search)))
      setReady(true)
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  function set(k, v) {
    let next = { ...params, [k]: v }
    if (k !== 'page') delete next.page
    Object.keys(next).forEach((key) => {
      if (!next[key]) delete next[key]
    })
    setParams(next)
    let url = new URL(location.href)
    url.search = new URLSearchParams(next).toString()
    history.replaceState(null, '', url)
  }
  const q = params.q || '',
    category = area || params.area || ''
  useEffect(() => {
    let active = true
    if (!q) {
      setHits([])
      return
    }
    let timer = setTimeout(async () => {
      try {
        const { find } = await import('../lib/search')
        let found = await find(q)
        if (active) setHits(found)
      } catch {
        if (active) setMsg(t.empty)
      }
    }, cfg.search.delay)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [q])
  useEffect(() => {
    if (mode === 'search' && ready && q) {
      const timer = setTimeout(() => remember(q), 800)
      return () => clearTimeout(timer)
    }
  }, [mode, ready, q])
  function select(k, title, options) {
    return (
      <label>
        {title}
        <select
          aria-label={title}
          value={params[k] || ''}
          onChange={(e) => set(k, e.target.value)}
        >
          <option value="">—</option>
          {options.map(([v, n]) => (
            <option value={v} key={v}>
              {n}
            </option>
          ))}
        </select>
      </label>
    )
  }
  const ac = areas.map((a) => [a.id, a.name[lang]]),
    qinput = (
      <input
        type="search"
        value={q}
        aria-label={t.search}
        placeholder={t.placeholder}
        onChange={(e) => set('q', e.target.value)}
      />
    ),
    searchbar = <div className="toolbar">{qinput}</div>
  if (mode === 'search') {
    const rows = hits.filter((h) => !params.kind || h.kind === params.kind)
    return (
      <>
        {searchbar}
        {select(
          'kind',
          t.filters,
          ['papers', 'areas', 'terms'].map((k) => [k, t[k]]),
        )}
        {q && rows.length ? (
          rows.map((h) => (
            <a className="lineItem" key={h.path} href={href(lang, h.path)}>
              <span>
                <Mark text={h.title[lang]} q={q} />
              </span>
              <small>{t[h.kind]}</small>
            </a>
          ))
        ) : (
          <Empty lang={lang} />
        )}
      </>
    )
  }
  if (mode === 'lexicon') {
    const rows = terms.filter(
      (x) =>
        (!category || x.area === category) &&
        (!q ||
          JSON.stringify([x.name, x.definition, x.synonyms])
            .toLowerCase()
            .includes(q.toLowerCase())),
    )
    return (
      <>
        {searchbar}
        <div className="toolbar">{select('area', t.areas, ac)}</div>
        <div className="termList">
          {rows.map((x) => (
            <div className="panel" key={x.id}>
              <small>{areas.find((a) => a.id === x.area).name[lang]}</small>
              <h3>
                <a href={href(lang, 'lexicon/' + x.id)}>{x.name[lang]}</a>
              </h3>
              <p>{x.definition[lang]}</p>
              <BookmarkButton term id={x.id} lang={lang} />
            </div>
          ))}
        </div>
        {!rows.length && <Empty lang={lang} kind="glossary" />}
      </>
    )
  }
  const collection = mode === 'collection',
    rows = papers.filter(
      (p) =>
        (!collection || db.papers.find((x) => x.id === p.id)?.saved) &&
        (!category || p.area === category) &&
        (!params.year || p.date.startsWith(params.year)) &&
        (!params.type || p.type === params.type) &&
        (!params.oa || p.oa === params.oa) &&
        (!params.scope || p.scope === params.scope) &&
        (!params.language || p.available.includes(params.language)) &&
        (!q || hits.some((h) => h.kind === 'papers' && h.id === p.id)) &&
        (!params.status ||
          db.papers.find((r) => r.id === p.id)?.status === params.status),
    )
  const sort =
    (['date', 'added', 'saved', 'relevance'].includes(params.sort)
      ? params.sort
      : null) || (collection ? 'saved' : q ? 'relevance' : 'date')
  rows.sort((a, b) =>
    sort === 'relevance'
      ? hits.findIndex((x) => x.id === a.id) -
        hits.findIndex((x) => x.id === b.id)
      : sort === 'saved'
        ? (db.papers.find((x) => x.id === b.id)?.saved || 0) -
          (db.papers.find((x) => x.id === a.id)?.saved || 0)
        : b[sort].localeCompare(a[sort]),
  )
  const page = Math.min(
      Math.max(1, Number(params.page) || 1),
      Math.max(1, Math.ceil(rows.length / cfg.library.pageSize)),
    ),
    historyRows = db.papers
      .filter((x) => x.visited)
      .sort((a, b) => b.visited - a.visited)
      .slice(0, cfg.collection.recent)
  const filters = (
    <>
      {' '}
      <b>{t.filters}</b>
      {!area && select('area', t.areas, ac)}
      {select(
        'year',
        t.year,
        [...new Set(papers.map((p) => p.date.slice(0, 4)))]
          .sort()
          .reverse()
          .map((y) => [y, y]),
      )}
      {select(
        'type',
        t.type,
        ['article', 'review', 'resource'].map((s) => [s, value(s, lang)]),
      )}
      {select('language', t.language, Object.entries(names))}
      {select(
        'oa',
        t.oa,
        ['open', 'closed', 'free', 'unknown'].map((s) => [s, value(s, lang)]),
      )}
      {select('scope', t.scope, [['commentary', value('commentary', lang)]])}
      {collection &&
        select(
          'status',
          t.status,
          ['unread', 'reading', 'read'].map((s) => [s, t[s]]),
        )}
      <button
        onClick={() => {
          history.replaceState(null, '', location.pathname)
          setParams({})
        }}
      >
        {t.clear}
      </button>
      <button className="mobileOnly" onClick={() => filterRef.current.close()}>
        {t.close}
      </button>
    </>
  )
  return (
    <>
      {collection && (
        <div className="toolbar">
          <button
            onClick={() =>
              download(
                'biohorizons.json',
                new Blob([JSON.stringify(read(), null, 2)]),
              )
            }
          >
            {t.export}
          </button>
          <label className="control">
            {t.import}
            <input
              type="file"
              accept=".json"
              hidden
              onChange={async (e) => {
                try {
                  let f = e.target.files[0]
                  if (!f) return
                  if (f.size > 2e6) throw Error('2 MB')
                  importLibrary(await f.text())
                  setMsg('✓')
                } catch (err) {
                  setMsg(String(err))
                }
                e.target.value = ''
              }}
            />
          </label>
          <button
            onClick={() => {
              if (confirm(t.confirm)) reset()
            }}
          >
            {t.clear}
          </button>
        </div>
      )}
      <div className="library">
        <aside className="filters panel">{filters}</aside>
        <dialog ref={filterRef} aria-label={t.filters} className="filterDialog">
          {filters}
        </dialog>
        <div>
          {searchbar}
          <div className="toolbar">
            <button
              className="mobileOnly"
              onClick={() => filterRef.current.showModal()}
            >
              <SlidersHorizontal size={16} />
              {t.filters}
            </button>
            {select(
              'sort',
              t.sort,
              [
                ...(collection ? ['saved'] : []),
                'date',
                'added',
                'relevance',
              ].map((k) => [k, t[k] || value(k, lang)]),
            )}
            <button
              aria-label={value('list', lang)}
              onClick={() => set('view', '')}
            >
              <List size={16} />
            </button>
            <button
              aria-label={value('grid', lang)}
              onClick={() => set('view', 'grid')}
            >
              <Grid2X2 size={16} />
            </button>
            <small>
              {rows.length} · {t.papers}
            </small>
          </div>
          <div className={params.view === 'grid' ? 'cards' : ''}>
            {rows
              .slice(
                (page - 1) * cfg.library.pageSize,
                page * cfg.library.pageSize,
              )
              .map((p) => (
                <React.Fragment key={p.id}>
                  <Paper p={p} lang={lang} />
                  {collection && (
                    <select
                      aria-label={t.status}
                      value={db.papers.find((x) => x.id === p.id).status}
                      onChange={(e) =>
                        updatePaper(p.id, { status: e.target.value })
                      }
                    >
                      {['unread', 'reading', 'read'].map((k) => (
                        <option key={k} value={k}>
                          {t[k]}
                        </option>
                      ))}
                    </select>
                  )}
                </React.Fragment>
              ))}
          </div>
          {!rows.length && (
            <Empty lang={lang} kind={collection ? 'collection' : 'search'} />
          )}
          <div className="toolbar">
            {Array.from(
              { length: Math.ceil(rows.length / cfg.library.pageSize) },
              (_, i) => (
                <button
                  key={i}
                  aria-current={page === i + 1 ? 'page' : undefined}
                  onClick={() => set('page', String(i + 1))}
                >
                  {i + 1}
                </button>
              ),
            )}
          </div>
        </div>
      </div>
      {collection && (
        <>
          <h2>{t.terms}</h2>
          {db.terms.map((id) => {
            const x = terms.find((t) => t.id === id)
            return (
              x && (
                <a
                  className="lineItem"
                  key={id}
                  href={href(lang, 'lexicon/' + id)}
                >
                  {x.name[lang]}
                </a>
              )
            )
          })}
          <h2>{t.history}</h2>
          {historyRows.map((x) => {
            let p = papers.find((p) => p.id === x.id)
            return (
              p && (
                <a
                  className="lineItem"
                  key={x.id}
                  href={href(lang, 'library/' + x.id)}
                >
                  {p.title[lang]} · {Math.round(x.progress * 100)}%
                </a>
              )
            )
          })}
        </>
      )}
      <p role="status">
        {msg ||
          (ready &&
            temporary() &&
            {
              kk: 'Уақытша сақтау',
              zh: '临时会话存储',
              en: 'Temporary session storage',
            }[lang])}
      </p>
    </>
  )
}
