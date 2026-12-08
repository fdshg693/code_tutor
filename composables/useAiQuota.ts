import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'

export interface QuotaData {
  usageCount: number
  limit: number
  remaining: number
  resetAt: number
  tier?: 'free' | 'basic' | string
  isLimitReached?: boolean
}

// モジュールスコープのシングルトンリアクティブ状態
const aiUsageCount = ref(0)
const aiUsageLimit = ref(50)
const aiUsageRemaining = ref(50)
const aiUsageResetAt = ref<number | null>(null)
const isAiQuotaExceeded = ref(false)
const isLoadingQuota = ref(false)
const hasLoadedQuota = ref(false)

export function useAiQuota() {
  const { isLoggedIn } = useAuth()

  const formattedResetDate = computed(() => {
    if (!aiUsageResetAt.value) return ''
    try {
      const date = new Date(aiUsageResetAt.value)
      return date.toLocaleDateString('ja-JP', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }
    catch {
      return ''
    }
  })

  const usagePercentage = computed(() => {
    if (!aiUsageLimit.value || aiUsageLimit.value <= 0) return 0
    return Math.min(100, Math.round((aiUsageCount.value / aiUsageLimit.value) * 100))
  })

  /**
   * サーバーから最新のAI利用枠ステータスを取得します
   */
  async function fetchQuota(): Promise<void> {
    if (!isLoggedIn.value) {
      aiUsageCount.value = 0
      aiUsageLimit.value = 50
      aiUsageRemaining.value = 50
      aiUsageResetAt.value = null
      isAiQuotaExceeded.value = false
      hasLoadedQuota.value = true
      return
    }

    isLoadingQuota.value = true
    try {
      const data = await $fetch<{
        aiUsageCount?: number
        aiUsageLimit?: number
        aiUsageRemaining?: number
        aiUsageResetAt?: number
        isAiQuotaExceeded?: boolean
      }>('/api/stripe/subscription-status', {
        method: 'GET',
        credentials: 'include',
      })

      if (data) {
        aiUsageCount.value = data.aiUsageCount ?? 0
        aiUsageLimit.value = data.aiUsageLimit ?? 50
        aiUsageRemaining.value = data.aiUsageRemaining ?? Math.max(0, (data.aiUsageLimit ?? 50) - (data.aiUsageCount ?? 0))
        aiUsageResetAt.value = data.aiUsageResetAt ?? null
        isAiQuotaExceeded.value = Boolean(data.isAiQuotaExceeded)
        hasLoadedQuota.value = true
      }
    }
    catch (err) {
      console.warn('Failed to fetch AI quota status:', err)
    }
    finally {
      isLoadingQuota.value = false
    }
  }

  /**
   * APIレスポンスに含まれる Quota 情報で即時更新します
   */
  function updateQuotaFromResponse(quota?: QuotaData | null): void {
    if (!quota) return

    aiUsageCount.value = quota.usageCount
    aiUsageLimit.value = quota.limit
    aiUsageRemaining.value = quota.remaining
    aiUsageResetAt.value = quota.resetAt
    isAiQuotaExceeded.value = quota.isLimitReached ?? (quota.usageCount >= quota.limit)
    hasLoadedQuota.value = true
  }

  /**
   * テスト用状態リセット関数
   */
  function _resetQuotaStateForTest(): void {
    aiUsageCount.value = 0
    aiUsageLimit.value = 50
    aiUsageRemaining.value = 50
    aiUsageResetAt.value = null
    isAiQuotaExceeded.value = false
    isLoadingQuota.value = false
    hasLoadedQuota.value = false
  }

  return {
    aiUsageCount,
    aiUsageLimit,
    aiUsageRemaining,
    aiUsageResetAt,
    isAiQuotaExceeded,
    isLoadingQuota,
    hasLoadedQuota,
    formattedResetDate,
    usagePercentage,
    fetchQuota,
    updateQuotaFromResponse,
    _resetQuotaStateForTest,
  }
}
