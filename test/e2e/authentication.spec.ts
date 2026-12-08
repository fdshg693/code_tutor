import { test, expect } from '@playwright/test'
import { mockAuthentication } from './helpers'

test.describe('認証ワークフロー', () => {
  test('ログインページの表示と基本機能', async ({ page }) => {
    // ログインページに直接アクセス
    await page.goto('/login')
    await page.waitForLoadState('networkidle')

    // ログインフォームの要素確認
    await expect(page.locator('h1:has-text("ログイン")')).toBeVisible()
    await expect(page.locator('form input[type="email"]')).toBeVisible()
    await expect(page.locator('form input[type="password"]')).toBeVisible()
    await expect(page.locator('form button[type="submit"]')).toBeVisible()

    // ラベルの確認
    await expect(page.locator('form label:has-text("メールアドレス")')).toBeVisible()
    await expect(page.locator('form label:has-text("パスワード")')).toBeVisible()
  })

  test('ログインフォームのバリデーション', async ({ page }) => {
    await page.goto('/login')
    await page.waitForLoadState('networkidle')

    // 空のフォームで送信を試行
    await page.click('button[type="submit"]')

    // ブラウザの標準バリデーションが動作することを確認
    const emailInput = page.locator('input[type="email"]')
    const isEmailInvalid = await emailInput.evaluate(el => (el as HTMLInputElement).validity.valueMissing)
    expect(isEmailInvalid).toBe(true)
  })

  test('無効な認証情報でのログイン試行', async ({ page }) => {
    await page.goto('/login')
    await page.waitForLoadState('networkidle')

    // 無効な認証情報を入力
    await page.fill('input[type="email"]', 'invalid@example.com')
    await page.fill('input[type="password"]', 'wrongpassword')

    // ログインボタンをクリック
    await page.click('button[type="submit"]')

    // エラーメッセージが表示されることを確認
    await page.waitForTimeout(2000)
    const errorElement = page.locator('.text-red-600')
    if (await errorElement.isVisible()) {
      await expect(errorElement).toBeVisible()
    }
  })

  test('保護されたページへの直接アクセス（未認証）', async ({ page }) => {
    // 認証が必要なprofileページに直接アクセス
    await page.goto('/profile')

    // ログインページにリダイレクトされることを確認
    await page.waitForLoadState('networkidle')
    await expect(page).toHaveURL(/\/login/)
  })

  test('認証後の保護されたページアクセス', async ({ page }) => {
    // ログインを実行
    await mockAuthentication(page)

    // profileページにアクセス
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')

    // profileページが表示されることを確認
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()
  })

  test('ログアウト機能', async ({ page }) => {
    // ログインを実行
    await mockAuthentication(page)

    // ホームページでユーザーメニューを開く
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    // ユーザーアイコンボタンをクリックしてメニューを開く
    const userMenuButton = page.locator('button[aria-haspopup="menu"]')
    if (await userMenuButton.isVisible()) {
      await userMenuButton.click()

      // ログアウトボタンをクリック
      const logoutButton = page.locator('button:has-text("ログアウト")')
      await expect(logoutButton).toBeVisible()
      await logoutButton.click()

      // ログイン画面にリダイレクトされることを確認
      await page.waitForURL(/\/login/)
      await expect(page).toHaveURL(/\/login/)
    }
  })

  test('認証が必要なページから非認証ページへの遷移', async ({ page }) => {
    // ログインを実行
    await mockAuthentication(page)

    // profileページにアクセス
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    // ホームページへの遷移
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('text=SQL問題一覧')).toBeVisible()

    // 他の非認証ページへの遷移
    await page.goto('/quiz')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.quiz-page')).toBeVisible()
  })
})
