import { href, labels, cfg, type Lang } from './ui'
import { read, write, remember } from './store'
export function mountSearch() {
  const root = document.querySelector<HTMLElement>('#searchbox'),
    l = root.dataset.lang as Lang,
    t = labels[l]
  root.replaceChildren()
  const h = document.createElement('h2')
  h.textContent = t.search
  const input = document.createElement('input')
  input.type = 'search'
  input.placeholder = t.placeholder
  input.setAttribute('aria-label', t.search)
  const list = document.createElement('div')
  list.className = 'searchResults'
  root.append(h, input, list)
  input.focus()
  let current = -1,
    timer: number,
    rev = 0
  function button(name: string, fn: () => void) {
    const b = document.createElement('button')
    b.textContent = name
    b.onclick = fn
    list.append(b)
  }
  function defaults() {
    list.replaceChildren()
    for (const [title, queries] of [
      [t.recent, read().queries],
      [t.popular, ['DNA', 'Protein', 'BLAST']],
    ] as [string, string[]][]) {
      if (!queries.length) continue
      const h = document.createElement('h3')
      h.textContent = title
      list.append(h)
      queries.forEach((q) =>
        button(q, () => {
          input.value = q
          refresh()
        }),
      )
    }
    if (read().queries.length)
      button(t.clear, () => {
        write({ ...read(), queries: [] })
        defaults()
      })
  }
  async function refresh() {
    const token = ++rev,
      q = input.value.trim()
    current = -1
    if (!q) {
      defaults()
      return
    }
    try {
      const { find } = await import('./search'),
        res = await find(q)
      if (token !== rev) return
      list.replaceChildren()
      if (!res.length) list.textContent = t.empty
      for (const r of res.slice(0, 7)) {
        const a = document.createElement('a')
        a.href = href(l, r.path)
        a.textContent = r.title[l]
        const small = document.createElement('small')
        small.textContent = t[r.kind]
        a.append(small)
        a.onclick = () => remember(q)
        list.append(a)
      }
      const a = document.createElement('a')
      a.href = href(l, 'search') + '?q=' + encodeURIComponent(q)
      a.textContent = t.all + ' →'
      a.onclick = () => remember(q)
      list.append(a)
    } catch {
      list.textContent = t.empty
    }
  }
  defaults()
  input.oninput = () => {
    rev++
    clearTimeout(timer)
    timer = window.setTimeout(refresh, cfg.search.delay)
  }
  input.onkeydown = (e) => {
    const links = [...list.querySelectorAll('a')]
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!links.length) return
      current =
        (current + (e.key === 'ArrowDown' ? 1 : -1) + links.length) %
        links.length
      links.forEach((a, i) => a.classList.toggle('selected', i === current))
    }
    if (e.key === 'Enter' && input.value) {
      e.preventDefault()
      remember(input.value)
      location.href =
        links[current]?.href ||
        href(l, 'search') + '?q=' + encodeURIComponent(input.value)
    }
  }
}
