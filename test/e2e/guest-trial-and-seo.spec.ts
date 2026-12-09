import { expect, test } from '@playwright/test'
import { clearAuthentication, ensureVerifiedTestUser, mockAuthentication } from './helpers'

test.describe('Phase 2 Step 2: ゲスト体験導線・復帰リダイレクト・SEO メタ検証', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await clearAuthentication(page)
  })

  test('未ログインでトップから体験ケースへ進み、下書き保存→ログイン復帰→下書き復元ができる', async ({ page }) => {
    // 1. トップページの主 CTA からログイン不要の体験ケースへ遷移
    await page.goto('/')
    await page.waitForLoadState('networkidle')

    const guestCta = page.locator('[data-testid="home-cta-guest-trial"]')
    await expect(guestCta).toBeVisible()
    await guestCta.click()

    await expect(page).toHaveURL('/reviews/001-auth-session-race')
    await expect(page.locator('[data-testid="guest-trial-banner"]')).toBeVisible()
    await expect(page.locator('[data-testid="diff-viewer"]')).toBeVisible()
    await expect(page.locator('[data-testid="review-guest-gate"]')).toHaveCount(0)

    // 2. レビュー下書きを入力
    const draftText = 'ゲスト体験中のレビュー下書き: セッション ID のローテーション漏れを修正すべきです。'
    await page.locator('[data-testid="review-comment-textarea"]').fill(draftText)

    // 3. フォーム下部のログイン導線から redirect クエリ付きで遷移し、登録↔ログイン相互リンクでも維持されることを確認
    await page.locator('[data-testid="review-login-prompt-login"]').click()
    await expect(page).toHaveURL('/login?redirect=%2Freviews%2F001-auth-session-race')

    const toRegisterLink = page.locator('[data-testid="login-to-register-link"]')
    await expect(toRegisterLink).toHaveAttribute('href', '/register?redirect=%2Freviews%2F001-auth-session-race')
    await toRegisterLink.click()
    await expect(page).toHaveURL('/register?redirect=%2Freviews%2F001-auth-session-race')

    const toLoginLink = page.locator('[data-testid="register-to-login-link"]')
    await expect(toLoginLink).toHaveAttribute('href', '/login?redirect=%2Freviews%2F001-auth-session-race')
    await toLoginLink.click()
    await expect(page).toHaveURL('/login?redirect=%2Freviews%2F001-auth-session-race')

    // 4. 認証済みテストユーザーを作成してフォームログインし、元の体験ケースへ自動復帰＋下書き復元を確認
    const uniqueEmail = `guest-return-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
    const password = 'password123'
    await ensureVerifiedTestUser(uniqueEmail, password, '復帰検証ユーザー')

    await page.fill('input[type="email"]', uniqueEmail)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL('/reviews/001-auth-session-race', { timeout: 15000 })
    await expect(page.locator('[data-testid="review-draft-restored-notice"]')).toBeVisible()
    await expect(page.locator('[data-testid="review-comment-textarea"]')).toHaveValue(draftText)
    await expect(page.locator('[data-testid="review-submit-btn"]')).toBeVisible()
  })

  test('未ログインで体験対象外ケースにアクセスすると登録ゲートが表示され、ログイン後は閲覧可能になる', async ({ page }) => {
    await page.goto('/reviews')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('[data-testid="review-list-guest-count"]')).toBeVisible()
    expect(await page.locator('[data-testid="case-badge-guest-trial"]').count()).toBeGreaterThanOrEqual(1)
    expect(await page.locator('[data-testid="case-badge-auth-required"]').count()).toBeGreaterThanOrEqual(1)

    // 体験対象外ケース (002) へアクセス
    await page.goto('/reviews/002-invoice-approval-flow')
    await page.waitForLoadState('networkidle')

    await expect(page.locator('[data-testid="review-guest-gate"]')).toBeVisible()
    await expect(page.locator('[data-testid="diff-viewer"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="review-guest-gate-register"]')).toHaveAttribute(
      'href',
      '/register?redirect=%2Freviews%2F002-invoice-approval-flow',
    )
    await expect(page.locator('[data-testid="review-guest-gate-login"]')).toHaveAttribute(
      'href',
      '/login?redirect=%2Freviews%2F002-invoice-approval-flow',
    )

    // ログインすると同じケースの差分が表示される
    const uniqueEmail = `gate-unlock-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
    await mockAuthentication(page, {
      email: uniqueEmail,
      password: 'password123',
      username: 'ゲート解除ユーザー',
    })

    await page.goto('/reviews/002-invoice-approval-flow')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('[data-testid="review-guest-gate"]')).toHaveCount(0)
    await expect(page.locator('[data-testid="diff-viewer"]')).toBeVisible()
  })

  test('不正な外部 redirect クエリは無視されてホームへ安全に遷移する', async ({ page }) => {
    const uniqueEmail = `open-redirect-${Date.now()}-${Math.floor(Math.random() * 10000)}@example.com`
    const password = 'password123'
    await ensureVerifiedTestUser(uniqueEmail, password, 'リダイレクト検証ユーザー')

    await page.goto('/login?redirect=https%3A%2F%2Fevil.example%2Fphish')
    await page.waitForLoadState('networkidle')

    // /register リンクにも不正 redirect が引き継がれないこと
    await expect(page.locator('[data-testid="login-to-register-link"]')).toHaveAttribute('href', '/register')

    await page.fill('input[type="email"]', uniqueEmail)
    await page.fill('input[type="password"]', password)
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL('/', { timeout: 15000 })
  })

  test('主要公開ページに SEO メタタグ・OGP・canonical が出力される', async ({ page }) => {
    const routes = [
      { path: '/', expectedTitlePart: 'CodeTutor' },
      { path: '/reviews', expectedTitlePart: 'コードレビュー演習ケース一覧' },
      { path: '/reviews/001-auth-session-race', expectedTitlePart: 'ログイン時のセッションローテーション漏れ' },
    ]

    for (const target of routes) {
      await page.goto(target.path)
      await page.waitForLoadState('networkidle')

      await expect(page).toHaveTitle(new RegExp(target.expectedTitlePart))
      const description = await page.locator('meta[name="description"]').getAttribute('content')
      const ogTitle = await page.locator('meta[property="og:title"]').getAttribute('content')
      const ogImage = await page.locator('meta[property="og:image"]').getAttribute('content')
      const canonical = await page.locator('link[rel="canonical"]').getAttribute('href')

      expect(description).toBeTruthy()
      expect(ogTitle).toContain(target.expectedTitlePart)
      expect(ogImage).toMatch(/\/ogp\.png$/)
      expect(canonical).toContain(target.path)
    }
  })
})
