import { describe, it, expect, beforeEach, vi } from 'vitest'
import { ref } from 'vue'
import { useUserProgress, _resetProgressStateForTest } from '~/composables/useUserProgress'
import type { UserProgress } from '~/composables/useUserProgress'

// Mock useAuth
const mockIsLoggedIn = { value: false }
const mockUsername = { value: 'testuser' }

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
    username: mockUsername,
  }),
}))

// Mock useCookie
const cookieState = ref<UserProgress | null>(null)
;(globalThis as Record<string, unknown>).useCookie = vi.fn(() => cookieState)

describe('useUserProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    cookieState.value = null
    _resetProgressStateForTest()
    mockIsLoggedIn.value = false
    mockUsername.value = 'testuser'
  })

  it('should export the correct functions and properties', () => {
    const progress = useUserProgress()

    expect(typeof progress.initializeProgress).toBe('function')
    expect(typeof progress.syncProgress).toBe('function')
    expect(typeof progress.resetProgressState).toBe('function')
    expect(typeof progress.recordCorrectAnswer).toBe('function')
    expect(typeof progress.isQuestionAnsweredCorrectly).toBe('function')
    expect(typeof progress.getProgressByGenre).toBe('function')
    expect(typeof progress.getProgressByLevel).toBe('function')
    expect(typeof progress.clearProgress).toBe('function')
    expect(typeof progress.loadProgressFromServer).toBe('function')
    expect(typeof progress.loadProgressFromLocal).toBe('function')
    expect(progress.progress).toBeDefined()
    expect(progress.totalCorrectAnswers).toBeDefined()
    expect(progress.lastActivity).toBeDefined()
  })

  it('should maintain singleton state across multiple useUserProgress() calls', async () => {
    const instance1 = useUserProgress()
    const instance2 = useUserProgress()

    // Initially null or empty
    expect(instance1.progress.value).toBeNull()
    expect(instance2.progress.value).toBeNull()

    // Record an answer via instance1
    await instance1.recordCorrectAnswer(1, 'SELECT', 'BASIC', 1)

    // instance2 should reflect the change immediately
    expect(instance2.progress.value).not.toBeNull()
    expect(instance2.totalCorrectAnswers.value).toBe(1)
    expect(instance2.isQuestionAnsweredCorrectly(1)).toBe(true)
    expect(instance1.isQuestionAnsweredCorrectly(1)).toBe(true)
  })

  it('should reset state correctly with _resetProgressStateForTest and resetProgressState', async () => {
    const progress = useUserProgress()
    await progress.recordCorrectAnswer(1, 'SELECT', 'BASIC', 1)
    expect(progress.totalCorrectAnswers.value).toBe(1)

    _resetProgressStateForTest()
    expect(progress.progress.value).toBeNull()
    expect(progress.totalCorrectAnswers.value).toBe(0)
  })

  it('should record correct answer and prevent duplicates', async () => {
    const progress = useUserProgress()

    await progress.recordCorrectAnswer(1, 'SELECT', 'BASIC', 1)
    expect(progress.totalCorrectAnswers.value).toBe(1)

    // Record the same question again
    await progress.recordCorrectAnswer(1, 'SELECT', 'BASIC', 1)
    expect(progress.totalCorrectAnswers.value).toBe(1)
    expect(progress.progress.value?.correctAnswers.length).toBe(1)

    // Record another question
    await progress.recordCorrectAnswer(2, 'SELECT', 'JOIN', 2)
    expect(progress.totalCorrectAnswers.value).toBe(2)
    expect(progress.progress.value?.correctAnswers.length).toBe(2)
    expect(progress.isQuestionAnsweredCorrectly(2)).toBe(true)
    expect(progress.isQuestionAnsweredCorrectly(99)).toBe(false)
  })

  it('should compute genre and level progress correctly from recorded answers', async () => {
    const progress = useUserProgress()

    expect(progress.getProgressByGenre()).toEqual({})
    expect(progress.getProgressByLevel()).toEqual({})

    await progress.recordCorrectAnswer(1, 'SECURITY', 'AUTH', 1)
    await progress.recordCorrectAnswer(2, 'SECURITY', 'XSS', 2)

    const genreStats = progress.getProgressByGenre()
    expect(genreStats.SECURITY).toEqual({ total: 2, correct: 2 })

    const levelStats = progress.getProgressByLevel()
    expect(levelStats['Level 1']).toEqual({ total: 1, correct: 1 })
    expect(levelStats['Level 2']).toEqual({ total: 1, correct: 1 })
  })

  it('should clear progress correctly for unauthenticated user', async () => {
    mockIsLoggedIn.value = false
    const progress = useUserProgress()

    await progress.recordCorrectAnswer(1, 'SELECT', 'BASIC', 1)
    expect(progress.totalCorrectAnswers.value).toBe(1)

    const success = await progress.clearProgress()
    expect(success).toBe(true)
    expect(progress.totalCorrectAnswers.value).toBe(0)
    expect(progress.progress.value?.correctAnswers.length).toBe(0)
  })

  it('should load progress from server when syncProgress is called while logged in', async () => {
    mockIsLoggedIn.value = true
    mockUsername.value = 'testuser'

    const mockServerData = {
      username: 'testuser',
      correctAnswers: [
        { questionId: 10, answeredAt: '2026-09-01T00:00:00.000Z', genre: 'SELECT', subgenre: 'AGGREGATE', level: 2 },
      ],
      stats: {
        totalCorrect: 1,
        lastActivity: '2026-09-01T00:00:00.000Z',
      },
    }

    const mockFetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => mockServerData,
    })
    globalThis.fetch = mockFetch

    const progress = useUserProgress()
    await progress.syncProgress(true)

    expect(mockFetch).toHaveBeenCalledWith('/api/user/progress', expect.objectContaining({
      method: 'GET',
    }))
    expect(progress.progress.value?.username).toBe('testuser')
    expect(progress.totalCorrectAnswers.value).toBe(1)
    expect(progress.isQuestionAnsweredCorrectly(10)).toBe(true)
  })
})
