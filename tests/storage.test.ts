import { beforeEach, afterEach, vi, it, expect } from 'vitest'
beforeEach(() => {
  vi.resetModules()
  const values = new Map<string, string>()
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => values.get(k) || null,
    setItem: (k: string, v: string) => values.set(k, v),
  })
})
afterEach(() => vi.unstubAllGlobals())
it('validates backups before mutating the existing collection', async () => {
  const db = await import('../src/lib/store')
  db.savePaper('sample')
  const before = JSON.stringify(db.read())
  expect(() => db.importLibrary('{"version":2}')).toThrow()
  expect(() => db.importLibrary(' '.repeat(2000001))).toThrow()
  expect(JSON.stringify(db.read())).toEqual(before)
  db.importLibrary(before)
  expect(db.read().papers).toHaveLength(1)
})
it('keeps twenty visits and ten distinct searches', async () => {
  const db = await import('../src/lib/store')
  for (let i = 1; i <= 26; i++) {
    db.updatePaper('entry-' + i, { visited: i })
    db.remember('topic ' + i)
  }
  expect(db.read().papers).toHaveLength(20)
  expect(db.read().queries).toHaveLength(10)
  db.remember('topic 25')
  expect(db.read().queries[0]).toBe('topic 25')
})
it('falls back to session memory when persistence is unavailable', async () => {
  vi.stubGlobal('localStorage', {
    getItem() {
      throw Error('unavailable')
    },
  })
  const db = await import('../src/lib/store')
  db.saveTerm('gene')
  expect(db.temporary()).toBe(true)
  expect(db.read().terms).toEqual(['gene'])
})
