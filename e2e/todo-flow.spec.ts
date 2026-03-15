import { expect, test } from '@playwright/test'

test('todo full flow with style constraints', async ({ page }) => {
  await page.goto('/')

  await page.getByTestId('input-title').fill('完成文件與實作')
  await page.getByTestId('input-description').fill('先文件後實作，且功能先測試')
  await page.getByTestId('select-priority').selectOption('high')
  await page.getByTestId('create-submit').click()

  const card = page.locator('[data-testid^="task-"]').first()
  await expect(card).toBeVisible()

  await card.getByRole('button', { name: '開始' }).click()
  await expect(card.getByText('in_progress')).toBeVisible()

  await card.getByRole('button', { name: '暫停' }).click()
  await expect(card.getByText('paused')).toBeVisible()

  await card.getByRole('button', { name: '續作' }).click()
  await expect(card.getByText('in_progress')).toBeVisible()

  await card.getByRole('button', { name: '完成' }).click()
  await expect(card.getByText('completed')).toBeVisible()

  await card.getByRole('button', { name: '重開' }).click()
  await expect(card.getByText('in_progress')).toBeVisible()

  await page.getByTestId('select-classifyBy').selectOption('completedAt')
  await page.getByRole('button', { name: '重新整理' }).click()
  await expect(page.getByText('目前沒有任務')).toBeVisible()

  await page.getByTestId('select-groupUnit').selectOption('month')
  await page.getByTestId('select-classifyBy').selectOption('createdAt')
  await page.getByRole('button', { name: '重新整理' }).click()
  await expect(page.locator('[data-testid^="group-"]').first()).toBeVisible()

  const cssViolations = await page.evaluate(() => {
    const all = Array.from(document.querySelectorAll<HTMLElement>('*'))
    const violations: string[] = []

    for (const el of all) {
      const style = getComputedStyle(el)
      const bgImage = style.backgroundImage?.toLowerCase() ?? ''
      if (bgImage.includes('gradient')) {
        violations.push(`gradient:${el.tagName.toLowerCase()}`)
      }
    }

    return violations
  })

  expect(cssViolations).toEqual([])
})

