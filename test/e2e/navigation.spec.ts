import { test, expect } from '@playwright/test'

test.describe('ナビゲーションワークフロー', () => {
  test('ホームページの基本コンテンツと認証導線の表示確認', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('text=CodeTutor').first()).toBeVisible()
    await expect(page.locator('[data-testid="home-review-cases"]')).toBeVisible()
    await expect(page.locator('a[href="/reviews"]').first()).toBeVisible()
    await expect(page.locator('a[href="/login"]').first()).toBeVisible()
    await expect(page.locator('a[href="/register"]').first()).toBeVisible()
  })

  test('ログインページへのナビゲーション', async ({ page }) => {
    await page.goto('/')
    await page.locator('header a[href="/login"]').first().click()

    await expect(page).toHaveURL('/login')
    await expect(page.locator('h1:has-text("ログイン")')).toBeVisible()
  })

  test('新規登録ページへのナビゲーション', async ({ page }) => {
    await page.goto('/')
    await page.locator('header a[href="/register"]').first().click()

    await expect(page).toHaveURL('/register')
    await expect(page.locator('h1')).toBeVisible()
  })
})
