import { ref, computed, type Ref } from 'vue'
import type { SqlQuestion } from '~/types/data'

export function useSqlRandomQuestion(questions: Ref<SqlQuestion[]>) {
  const isRefreshing = ref(false)

  const canRefresh = computed(() => (questions.value?.length ?? 0) > 1)

  /**
   * 現在の問題IDを除外してランダムに問題を1問選出する
   */
  function pickRandomQuestion(excludeId?: number): SqlQuestion | null {
    if (!questions.value || questions.value.length === 0) return null
    if (questions.value.length === 1) return questions.value[0] ?? null

    let candidate: SqlQuestion | undefined
    let attempts = 0
    const maxAttempts = questions.value.length * 3

    do {
      const randomIndex = Math.floor(Math.random() * questions.value.length)
      candidate = questions.value[randomIndex]
      attempts++
    } while (excludeId !== undefined && candidate?.id === excludeId && attempts < maxAttempts)

    return candidate ?? questions.value[0] ?? null
  }

  /**
   * 再出題（リフレッシュ）処理
   */
  async function refreshQuestion(
    currentId?: number,
    onSelect?: (q: SqlQuestion) => Promise<void> | void,
  ): Promise<SqlQuestion | null> {
    if (isRefreshing.value) return null
    isRefreshing.value = true
    try {
      const q = pickRandomQuestion(currentId)
      if (q && onSelect) {
        await onSelect(q)
      }
      return q
    }
    finally {
      isRefreshing.value = false
    }
  }

  return {
    isRefreshing,
    canRefresh,
    pickRandomQuestion,
    refreshQuestion,
  }
}
