// test/unit/server/services/verification.service.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { VerificationService } from '~/server/utils/services/verification.service'
import { database } from '~/server/utils/db/database-factory'
import type { UserData } from '~/server/utils/db/types'

vi.mock('~/server/utils/db/database-factory', () => ({
  database: {
    createVerificationToken: vi.fn(),
    getVerificationTokenByHash: vi.fn(),
    deleteVerificationTokensByUserId: vi.fn(),
    deleteExpiredVerificationTokens: vi.fn(),
    verifyUserEmail: vi.fn(),
    getUserById: vi.fn(),
  },
}))

describe('VerificationService', () => {
  let service: VerificationService

  beforeEach(() => {
    vi.clearAllMocks()
    service = new VerificationService()
  })

  it('should generate a 64-character random hex token (256-bit entropy)', () => {
    const token1 = service.generateRawToken()
    const token2 = service.generateRawToken()

    expect(token1).toHaveLength(64)
    expect(token2).toHaveLength(64)
    expect(token1).toMatch(/^[0-9a-f]{64}$/)
    expect(token1).not.toBe(token2)
  })

  it('should compute SHA-256 hash correctly', () => {
    const raw = 'test-token-123'
    const hash1 = service.hashToken(raw)
    const hash2 = service.hashToken(raw)

    expect(hash1).toHaveLength(64)
    expect(hash1).toBe(hash2)
    expect(hash1).toMatch(/^[0-9a-f]{64}$/)
  })

  it('should create token, save hash to DB, and return raw token with expiration', async () => {
    const userId = 10
    const result = await service.createToken(userId, 24)

    expect(result.rawToken).toHaveLength(64)
    expect(result.expiresAt).toBeDefined()
    expect(new Date(result.expiresAt).getTime()).toBeGreaterThan(Date.now())

    expect(database.createVerificationToken).toHaveBeenCalledWith(
      userId,
      service.hashToken(result.rawToken),
      result.expiresAt,
    )
  })

  it('should verify valid token successfully and mark email as verified', async () => {
    const rawToken = service.generateRawToken()
    const tokenHash = service.hashToken(rawToken)
    const futureDate = new Date(Date.now() + 3600 * 1000).toISOString()

    const mockUser: UserData = {
      id: 5,
      email: 'user@example.com',
      username: 'testuser',
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      email_verified: false,
    }

    const mockUpdatedUser: UserData = {
      ...mockUser,
      email_verified: true,
      email_verified_at: new Date().toISOString(),
    }

    vi.mocked(database.getVerificationTokenByHash).mockResolvedValue({
      id: 1,
      user_id: 5,
      token_hash: tokenHash,
      expires_at: futureDate,
      created_at: new Date().toISOString(),
    })

    vi.mocked(database.getUserById)
      .mockResolvedValueOnce(mockUser)
      .mockResolvedValueOnce(mockUpdatedUser)

    vi.mocked(database.verifyUserEmail).mockResolvedValue(true)

    const result = await service.verifyToken(rawToken)

    expect(result.success).toBe(true)
    expect(result.user?.email_verified).toBe(true)
    expect(database.verifyUserEmail).toHaveBeenCalledWith(5)
  })

  it('should reject invalid or unknown token', async () => {
    vi.mocked(database.getVerificationTokenByHash).mockResolvedValue(null)

    const result = await service.verifyToken('invalid-non-existent-token')

    expect(result.success).toBe(false)
    expect(result.message).toContain('無効')
    expect(database.verifyUserEmail).not.toHaveBeenCalled()
  })

  it('should reject expired token and clean it up', async () => {
    const rawToken = service.generateRawToken()
    const tokenHash = service.hashToken(rawToken)
    const pastDate = new Date(Date.now() - 3600 * 1000).toISOString()

    vi.mocked(database.getVerificationTokenByHash).mockResolvedValue({
      id: 1,
      user_id: 5,
      token_hash: tokenHash,
      expires_at: pastDate,
      created_at: new Date(Date.now() - 7200 * 1000).toISOString(),
    })

    const result = await service.verifyToken(rawToken)

    expect(result.success).toBe(false)
    expect(result.message).toContain('期限')
    expect(database.deleteVerificationTokensByUserId).toHaveBeenCalledWith(5)
    expect(database.verifyUserEmail).not.toHaveBeenCalled()
  })

  it('should cleanup expired tokens via database adapter', async () => {
    vi.mocked(database.deleteExpiredVerificationTokens).mockResolvedValue(3)

    const deletedCount = await service.cleanupExpiredTokens()

    expect(deletedCount).toBe(3)
    expect(database.deleteExpiredVerificationTokens).toHaveBeenCalled()
  })
})
