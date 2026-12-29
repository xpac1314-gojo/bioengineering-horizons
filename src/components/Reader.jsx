import React, { useEffect, useState, useRef } from 'react'
import { labels, names, href, cfg, base } from '../lib/ui'
import { read, updatePaper } from '../lib/store'
import { BookmarkButton, value } from './Browse'
import terms from '../data/terms.json'
import 'katex/dist/katex.min.css'
export default function Reader({ p, lang, sections, cites, related }) {
  const t = labels[lang],
    [langs, setLangs] = useState([lang]),
    [font, setFont] = useState(cfg.reader.fontSize),
    [mode, setMode] = useState('standard'),
    [fmt, setFmt] = useState('APA'),
    [active, setActive] = useState(''),
    [progress, setProgress] = useState(0),
    [term, setTerm] = useState(null),
    [msg, setMsg] = useState(''),
    [loaded, ready] = useState(false)
  const dialog = useRef(null),
    tip = useRef(null)
  useEffect(() => {
    try {
      let opts = JSON.parse(localStorage.getItem('bh.reader') || '{}')
      if (
        Array.isArray(opts.langs) &&
        opts.langs.length &&
        opts.langs.every((l) => Object.hasOwn(names, l))
      )
        setLangs([...new Set(opts.langs)])
      if ([14, 16, 18, 20, 22].includes(opts.font)) setFont(opts.font)
      if (['standard', 'wide', 'focus'].includes(opts.mode)) setMode(opts.mode)
    } catch {}
    if (new URLSearchParams(location.search).has('parallel'))
      setLangs([
        lang,
        ...Object.keys(names)
          .filter((l) => l !== lang)
          .slice(0, 1),
      ])
    let old = read().papers.find((x) => x.id === p.id)
    updatePaper(p.id, {
      visited: Date.now(),
      status: old?.status === 'read' ? 'read' : 'reading',
    })
    if (old?.segment)
      requestAnimationFrame(() =>
        document.getElementById(old.segment)?.scrollIntoView(),
      )
    ready(true)
  }, [])
  useEffect(() => {
    if (loaded)
      try {
        localStorage.setItem('bh.reader', JSON.stringify({ langs, font, mode }))
      } catch {}
  }, [loaded, langs, font, mode])
  useEffect(() => {
    if (!loaded) return
    let timer
    function sync() {
      const items = [...document.querySelectorAll('.segment')],
        first = items[0],
        last = items.at(-1)
      if (!last) return
      const current =
          items
            .filter((x) => x.getBoundingClientRect().top < innerHeight * 0.55)
            .at(-1) || first,
        rect = last.getBoundingClientRect(),
        pct = Math.min(
          1,
          Math.max(
            0,
            (innerHeight - first.getBoundingClientRect().top) /
              (rect.bottom - first.getBoundingClientRect().top),
          ),
        )
      setActive(current.id)
      setProgress(pct)
      updatePaper(p.id, {
        segment: current.id,
        progress: pct,
        ...(pct === 1 ? { status: 'read' } : {}),
      })
    }
    function scroll() {
      clearTimeout(timer)
      timer = setTimeout(sync, 120)
    }
    window.addEventListener('scroll', scroll, { passive: true })
    scroll()
    return () => {
      window.removeEventListener('scroll', scroll)
      clearTimeout(timer)
    }
  }, [loaded])
  async function copy(v) {
    try {
      await navigator.clipboard.writeText(v)
      setMsg('✓ ' + t.copy)
    } catch {
      setMsg(v)
    }
  }
  const variant = {
    kk: ['Қалыпты', 'Кең', 'Зейін'],
    zh: ['标准', '宽屏', '专注'],
    en: ['Standard', 'Wide', 'Focus'],
  }[lang]
  const termDetail = (x) => {
    setTerm(x)
    tip.current.showModal()
  }
  return (
    <div className={'reader ' + mode}>
      <div className="progress" style={{ width: progress * 100 + '%' }} />
      <div className="eyebrow">{t.comment}</div>
      <h1>{p.title[lang]}</h1>
      <p>
        {Object.keys(names)
          .filter((l) => l !== lang)
          .map((l) => p.title[l])
          .join(' / ')}
      </p>
      <div className="panel">
        <strong>{p.original}</strong>
        <p>
          {p.authors.join(', ')} · <i>{p.journal}</i> · {p.date} · {p.volume}(
          {p.issue}), {p.pages}
        </p>
        <a className="textLink mono" href={p.source}>
          DOI {p.doi} ↗
        </a>
        <p className="muted">
          {t.scope} · {t.comment}　{t.oa} · {value(p.oa, lang)}
          <br />
          {t.review}
          <br />
          {
            {
              kk: 'Қайта пайдалану лицензиясы',
              zh: '原文转载许可',
              en: 'Original reuse license',
            }[lang]
          }{' '}
          · {p.license === 'unconfirmed' ? t.unknown : p.license}
        </p>
      </div>
      <div className="toolbar">
        <BookmarkButton id={p.id} lang={lang} />
        <button onClick={() => dialog.current.showModal()}>{t.cite}</button>
        <button onClick={() => copy(location.href)}>{t.share}</button>
      </div>
      <details>
        <summary>
          {t.tools} · {t.parallel}
        </summary>
        <div className="controls">
          {Object.entries(names).map(([k, n]) => (
            <label key={k}>
              <input
                type="checkbox"
                checked={langs.includes(k)}
                onChange={() =>
                  setLangs(
                    langs.includes(k)
                      ? langs.length > 1
                        ? langs.filter((l) => l !== k)
                        : langs
                      : [...langs, k],
                  )
                }
              />
              {n}
            </label>
          ))}
          <button
            disabled={langs.length < 2}
            aria-label={t.parallel}
            onClick={() => setLangs([...langs].reverse())}
          >
            ⇄
          </button>
          <select
            aria-label="Font size"
            value={font}
            onChange={(e) => setFont(+e.target.value)}
          >
            {[14, 16, 18, 20, 22].map((s) => (
              <option key={s} value={s}>
                {s}px
              </option>
            ))}
          </select>
          <select
            aria-label={t.tools}
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            {['standard', 'wide', 'focus'].map((v, i) => (
              <option key={v} value={v}>
                {variant[i]}
              </option>
            ))}
          </select>
        </div>
      </details>
      <aside>
        <h3>{t.contents}</h3>
        {sections.map((s) => (
          <a
            key={s.id}
            className={active === s.id ? 'active' : ''}
            href={'#' + s.id}
          >
            {s.heading[lang]}
          </a>
        ))}
      </aside>
      <figure>
        <img
          width="480"
          height="190"
          style={{ width: '100%', maxHeight: 150, objectFit: 'cover' }}
          src={base + p.cover}
          alt={p.credit}
        />
        <small>{p.credit}</small>
      </figure>
      {sections.map((s) => (
        <section
          className="segment"
          id={s.id}
          key={s.id}
          style={{
            gridTemplateColumns: 'repeat(' + langs.length + ', minmax(0,1fr))',
          }}
        >
          {(s.shared ? langs.slice(0, 1) : langs).map((l) => (
            <div
              key={l}
              lang={l}
              style={s.shared ? { gridColumn: '1 / -1' } : undefined}
            >
              <small>{names[l]}</small>
              <div
                className="prose"
                style={{ fontSize: font }}
                onClick={(e) => {
                  const id = e.target.closest('[data-term]')?.dataset.term
                  if (id) termDetail(terms.find((t) => t.id === id))
                }}
                dangerouslySetInnerHTML={{
                  __html:
                    s.html[l] ||
                    {
                      kk: 'Аударма жоқ',
                      zh: '暂无翻译',
                      en: 'Translation unavailable',
                    }[l],
                }}
              />
            </div>
          ))}
        </section>
      ))}
      <h3>{t.terms}</h3>
      <div className="pills">
        {terms
          .filter((x) => p.terms.includes(x.id))
          .map((x) => (
            <button
              title={x.definition[lang]}
              key={x.id}
              onClick={() => termDetail(x)}
            >
              {x.name[lang]}
            </button>
          ))}
      </div>
      <h3>{t.reference}</h3>
      {p.handout && <p><a className="textLink" href={base+'assets/handouts/'+p.handout}>
        {{kk:'Екі тілдегі ғылыми шолу (PDF)',zh:'阅读英哈双语导读（PDF）',en:'Read the bilingual research brief (PDF)'}[lang]} ↗
      </a></p>}
      <a href={p.source}>{cites.APA} ↗</a>
      <h3>{t.related}</h3>
      {related.map((x) => (
        <a className="lineItem" key={x.id} href={href(lang, 'library/' + x.id)}>
          {x.title[lang]}
        </a>
      ))}
      <dialog ref={dialog}>
        <form method="dialog">
          <button className="x" aria-label={t.close}>
            ×
          </button>
        </form>
        <h2>{t.cite}</h2>
        <select
          aria-label={t.cite}
          value={fmt}
          onChange={(e) => setFmt(e.target.value)}
        >
          {Object.keys(cites).map((f) => (
            <option key={f}>{f}</option>
          ))}
        </select>
        <pre>{cites[fmt]}</pre>
        {(!p.volume || !p.pages) && (
          <p>
            {
              {
                kk: 'Библиографиялық деректер толық емес',
                zh: '引用信息不完整',
                en: 'Incomplete bibliographic metadata',
              }[lang]
            }
          </p>
        )}
        <button onClick={() => copy(cites[fmt])}>{t.copy}</button>
        <small role="status">{msg}</small>
      </dialog>
      <dialog ref={tip}>
        <form method="dialog">
          <button className="x" aria-label={t.close}>
            ×
          </button>
        </form>
        {term && (
          <>
            <h2>{term.name[lang]}</h2>
            <p>{term.definition[lang]}</p>
            <a className="textLink" href={href(lang, 'lexicon/' + term.id)}>
              {t.more} →
            </a>
          </>
        )}
      </dialog>
      <p role="status">{msg}</p>
    </div>
  )
}
