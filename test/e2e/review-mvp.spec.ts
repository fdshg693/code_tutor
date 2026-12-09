import { expect, test } from '@playwright/test'
import { clearAuthentication, mockAuthentication } from './helpers'

test.describe('Phase 1 コードレビュー演習 MVP 一貫フロー', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await clearAuthentication(page)
  })

  test('一覧表示（5件以上）→ 詳細のファイル切替 → ログイン後のAI採点（合格/不合格）・ブックマーク → プロフィール連携', async ({ page }) => {
    // 実 OpenAI API が有効な環境では 2回の構造化採点に 20〜40秒かかるため余裕を持たせる
    test.setTimeout(90000)

    // 1. 一覧ページで 5件以上のケースが表示されることを確認
    await page.goto('/reviews')
    await page.waitForLoadState('networkidle')

    const caseCards = page.locator('[data-testid="review-case-card"]')
    const cardCount = await caseCards.count()
    expect(cardCount).toBeGreaterThanOrEqual(5)

    // 2. ケース詳細へ遷移し、未ログイン状態でも差分閲覧・ファイル切替ができることを確認
    await page.locator('a[href="/reviews/001-auth-session-race"]').first().click()
    await expect(page).toHaveURL('/reviews/001-auth-session-race')
    await expect(page.locator('[data-testid="diff-file-list"]')).toBeVisible()
    await expect(page.locator('[data-testid="diff-viewer"]')).toBeVisible()
    await expect(page.locator('[data-testid="review-login-prompt"]')).toBeVisible()

    const initialFileName = (await page.locator('[data-testid="diff-viewer-filename"]').textContent())?.trim()
    expect(initialFileName).toBeTruthy()

    const fileItems = page.locator('[data-testid="diff-file-item"]')
    expect(await fileItems.count()).toBeGreaterThanOrEqual(2)
    await fileItems.nth(1).click()

    const switchedFileName = (await page.locator('[data-testid="diff-viewer-filename"]').textContent())?.trim()
    expect(switchedFileName).toBeTruthy()
    expect(switchedFileName).not.toBe(initialFileName)

    // 確認済みトグルが動作すること
    await page.locator('[data-testid="diff-viewer-reviewed-btn"]').click()
    await expect(page.locator('[data-testid="diff-file-reviewed-progress"]')).toContainText('確認済 1/')

    // 3. テスト用ユーザーでログインして採点・ブックマーク・プロフィール連携を検証
    const uniqueEmail = `review-mvp-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
    await mockAuthentication(page, {
      email: uniqueEmail,
      password: 'password123',
      username: 'MVP検証ユーザー',
    })

    // 4. ケース 001 で主要論点を網羅したレビューを提出し、合格（クリア記録）＆ブックマーク登録を確認
    await page.goto('/reviews/001-auth-session-race')
    await page.waitForLoadState('networkidle')

    await page.locator('[data-testid="review-comment-textarea"]').fill([
      '1. server/api/login.post.ts: 既存の session_id Cookie をログイン時に再利用しているためセッション固定攻撃（session fixation）の脆弱性があります。ログイン時に新規セッション ID を発行してください。',
      '2. server/api/login.post.ts: setCookie から httpOnly, sameSite, secure 属性が削除されており XSS によるセッション窃取や CSRF リスクがあります。',
      '3. server/utils/session.ts: SELECT 後に UPDATE/INSERT する非アトミック更新で同時ログイン競合（race condition）が起きます。',
      '4. server/api/login.post.ts: メールアドレス未登録とパスワード不一致でエラーメッセージを分けておりユーザー列挙（user enumeration）が可能です。',
    ].join('\n'))

    await page.locator('[data-testid="review-submit-btn"]').click()

    const resultPanel = page.locator('[data-testid="review-result-panel"]')
    await expect(resultPanel).toBeVisible({ timeout: 30000 })

    const scoreText = (await page.locator('[data-testid="review-result-score"]').textContent())?.trim() ?? '0'
    const passedScore = Number.parseInt(scoreText, 10)
    expect(passedScore).toBeGreaterThanOrEqual(70)
    await expect(page.locator('[data-testid="review-result-badge"]')).toContainText('合格')
    expect(await page.locator('[data-testid="review-matched-issue"]').count()).toBeGreaterThan(0)

    // ブックマークをオンにする
    const bookmarkToggle = page.locator('[data-testid="review-bookmark-toggle"]')
    await expect(bookmarkToggle).toBeVisible()
    await bookmarkToggle.click()
    await expect(bookmarkToggle).toHaveAttribute('aria-pressed', 'true')

    // 5. ケース 005 で不十分なレビューを提出し、不合格（要復習登録）を確認
    await page.goto('/reviews/005-invoice-due-date-timezone-edgecase')
    await page.waitForLoadState('networkidle')

    await page.locator('[data-testid="review-comment-textarea"]').fill('コードのインデントと変数名を見直したほうがよさそうです。')
    await page.locator('[data-testid="review-submit-btn"]').click()

    await expect(page.locator('[data-testid="review-result-panel"]')).toBeVisible({ timeout: 30000 })
    const failedScoreText = (await page.locator('[data-testid="review-result-score"]').textContent())?.trim() ?? '100'
    const failedScore = Number.parseInt(failedScoreText, 10)
    expect(failedScore).toBeLessThan(70)
    await expect(page.locator('[data-testid="review-result-badge"]')).toContainText('要改善')

    // 6. /profile でクリア履歴・ブックマーク・要復習にケースタイトルと詳細リンクが表示されることを確認
    await page.goto('/profile')
    await page.waitForLoadState('networkidle')

    // クリア履歴タブ（デフォルト表示）
    const clearedLink = page.locator('[data-testid="profile-cleared-link"][href="/reviews/001-auth-session-race"]')
    await expect(clearedLink).toBeVisible()
    await expect(clearedLink).toContainText('ログイン時のセッションローテーション漏れと認証状態の競合')

    // ブックマークタブ
    await page.locator('[data-testid="profile-tab-bookmarks"]').click()
    const bookmarkLink = page.locator('[data-testid="profile-bookmark-link"][href="/reviews/001-auth-session-race"]')
    await expect(bookmarkLink).toBeVisible()
    await expect(bookmarkLink).toContainText('ログイン時のセッションローテーション漏れと認証状態の競合')

    // 苦手・要復習タブ
    await page.locator('[data-testid="profile-tab-mistakes"]').click()
    const mistakeLink = page.locator('[data-testid="profile-mistake-link"][href="/reviews/005-invoice-due-date-timezone-edgecase"]')
    await expect(mistakeLink).toBeVisible()
    await expect(mistakeLink).toContainText('請求書の支払期限切れ判定におけるタイムゾーンずれと境界値バグ')
  })

  test('存在しないケースIDでは404ページが表示される', async ({ page }) => {
    const response = await page.goto('/reviews/non-existent-case-999')
    expect(response?.status()).toBe(404)
    await expect(page.locator('[data-testid="review-case-not-found"]')).toBeVisible()
  })
})
