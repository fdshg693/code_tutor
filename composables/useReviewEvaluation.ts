import { ref, computed } from 'vue'
import { useAiQuota, type QuotaData } from '~/composables/useAiQuota'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserMistakes } from '~/composables/useUserMistakes'
import type {
  ReviewEvaluationApiResponse,
  ReviewEvaluationResult,
} from '~/server/utils/ai/types'

interface ApiErrorShape {
  statusCode?: number
  statusMessage?: string
  message?: string
  data?: {
    message?: string
    statusMessage?: string
    data?: {
      code?: string
      tier?: string
      limit?: number
      usageCount?: number
      remaining?: number
      resetAt?: number
    }
  }
}

function extractEvaluationError(err: unknown): {
  message: string
  code: string | null
  quota?: QuotaData
} {
  const e = err as ApiErrorShape | null | undefined
  const nestedData = e?.data?.data
  const code = nestedData?.code ?? null
  const message
    = e?.data?.message
      || e?.message
      || e?.data?.statusMessage
      || e?.statusMessage
      || 'AI採点の実行中にエラーが発生しました。時間をおいて再度お試しください。'

  let quota: QuotaData | undefined
  if (
    nestedData
    && typeof nestedData.limit === 'number'
    && typeof nestedData.usageCount === 'number'
    && typeof nestedData.remaining === 'number'
    && typeof nestedData.resetAt === 'number'
  ) {
    quota = {
      usageCount: nestedData.usageCount,
      limit: nestedData.limit,
      remaining: nestedData.remaining,
      resetAt: nestedData.resetAt,
      tier: nestedData.tier,
      isLimitReached: nestedData.remaining <= 0,
    }
  }

  return { message, code, quota }
}

/**
 * コードレビュー演習の AI 構造化採点（POST /api/review/evaluate）を呼び出し、
 * 採点結果・ローディング・エラー・クォータ残数・進捗/誤答再同期を統合管理する Composable。
 */
export function useReviewEvaluation() {
  const evaluation = ref<ReviewEvaluationResult | null>(null)
  const isEvaluating = ref(false)
  const error = ref<string | null>(null)
  const errorCode = ref<string | null>(null)
  const usedMock = ref(false)
  const evaluatedCaseId = ref<string | null>(null)

  const aiQuota = useAiQuota()
  const userProgress = useUserProgress()
  const userMistakes = useUserMistakes()

  async function evaluateReview(
    caseId: string,
    reviewComment: string,
  ): Promise<ReviewEvaluationResult | null> {
    isEvaluating.value = true
    error.value = null
    errorCode.value = null

    try {
      const response = await $fetch<ReviewEvaluationApiResponse>('/api/review/evaluate', {
        method: 'POST',
        body: {
          caseId,
          reviewComment,
        },
        credentials: 'include',
      })

      if (response.quota) {
        aiQuota.updateQuotaFromResponse(response.quota)
      }

      evaluation.value = response.evaluation
      usedMock.value = Boolean(response.usedMock)
      evaluatedCaseId.value = response.caseId

      // サーバー側で反映済みの進捗・誤答履歴をクライアント側へ再同期
      await Promise.allSettled([
        userProgress.syncProgress(true),
        userMistakes.syncMistakes(true),
      ])

      return response.evaluation
    }
    catch (err: unknown) {
      const parsed = extractEvaluationError(err)
      error.value = parsed.message
      errorCode.value = parsed.code

      if (parsed.quota) {
        aiQuota.updateQuotaFromResponse(parsed.quota)
      }

      return null
    }
    finally {
      isEvaluating.value = false
    }
  }

  function resetEvaluation(): void {
    evaluation.value = null
    error.value = null
    errorCode.value = null
    usedMock.value = false
    evaluatedCaseId.value = null
  }

  return {
    evaluation: computed(() => evaluation.value),
    isEvaluating: computed(() => isEvaluating.value),
    error: computed(() => error.value),
    errorCode: computed(() => errorCode.value),
    usedMock: computed(() => usedMock.value),
    evaluatedCaseId: computed(() => evaluatedCaseId.value),
    evaluateReview,
    resetEvaluation,
  }
}
