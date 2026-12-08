import { test, expect } from '@playwright/test'
import {
  mockAuthentication,
  clearAuthentication,
  waitForPageLoad,
  navigateToFirstSqlQuestion,
  testResponsiveLayout,
  checkJapaneseText,
  TEST_DATA,
} from './helpers'

test.describe('統合ワークフロー', () => {
  test('完全なユーザージャーニー: 未認証→認証→SQL学習→クイズ→マイページ', async ({ page }) => {
    // ステップ1: ホームページから開始
    await page.goto('/')
    await waitForPageLoad(page)

    // 基本的な日本語UIが表示されていることを確認
    await checkJapaneseText(page, ['SQL問題一覧', 'クイズ'])

    // ステップ2: SQL学習ワークフロー（未認証でもアクセス可能）
    if (await navigateToFirstSqlQuestion(page)) {
      // SQLエディターが存在することを確認
      const sqlEditor = page.locator('textarea')
      if (await sqlEditor.isVisible()) {
        await sqlEditor.fill(TEST_DATA.sqlQueries.valid)

        const executeButton = page.locator('button:has-text("実行")')
        if (await executeButton.isVisible()) {
          await executeButton.click()
          await page.waitForTimeout(2000) // SQL実行結果を待つ
        }
      }

      // ホームに戻る
      await page.goto('/')
      await waitForPageLoad(page)
    }

    // ステップ3: クイズページへのアクセス
    await page.click('text=クイズ')
    await waitForPageLoad(page)
    await expect(page).toHaveURL('/quiz')
    await expect(page.locator('.quiz-page')).toBeVisible()

    // ホームに戻る
    await page.goto('/')
    await waitForPageLoad(page)

    // ステップ4: 保護されたページ（プロフィール）へのアクセス試行（未認証）
    await page.goto('/profile')
    await waitForPageLoad(page)

    // ログインページにリダイレクトされることを確認
    await expect(page).toHaveURL(/\/login/)

    // ステップ5: 認証プロセスのシミュレーション
    await mockAuthentication(page)

    // ステップ6: 認証後のプロフィールページアクセス
    await page.goto('/profile')
    await waitForPageLoad(page)

    // プロフィールが正常に表示されることを確認
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    // ステップ7: 認証状態での他のページアクセス
    await page.goto('/')
    await waitForPageLoad(page)
    await expect(page.locator('text=SQL問題一覧')).toBeVisible()

    await page.goto('/quiz')
    await waitForPageLoad(page)
    await expect(page.locator('.quiz-page')).toBeVisible()
  })

  test('マルチページナビゲーションフロー', async ({ page }) => {
    // 各主要ページを順番に訪問し、ナビゲーションが機能することを確認
    const pages = [
      { path: '/', expectedElement: 'text=SQL問題一覧' },
      { path: '/quiz', expectedElement: '.quiz-page' },
      { path: '/sql/allTables', expectedElement: null }, // 動的コンテンツのため要素指定なし
      { path: '/sql/explanation', expectedElement: null },
      { path: '/login', expectedElement: 'h1:has-text("ログイン")' },
    ]

    for (const pageInfo of pages) {
      await page.goto(pageInfo.path)
      await waitForPageLoad(page)

      // URLが正しいことを確認
      await expect(page).toHaveURL(pageInfo.path)

      // 指定された要素が存在する場合は確認
      if (pageInfo.expectedElement) {
        await expect(page.locator(pageInfo.expectedElement)).toBeVisible()
      }
    }
  })

  test('エラーハンドリングとリカバリー', async ({ page }) => {
    // 存在しないページへのアクセス
    await page.goto('/nonexistent-page')
    await waitForPageLoad(page)

    // 有効なページに戻る
    await page.goto('/')
    await waitForPageLoad(page)
    await expect(page.locator('text=SQL問題一覧')).toBeVisible()

    // SQLページで無効なクエリをテスト
    if (await navigateToFirstSqlQuestion(page)) {
      const sqlEditor = page.locator('textarea')
      if (await sqlEditor.isVisible()) {
        await sqlEditor.fill(TEST_DATA.sqlQueries.invalid)

        const executeButton = page.locator('button:has-text("実行")')
        if (await executeButton.isVisible()) {
          await executeButton.click()
          await page.waitForTimeout(2000)
        }
      }
    }
  })

  test('パフォーマンスとアクセシビリティの基本チェック', async ({ page }) => {
    await page.goto('/')
    await waitForPageLoad(page)

    // 基本的なアクセシビリティチェック
    const focusableElements = page.locator('button, a, input, textarea, select')
    const count = await focusableElements.count()
    expect(count).toBeGreaterThan(0)

    // キーボードナビゲーションの基本テスト
    await page.keyboard.press('Tab')
  })

  test('データ永続性とセッション管理', async ({ page }) => {
    // 認証状態をセット
    await mockAuthentication(page)

    // プロフィールページにアクセス
    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    // 別のページに移動
    await page.goto('/')
    await waitForPageLoad(page)

    // 再びプロフィールページに戻る
    await page.goto('/profile')
    await waitForPageLoad(page)

    // セッション/状態が保持されているか確認
    await expect(page.locator('h1:has-text("マイプロフィール")')).toBeVisible()

    // 認証解除
    await clearAuthentication(page)

    // 保護されたページにアクセスしてリダイレクトを確認
    await page.goto('/profile')
    await waitForPageLoad(page)
    await expect(page).toHaveURL(/\/login/)
  })

  test('レスポンシブデザイン統合テスト', async ({ page }) => {
    await testResponsiveLayout(page, async (page) => {
      // ホームページでのレスポンシブテスト
      await page.goto('/')
      await waitForPageLoad(page)

      await expect(page.locator('text=SQL問題一覧')).toBeVisible()
      await expect(page.locator('text=クイズ')).toBeVisible()

      // クイズページでのレスポンシブテスト
      await page.goto('/quiz')
      await waitForPageLoad(page)

      await expect(page.locator('.quiz-page')).toBeVisible()

      // 認証フローでのレスポンシブテスト
      await page.goto('/login')
      await waitForPageLoad(page)

      await expect(page.locator('form input[type="email"]')).toBeVisible()
      await expect(page.locator('form input[type="password"]')).toBeVisible()
    })
  })

  test('並行処理とコンポーネント相互作用', async ({ page }) => {
    // クイズページの複数コンポーネントが正常に動作することを確認
    await page.goto('/quiz')
    await waitForPageLoad(page)

    // 3つのコンポーネントエリアが表示されることを確認
    const componentAreas = page.locator('.quiz-content .flex-1')
    await expect(componentAreas).toHaveCount(3)

    // 各コンポーネントが独立して動作することを確認
    for (let i = 0; i < 3; i++) {
      const area = componentAreas.nth(i)
      await expect(area).toBeVisible()

      // 各エリア内のインタラクティブ要素を確認
      const interactiveElements = area.locator('button, input, textarea')
      const elementCount = await interactiveElements.count()

      if (elementCount > 0) {
        await expect(interactiveElements.first()).toBeVisible()
      }
    }
  })
})
