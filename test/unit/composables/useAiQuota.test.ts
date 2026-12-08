// test/unit/composables/useAiQuota.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAiQuota } from '~/composables/useAiQuota'

describe('useAiQuota', () => {
  beforeEach(() => {
    const { _resetQuotaStateForTest } = useAiQuota()
    _resetQuotaStateForTest()
    vi.restoreAllMocks()
  })

  it('should initialize with default free quota values', () => {
    const { aiUsageCount, aiUsageLimit, aiUsageRemaining, isAiQuotaExceeded } = useAiQuota()

    expect(aiUsageCount.value).toBe(0)
    expect(aiUsageLimit.value).toBe(50)
    expect(aiUsageRemaining.value).toBe(50)
    expect(isAiQuotaExceeded.value).toBe(false)
  })

  it('should update state when updateQuotaFromResponse is called', () => {
    const {
      aiUsageCount,
      aiUsageLimit,
      aiUsageRemaining,
      isAiQuotaExceeded,
      usagePercentage,
      updateQuotaFromResponse,
    } = useAiQuota()

    updateQuotaFromResponse({
      usageCount: 25,
      limit: 50,
      remaining: 25,
      resetAt: 1770000000000,
      tier: 'free',
      isLimitReached: false,
    })

    expect(aiUsageCount.value).toBe(25)
    expect(aiUsageLimit.value).toBe(50)
    expect(aiUsageRemaining.value).toBe(25)
    expect(isAiQuotaExceeded.value).toBe(false)
    expect(usagePercentage.value).toBe(50)
  })

  it('should set isAiQuotaExceeded to true when limit is reached', () => {
    const {
      aiUsageCount,
      aiUsageRemaining,
      isAiQuotaExceeded,
      updateQuotaFromResponse,
    } = useAiQuota()

    updateQuotaFromResponse({
      usageCount: 50,
      limit: 50,
      remaining: 0,
      resetAt: 1770000000000,
      tier: 'free',
      isLimitReached: true,
    })

    expect(aiUsageCount.value).toBe(50)
    expect(aiUsageRemaining.value).toBe(0)
    expect(isAiQuotaExceeded.value).toBe(true)
  })
})
