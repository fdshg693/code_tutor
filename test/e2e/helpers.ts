// E2E テスト用のヘルパー関数とユーティリティ

import { type Page, expect } from '@playwright/test'
import bcrypt from 'bcrypt'
import { database } from '../../server/utils/db/database-factory'

/**
 * E2Eテスト用のメール検証済みユーザーをDBに用意する
 */
export async function ensureVerifiedTestUser(
  email = TEST_DATA.validEmail,
  password = TEST_DATA.validPassword,
  username = 'E2Eテストユーザー',
) {
  const passwordHash = await bcrypt.hash(password, 10)
  const existingUser = await database.getUserByEmail(email)

  if (existingUser) {
    await database.updateUser(existingUser.id, {
      username,
      password_hash: passwordHash,
    })
    if (!existingUser.email_verified) {
      await database.verifyUserEmail(existingUser.id)
    }
    return existingUser
  }

  return await database.createUser(email, username, passwordHash, false, true)
}

/**
 * ログイン状態をセットアップする
 */
export async function mockAuthentication(
  page: Page,
  credentials?: { email?: string, password?: string, username?: string },
) {
  const email = credentials?.email ?? TEST_DATA.validEmail
  const password = credentials?.password ?? TEST_DATA.validPassword
  const username = credentials?.username ?? 'E2Eテストユーザー'

  await ensureVerifiedTestUser(email, password, username)
  await page.goto('/login')
  await page.waitForLoadState('networkidle')
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)
  await page.click('button[type="submit"]')
  await page.waitForURL('**/')
}

/**
 * ログアウト状態にする
 */
export async function clearAuthentication(page: Page) {
  await page.context().clearCookies()
}

/**
 * ページが完全に読み込まれるまで待つ
 */
export async function waitForPageLoad(page: Page, timeout = 5000) {
  try {
    await page.waitForLoadState('domcontentloaded', { timeout })
  }
  catch {
    // continue
  }
  await page.waitForTimeout(500)
}

/**
 * レスポンシブデザインのテスト用ビューポートサイズ
 */
export const VIEWPORT_SIZES = {
  mobile: { width: 375, height: 667 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1280, height: 720 },
  large: { width: 1920, height: 1080 },
}

/**
 * レスポンシブテストを実行
 */
export async function testResponsiveLayout(page: Page, testFn: (page: Page) => Promise<void>) {
  for (const [size, viewport] of Object.entries(VIEWPORT_SIZES)) {
    await page.setViewportSize(viewport)
    await page.waitForTimeout(500)

    try {
      await testFn(page)
    }
    catch (error) {
      throw new Error(`Responsive test failed at ${size} (${viewport.width}x${viewport.height}): ${error}`, { cause: error })
    }
  }
}

/**
 * 日本語テキストが正しく表示されているかチェック
 */
export async function checkJapaneseText(page: Page, expectedTexts: string[]) {
  for (const text of expectedTexts) {
    await expect(page.locator(`text=${text}`).first()).toBeVisible()
  }
}

/**
 * テストデータ
 */
export const TEST_DATA = {
  validEmail: 'test@example.com',
  validPassword: 'password123',
  invalidEmail: 'invalid-email',
  invalidPassword: 'wrong',

  japaneseTexts: [
    '実践型コードレビュー演習プラットフォーム',
    'ログイン',
    '新規登録',
  ],
}
