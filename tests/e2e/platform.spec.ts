import { test, expect } from '@playwright/test'
test('navigation, search and explicit language', async ({ page }) => {
  await page.goto('/en/')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(
    'Horizons',
  )
  await page.keyboard.press('Control+k')
  const search = page.getByRole('searchbox')
  await search.fill('10.1038/171737a0')
  await expect(
    page.locator('dialog[open] .searchResults a').first(),
  ).toContainText('double helix')
  await search.press('ArrowDown')
  await search.press('Enter')
  await expect(page).toHaveURL(/genetics-reading/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
})
test('reader comparison, citation and saved collection', async ({ page }) => {
  await page.goto('/zh/library/genetics-reading/')
  await page.locator('.reader details summary').click()
  await page.getByLabel('English', { exact: true }).check()
  await expect(page.locator('#context .prose')).toHaveCount(2)
  await page.getByRole('button', { name: '收藏', exact: true }).click()
  await page.getByRole('button', { name: '引用', exact: true }).click()
  await page.locator('dialog[open] select').selectOption('BibTeX')
  await expect(page.locator('dialog[open] pre')).toContainText('171737a0')
  await page.keyboard.press('Escape')
  await page.goto('/zh/collection/')
  await expect(page.locator('.paper')).toHaveCount(1)
})
test('mobile menus, filters and term details', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/en/library/')
  await page.getByRole('button', { name: 'Filters' }).click()
  await page
    .locator('dialog[open]')
    .getByLabel('Research Areas', { exact: true })
    .selectOption('tissue')
  await page
    .locator('dialog[open]')
    .getByRole('button', { name: 'Close' })
    .click()
  await expect(page.locator('.paper')).toHaveCount(1)
  await expect(page).toHaveURL(/area=tissue/)
  await page.getByRole('button', { name: 'Menu', exact: true }).click()
  await page.locator('#menu').getByText('Bio Lexicon').click()
  await page.getByRole('searchbox').fill('染色体')
  await page.getByRole('link', { name: 'Chromosome', exact: true }).click()
  await expect(page.locator('main')).toContainText('Хромосома')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true)
})
test('Studio edits persist and Markdown preview renders', async ({ page }) => {
  await page.goto('http://127.0.0.1:5197')
  await page
    .getByLabel('Markdown', { exact: true })
    .fill('<!-- segment: context -->\n## 研究问题\n\n**测试预览**')
  await expect(page.locator('article strong')).toHaveText('测试预览')
  await page.reload()
  await expect(page.locator('article strong')).toHaveText('测试预览')
  await page.getByRole('button', { name: '检查段落' }).click()
  await expect(page.getByRole('status')).toContainText('对齐')
  await page.getByRole('button', { name: '全局配置', exact: true }).click()
  await expect(page.getByLabel('配置 JSON')).toContainText('BIOHORIZONS')
})
