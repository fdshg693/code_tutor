import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useSqlRandomQuestion } from '~/composables/useSqlRandomQuestion'
import type { Questions } from '~/composables/useSqlQuiz'

describe('useSqlRandomQuestion', () => {
  const dummyQuestions: Questions[] = [
    { id: 1, question: 'Question 1', DbName: 'users' },
    { id: 2, question: 'Question 2', DbName: 'users' },
    { id: 3, question: 'Question 3', DbName: 'users' },
  ]

  it('should handle empty questions gracefully', () => {
    const questions = ref<Questions[]>([])
    const { pickRandomQuestion, canRefresh } = useSqlRandomQuestion(questions)

    expect(canRefresh.value).toBe(false)
    expect(pickRandomQuestion()).toBeNull()
  })

  it('should return the single question when length is 1', () => {
    const questions = ref<Questions[]>([dummyQuestions[0]!])
    const { pickRandomQuestion, canRefresh } = useSqlRandomQuestion(questions)

    expect(canRefresh.value).toBe(false)
    expect(pickRandomQuestion()?.id).toBe(1)
  })

  it('should pick a random question excluding the specified ID', () => {
    const questions = ref<Questions[]>(dummyQuestions)
    const { pickRandomQuestion, canRefresh } = useSqlRandomQuestion(questions)

    expect(canRefresh.value).toBe(true)
    for (let i = 0; i < 20; i++) {
      const picked = pickRandomQuestion(1)
      expect(picked).not.toBeNull()
      expect(picked?.id).not.toBe(1)
    }
  })

  it('should handle refreshQuestion lifecycle and trigger onSelect callback', async () => {
    const questions = ref<Questions[]>(dummyQuestions)
    const { refreshQuestion, isRefreshing } = useSqlRandomQuestion(questions)

    const onSelect = vi.fn().mockImplementation(async () => {
      expect(isRefreshing.value).toBe(true)
    })

    expect(isRefreshing.value).toBe(false)
    const selected = await refreshQuestion(1, onSelect)

    expect(isRefreshing.value).toBe(false)
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(selected).not.toBeNull()
    expect(selected?.id).not.toBe(1)
  })
})
