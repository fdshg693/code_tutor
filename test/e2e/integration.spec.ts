import { test, expect } from '@playwright/test'
import {
  mockAuthentication,
  clearAuthentication,
  waitForPageLoad,
  testResponsiveLayout,
  checkJapaneseText,
} from './helpers'

test.describe('統合ワークフロー', () => {
  test('完全なユーザージャーニー: 未認証→ログインリダイレクト→認証→マイプロフィール→ホーム', async ({ page }) => {
    // ステップ1: ホームページから開始
    await page.goto('/')
    await waitForPageLoad(page)

    await checkJapaneseText(page, ['実践型コードレビュー演習プラットフォーム', 'ログイン'])

    // ステップ2: 保護されたページ（プロフィール）へのアクセス試行（未認証）
    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page).toHaveURL(/\/login/)

    // ステップ3: 認証プロセスの実行
    await mockAuthentication(page)

    // ステップ4: 認証後のプロフィールページアクセス
    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    // ステップ5: 認証状態でのホームページアクセス
    await page.goto('/')
    await waitForPageLoad(page)
    await expect(page.locator('[data-testid="home-auth-badge"]')).toHaveText('ログイン中')
  })

  test('マルチページナビゲーションフロー', async ({ page }) => {
    const pages = [
      { path: '/', expectedElement: '[data-testid="home-review-cases"]' },
      { path: '/reviews', expectedElement: '[data-testid="review-case-list"]' },
      { path: '/login', expectedElement: 'h1:has-text("ログイン")' },
      { path: '/register', expectedElement: 'form input[type="email"]' },
    ]

    for (const pageInfo of pages) {
      await page.goto(pageInfo.path)
      await waitForPageLoad(page)

      await expect(page).toHaveURL(pageInfo.path)
      await expect(page.locator(pageInfo.expectedElement)).toBeVisible()
    }
  })

  test('エラーハンドリングとリカバリー', async ({ page }) => {
    await page.goto('/nonexistent-page')
    await waitForPageLoad(page)

    await page.goto('/')
    await waitForPageLoad(page)
    await expect(page.locator('[data-testid="home-review-cases"]')).toBeVisible()
  })

  test('パフォーマンスとアクセシビリティの基本チェック', async ({ page }) => {
    await page.goto('/')
    await waitForPageLoad(page)

    const focusableElements = page.locator('button, a, input, textarea, select')
    const count = await focusableElements.count()
    expect(count).toBeGreaterThan(0)

    await page.keyboard.press('Tab')
  })

  test('データ永続性とセッション管理', async ({ page }) => {
    await mockAuthentication(page)

    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    await page.goto('/')
    await waitForPageLoad(page)

    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    await clearAuthentication(page)

    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page).toHaveURL(/\/login/)
  })

  test('レスポンシブデザイン統合テスト', async ({ page }) => {
    await testResponsiveLayout(page, async (page) => {
      await page.goto('/')
      await waitForPageLoad(page)
      await expect(page.locator('[data-testid="home-phase1-notice"]')).toBeVisible()

      await page.goto('/login')
      await waitForPageLoad(page)
      await expect(page.locator('form input[type="email"]')).toBeVisible()
      await expect(page.locator('form input[type="password"]')).toBeVisible()
    })
  })
})
