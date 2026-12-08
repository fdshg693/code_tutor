// test/unit/server/ai-quota.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import {
  AI_QUOTA_LIMITS,
  calculateNextResetTime,
  getAiQuotaStatus,
  assertAiQuotaAvailable,
  consumeAiQuotaAfterSuccess,
} from '~/server/utils/ai/quota'
import { BaseDatabaseAdapter } from '~/server/utils/db/base-adapter'
import type { IDatabaseAdapter, QueryResult } from '~/server/utils/db/interfaces'
import type { UserData } from '~/server/utils/db/types'

class InMemorySqliteAdapter extends BaseDatabaseAdapter {
  private db: Database.Database

  constructor() {
    super()
    this.db = new Database(':memory:')
  }

  async init(): Promise<void> {
    await this.initSchema()
  }

  protected async queryOne<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
    const row = this.db.prepare(sql).get(...params)
    return (row as T) ?? null
  }

  protected async queryAll<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    return this.db.prepare(sql).all(...params) as T[]
  }

  protected async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
    const result = this.db.prepare(sql).run(...params)
    return {
      rowsAffected: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    }
  }

  protected async execRaw(sql: string): Promise<void> {
    this.db.exec(sql)
  }

  close(): void {
    this.db.close()
  }
}

describe('AI Usage Quota Guard & Reset Logic', () => {
  let mockAdapter: IDatabaseAdapter

  beforeEach(() => {
    mockAdapter = {
      createUser: vi.fn(),
      getUserByEmail: vi.fn(),
      getUserById: vi.fn(),
      getUserByStripeCustomerId: vi.fn(),
      getAllUsers: vi.fn(),
      updateUser: vi.fn(),
      consumeAiQuotaAtomically: vi.fn(),
      deleteUser: vi.fn(),
      saveProgress: vi.fn(),
      getUserProgress: vi.fn(),
      clearUserProgress: vi.fn(),
      addBookmark: vi.fn(),
      removeBookmark: vi.fn(),
      getUserBookmarks: vi.fn(),
      isBookmarked: vi.fn(),
      clearUserBookmarks: vi.fn(),
      recordMistake: vi.fn(),
      resolveMistake: vi.fn(),
      getUserMistakes: vi.fn(),
      clearUserMistakes: vi.fn(),
      createSession: vi.fn(),
      getSession: vi.fn(),
      deleteSession: vi.fn(),
      createVerificationToken: vi.fn(),
      getVerificationTokenByHash: vi.fn(),
      deleteVerificationTokensByUserId: vi.fn(),
      deleteExpiredVerificationTokens: vi.fn(),
      verifyUserEmail: vi.fn(),
      isStripeEventProcessed: vi.fn(),
      markStripeEventProcessed: vi.fn(),
      close: vi.fn(),
    }
  })

  describe('calculateNextResetTime', () => {
    it('should calculate next month 1st 00:00:00 UTC for Free user', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const user: Partial<UserData> = {
        subscription_tier: 'free',
        subscription_status: undefined,
      }

      const resetTime = calculateNextResetTime(user, fixedNow)
      const expected = Date.UTC(2026, 5, 1, 0, 0, 0, 0) // 2026-06-01 00:00:00 UTC

      expect(resetTime).toBe(expected)
    })

    it('should use current_period_end for active Basic user if in future', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const futurePeriodEndSec = Math.floor(new Date('2026-06-15T10:30:00.000Z').getTime() / 1000)

      const user: Partial<UserData> = {
        subscription_tier: 'basic',
        subscription_status: 'active',
        current_period_end: futurePeriodEndSec,
      }

      const resetTime = calculateNextResetTime(user, fixedNow)
      expect(resetTime).toBe(futurePeriodEndSec * 1000)
    })

    it('should fallback to 1st of next month if Basic current_period_end is in the past', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const pastPeriodEndSec = Math.floor(new Date('2026-05-01T00:00:00.000Z').getTime() / 1000)

      const user: Partial<UserData> = {
        subscription_tier: 'basic',
        subscription_status: 'active',
        current_period_end: pastPeriodEndSec,
      }

      const resetTime = calculateNextResetTime(user, fixedNow)
      const expected = Date.UTC(2026, 5, 1, 0, 0, 0, 0)
      expect(resetTime).toBe(expected)
    })
  })

  describe('getAiQuotaStatus', () => {
    it('should return initial free quota status when reset_at is not set', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const user: Partial<UserData> = {
        id: 1,
        subscription_tier: 'free',
        ai_usage_count: 10,
        ai_usage_reset_at: undefined,
      }

      const status = getAiQuotaStatus(user, fixedNow)

      expect(status.tier).toBe('free')
      expect(status.limit).toBe(AI_QUOTA_LIMITS.free)
      expect(status.shouldReset).toBe(true)
      expect(status.usageCount).toBe(0) // reset to 0
      expect(status.remaining).toBe(50)
      expect(status.isLimitReached).toBe(false)
    })

    it('should return active basic quota status (1,000 limit)', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const futureResetAt = new Date('2026-06-01T00:00:00.000Z').getTime()

      const user: Partial<UserData> = {
        id: 2,
        subscription_tier: 'basic',
        subscription_status: 'active',
        ai_usage_count: 120,
        ai_usage_reset_at: futureResetAt,
      }

      const status = getAiQuotaStatus(user, fixedNow)

      expect(status.tier).toBe('basic')
      expect(status.limit).toBe(AI_QUOTA_LIMITS.basic)
      expect(status.shouldReset).toBe(false)
      expect(status.usageCount).toBe(120)
      expect(status.remaining).toBe(880)
      expect(status.isLimitReached).toBe(false)
    })

    it('should detect when quota is exceeded', () => {
      const fixedNow = new Date('2026-05-15T10:30:00.000Z')
      const futureResetAt = new Date('2026-06-01T00:00:00.000Z').getTime()

      const user: Partial<UserData> = {
        id: 3,
        subscription_tier: 'free',
        ai_usage_count: 50,
        ai_usage_reset_at: futureResetAt,
      }

      const status = getAiQuotaStatus(user, fixedNow)

      expect(status.usageCount).toBe(50)
      expect(status.remaining).toBe(0)
      expect(status.isLimitReached).toBe(true)
    })
  })

  describe('assertAiQuotaAvailable (pre-check without consumption)', () => {
    it('should return current quota info without modifying database', async () => {
      const futureResetAt = Date.now() + 1000 * 60 * 60 * 24 * 10
      const user: UserData = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'free',
        ai_usage_count: 5,
        ai_usage_reset_at: futureResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)

      const result = await assertAiQuotaAvailable(user, mockAdapter)

      expect(result.usageCount).toBe(5)
      expect(result.limit).toBe(50)
      expect(result.remaining).toBe(45)
      expect(result.isLimitReached).toBe(false)
      expect(mockAdapter.updateUser).not.toHaveBeenCalled()
      expect(mockAdapter.consumeAiQuotaAtomically).not.toHaveBeenCalled()
    })

    it('should throw 429 without legacy subscription pricing copy when Free quota is exceeded', async () => {
      const futureResetAt = Date.now() + 1000 * 60 * 60 * 24 * 10
      const user: UserData = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'free',
        ai_usage_count: 50,
        ai_usage_reset_at: futureResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)

      await expect(assertAiQuotaAvailable(user, mockAdapter)).rejects.toSatisfy((err: any) => {
        expect(err.statusCode).toBe(429)
        expect(err.statusMessage).toBe('Too Many Requests')
        expect(err.message).not.toContain('Basicプラン')
        expect(err.message).not.toContain('¥300')
        return true
      })

      expect(mockAdapter.consumeAiQuotaAtomically).not.toHaveBeenCalled()
    })
  })

  describe('consumeAiQuotaAfterSuccess (atomic consumption)', () => {
    it('should atomically increment usage count and return updated quota info', async () => {
      const futureResetAt = Date.now() + 1000 * 60 * 60 * 24 * 10
      const user: UserData = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'free',
        ai_usage_count: 5,
        ai_usage_reset_at: futureResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)
      vi.mocked(mockAdapter.consumeAiQuotaAtomically).mockResolvedValue(true)

      const result = await consumeAiQuotaAfterSuccess(user, mockAdapter)

      expect(result.usageCount).toBe(6)
      expect(result.limit).toBe(50)
      expect(result.remaining).toBe(44)
      expect(result.tier).toBe('free')
      expect(result.isLimitReached).toBe(false)
      expect(mockAdapter.consumeAiQuotaAtomically).toHaveBeenCalledWith(
        1,
        50,
        expect.any(Number),
        expect.any(Number),
      )
    })

    it('should throw 429 when concurrent request already exhausted the quota', async () => {
      const futureResetAt = Date.now() + 1000 * 60 * 60 * 24 * 10
      const user: UserData = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'free',
        ai_usage_count: 49,
        ai_usage_reset_at: futureResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)
      vi.mocked(mockAdapter.consumeAiQuotaAtomically).mockResolvedValue(false)

      await expect(consumeAiQuotaAfterSuccess(user, mockAdapter)).rejects.toMatchObject({
        statusCode: 429,
        statusMessage: 'Too Many Requests',
      })
    })
  })

  describe('BaseDatabaseAdapter.consumeAiQuotaAtomically (SQLite integration)', () => {
    let db: InMemorySqliteAdapter

    beforeEach(async () => {
      db = new InMemorySqliteAdapter()
      await db.init()
    })

    afterEach(() => {
      db.close()
    })

    it('should prevent count from exceeding limit under concurrent consumption at boundary', async () => {
      const user = await db.createUser('race@example.com', 'raceuser', 'hash', false, true)
      const now = new Date('2026-05-15T10:30:00.000Z')
      const futureResetAt = new Date('2026-06-01T00:00:00.000Z').getTime()

      await db.updateUser(user.id, {
        ai_usage_count: 49,
        ai_usage_reset_at: futureResetAt,
      })

      const [first, second] = await Promise.allSettled([
        consumeAiQuotaAfterSuccess(user, db, now),
        consumeAiQuotaAfterSuccess(user, db, now),
      ])

      const fulfilled = [first, second].filter(r => r.status === 'fulfilled')
      const rejected = [first, second].filter(r => r.status === 'rejected')

      expect(fulfilled).toHaveLength(1)
      expect(rejected).toHaveLength(1)
      expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
        statusCode: 429,
      })

      const updated = await db.getUserById(user.id)
      expect(updated?.ai_usage_count).toBe(50)
    })

    it('should reset count to 1 atomically when reset_at has passed', async () => {
      const user = await db.createUser('reset@example.com', 'resetuser', 'hash', false, true)
      const now = new Date('2026-06-02T00:00:00.000Z')
      const pastResetAt = new Date('2026-06-01T00:00:00.000Z').getTime()

      await db.updateUser(user.id, {
        ai_usage_count: 50,
        ai_usage_reset_at: pastResetAt,
      })

      const result = await consumeAiQuotaAfterSuccess(user, db, now)

      expect(result.usageCount).toBe(1)
      expect(result.remaining).toBe(49)
      expect(result.isLimitReached).toBe(false)

      const updated = await db.getUserById(user.id)
      expect(updated?.ai_usage_count).toBe(1)
      expect(updated?.ai_usage_reset_at).toBe(Date.UTC(2026, 6, 1, 0, 0, 0, 0))
    })
  })
})
