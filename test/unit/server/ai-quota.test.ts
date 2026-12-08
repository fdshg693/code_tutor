// test/unit/server/ai-quota.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  AI_QUOTA_LIMITS,
  calculateNextResetTime,
  getAiQuotaStatus,
  checkAndConsumeAiQuota,
} from '~/server/utils/ai/quota'
import type { IDatabaseAdapter } from '~/server/utils/db/interfaces'
import type { UserData } from '~/server/utils/db/types'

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
      deleteUser: vi.fn(),
      saveProgress: vi.fn(),
      getUserProgress: vi.fn(),
      clearUserProgress: vi.fn(),
      createSession: vi.fn(),
      getSession: vi.fn(),
      deleteSession: vi.fn(),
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

  describe('checkAndConsumeAiQuota', () => {
    it('should increment usage count and return updated quota info', async () => {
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
      vi.mocked(mockAdapter.updateUser).mockResolvedValue(true)

      const result = await checkAndConsumeAiQuota(user, mockAdapter)

      expect(result.usageCount).toBe(6)
      expect(result.limit).toBe(50)
      expect(result.remaining).toBe(44)
      expect(result.tier).toBe('free')
      expect(result.isLimitReached).toBe(false)

      expect(mockAdapter.updateUser).toHaveBeenCalledWith(1, {
        ai_usage_count: 6,
        ai_usage_reset_at: futureResetAt,
      })
    })

    it('should throw 429 error when Free quota (50) is exceeded', async () => {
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

      await expect(checkAndConsumeAiQuota(user, mockAdapter)).rejects.toMatchObject({
        statusCode: 429,
        statusMessage: 'Too Many Requests',
      })

      expect(mockAdapter.updateUser).not.toHaveBeenCalled()
    })

    it('should throw 429 error when Basic quota (1000) is exceeded', async () => {
      const futureResetAt = Date.now() + 1000 * 60 * 60 * 24 * 10
      const user: UserData = {
        id: 2,
        email: 'basic@example.com',
        username: 'basicuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'basic',
        subscription_status: 'active',
        ai_usage_count: 1000,
        ai_usage_reset_at: futureResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)

      await expect(checkAndConsumeAiQuota(user, mockAdapter)).rejects.toMatchObject({
        statusCode: 429,
        statusMessage: 'Too Many Requests',
      })
    })

    it('should reset count to 0 and increment to 1 if reset time has passed', async () => {
      const pastResetAt = Date.now() - 1000 * 60 * 60 * 24 // 1 day ago
      const user: UserData = {
        id: 1,
        email: 'test@example.com',
        username: 'testuser',
        is_admin: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        subscription_tier: 'free',
        ai_usage_count: 50, // was at limit previously
        ai_usage_reset_at: pastResetAt,
      }

      vi.mocked(mockAdapter.getUserById).mockResolvedValue(user)
      vi.mocked(mockAdapter.updateUser).mockResolvedValue(true)

      const result = await checkAndConsumeAiQuota(user, mockAdapter)

      expect(result.usageCount).toBe(1)
      expect(result.limit).toBe(50)
      expect(result.remaining).toBe(49)
      expect(result.isLimitReached).toBe(false)
    })
  })
})
