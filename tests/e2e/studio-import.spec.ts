import { test, expect } from '@playwright/test'
import path from 'node:path'
test('a complete local folder can be checked, exported and imported', async ({
  page,
}) => {
  await page.goto('http://127.0.0.1:5197')
  await page
    .locator('input[webkitdirectory]')
    .setInputFiles(path.resolve('src/content/literature/genetics-reading'))
  await expect(page.getByLabel('文献 ID', { exact: true })).toHaveValue(
    'genetics-reading',
  )
  await page.getByRole('button', { name: '发布准备检查' }).click()
  await expect(page.getByRole('status')).toContainText('可准备发布')
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出文献 ZIP' }).click()
  const file = await pending
  expect(file.suggestedFilename()).toBe('genetics-reading.zip')
  const stream = await file.createReadStream(),
    chunks = []
  for await (const chunk of stream) chunks.push(chunk)
  await page
    .locator('input[accept=".zip"]')
    .setInputFiles({
      name: file.suggestedFilename(),
      mimeType: 'application/zip',
      buffer: Buffer.concat(chunks),
    })
  await expect(
    page.locator('aside button').filter({ hasText: '从碱基配对理解 DNA 结构' }),
  ).toHaveCount(2)
})
