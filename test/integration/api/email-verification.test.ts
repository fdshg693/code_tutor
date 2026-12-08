// test/integration/api/email-verification.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { sqliteAdapter as userDatabase } from '~/server/utils/db/sqlite-adapter'
import { authService } from '~/server/utils/services/auth.service'
import { verificationService } from '~/server/utils/services/verification.service'

describe('Email Verification Flow Integration', () => {
  const testEmail = `verify_test_${Date.now()}@example.com`
  const testUsername = 'Verify User'
  const testPassword = 'Password1234!'
  let userId: number

  beforeEach(async () => {
    // 1. サインアップ（未検証ユーザー作成）
    const hash = await authService.hashPassword(testPassword)
    const user = await userDatabase.createUser(testEmail, testUsername, hash, false, false)
    userId = user.id
  })

  afterEach(async () => {
    if (userId) {
      await userDatabase.deleteUser(userId)
    }
  })

  it('should register user with email_verified = false', async () => {
    const user = await userDatabase.getUserById(userId)
    expect(user).toBeTruthy()
    expect(user?.email_verified).toBe(false)
    expect(user?.email_verified_at).toBeUndefined()
  })

  it('should generate verification token and successfully verify account', async () => {
    // トークン生成
    const { rawToken } = await verificationService.createToken(userId, 24)
    expect(rawToken).toHaveLength(64)

    // トークン検証実行
    const verifyResult = await verificationService.verifyToken(rawToken)
    expect(verifyResult.success).toBe(true)
    expect(verifyResult.user?.id).toBe(userId)

    // DBの状態確認
    const verifiedUser = await userDatabase.getUserById(userId)
    expect(verifiedUser?.email_verified).toBe(true)
    expect(verifiedUser?.email_verified_at).toBeDefined()

    // 使用済みトークンの再利用は失敗すること
    const reuseResult = await verificationService.verifyToken(rawToken)
    expect(reuseResult.success).toBe(false)
    expect(reuseResult.message).toContain('無効')
  })

  it('should handle token expiration correctly', async () => {
    // 期限切れトークンを直接生成（過去の時間でDB登録）
    const rawToken = verificationService.generateRawToken()
    const tokenHash = verificationService.hashToken(rawToken)
    const pastDate = new Date(Date.now() - 3600 * 1000).toISOString()

    await userDatabase.createVerificationToken(userId, tokenHash, pastDate)

    const result = await verificationService.verifyToken(rawToken)
    expect(result.success).toBe(false)
    expect(result.message).toContain('期限')

    // ユーザーは未検証のままであること
    const user = await userDatabase.getUserById(userId)
    expect(user?.email_verified).toBe(false)
  })
})
