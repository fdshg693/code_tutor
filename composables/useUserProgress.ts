import { ref, computed } from 'vue'
import type { SqlQuestion } from '~/types/data'
import sqlQuestionsRaw from '@/data/sqlQuestions.json'
import { useAuth } from '~/composables/useAuth'

const sqlQuestions = sqlQuestionsRaw as SqlQuestion[]

export interface QuestionProgress {
  questionId: number
  answeredAt: string
  genre?: string
  subgenre?: string
  level?: number
}

export interface UserProgress {
  username: string
  correctAnswers: QuestionProgress[]
  stats: {
    totalCorrect: number
    lastActivity: string
  }
}

// Module-level singleton state for user progress
const globalProgressState = {
  userProgress: ref<UserProgress | null>(null),
  isLoading: ref(false),
  isInitialized: ref(false),
}

/**
 * Reset progress state for testing or logout cleanup
 */
export const _resetProgressStateForTest = () => {
  globalProgressState.userProgress.value = null
  globalProgressState.isLoading.value = false
  globalProgressState.isInitialized.value = false
  try {
    const cookie = useCookie<UserProgress | null>('user_progress')
    if (cookie) cookie.value = null
  }
  catch {
    // Ignore in non-Nuxt test environment
  }
}

export const useUserProgress = () => {
  const userProgress = globalProgressState.userProgress
  const isLoading = globalProgressState.isLoading
  const isInitialized = globalProgressState.isInitialized

  const getLocalCookie = () => {
    try {
      return useCookie<UserProgress | null>('user_progress')
    }
    catch {
      return ref<UserProgress | null>(null)
    }
  }

  const saveProgressToLocal = (data: UserProgress) => {
    const localData = getLocalCookie()
    localData.value = JSON.parse(JSON.stringify(data))
  }

  const loadProgressFromLocal = (username = 'guest'): UserProgress => {
    const localData = getLocalCookie()
    if (!localData.value || localData.value.username !== username) {
      const initial: UserProgress = {
        username,
        correctAnswers: [],
        stats: {
          totalCorrect: 0,
          lastActivity: new Date().toISOString(),
        },
      }
      userProgress.value = initial
      saveProgressToLocal(initial)
      return initial
    }
    else {
      userProgress.value = JSON.parse(JSON.stringify(localData.value))
      return userProgress.value!
    }
  }

  const loadProgressFromServer = async (): Promise<void> => {
    isLoading.value = true
    try {
      const response = await fetch('/api/user/progress', {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        userProgress.value = data
        if (data.username) {
          saveProgressToLocal(data)
        }
        isInitialized.value = true
      }
      else {
        throw new Error(`Failed to load progress from server: ${response.status}`)
      }
    }
    finally {
      isLoading.value = false
    }
  }

  /**
   * Synchronize progress with server if logged in, or local storage if guest
   */
  const syncProgress = async (force = false): Promise<void> => {
    if (isInitialized.value && !force) {
      return
    }

    const { isLoggedIn, username } = useAuth()

    if (isLoggedIn.value) {
      try {
        await loadProgressFromServer()

        // Sync any offline/guest answers if available in local cookie
        const localData = getLocalCookie()
        if (localData.value && localData.value.correctAnswers.length > 0 && userProgress.value) {
          const serverQuestionIds = new Set(userProgress.value.correctAnswers.map(a => a.questionId))
          const unSyncedAnswers = localData.value.correctAnswers.filter(a => !serverQuestionIds.has(a.questionId))

          for (const answer of unSyncedAnswers) {
            try {
              await fetch('/api/user/progress', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                },
                body: JSON.stringify({
                  questionId: answer.questionId,
                  genre: answer.genre,
                  subgenre: answer.subgenre,
                  level: answer.level,
                }),
              })
            }
            catch (err) {
              console.warn('Failed to sync offline answer to server:', err)
            }
          }

          if (unSyncedAnswers.length > 0) {
            // Re-fetch latest server progress after sync
            await loadProgressFromServer()
          }
        }
      }
      catch (error) {
        console.warn('Failed to load progress from server, using local fallback:', error)
        loadProgressFromLocal(username.value || 'guest')
      }
    }
    else {
      loadProgressFromLocal('guest')
    }

    isInitialized.value = true
  }

  const initializeProgress = async (userIdentifier?: string) => {
    if (userIdentifier) {
      const { isLoggedIn } = useAuth()
      if (isLoggedIn.value) {
        try {
          await loadProgressFromServer()
          return
        }
        catch (error) {
          console.warn('Failed to load progress from server, falling back to local:', error)
        }
      }
      loadProgressFromLocal(userIdentifier)
    }
    else {
      await syncProgress(true)
    }
  }

  const resetProgressState = () => {
    userProgress.value = null
    isLoading.value = false
    isInitialized.value = false
    const localData = getLocalCookie()
    localData.value = null
  }

  const recordCorrectAnswer = async (questionId: number, genre?: string, subgenre?: string, level?: number) => {
    if (!userProgress.value) {
      loadProgressFromLocal('guest')
    }

    if (!userProgress.value) return

    // Check if this question was already answered correctly
    const existingAnswer = userProgress.value.correctAnswers.find(
      answer => answer.questionId === questionId,
    )

    if (!existingAnswer) {
      const newAnswer: QuestionProgress = {
        questionId,
        answeredAt: new Date().toISOString(),
        genre,
        subgenre,
        level,
      }

      // Update local state immediately for responsive UI
      userProgress.value.correctAnswers.push(newAnswer)
      userProgress.value.stats.totalCorrect++
    }

    userProgress.value.stats.lastActivity = new Date().toISOString()
    saveProgressToLocal(userProgress.value)

    const { isLoggedIn } = useAuth()
    if (isLoggedIn.value) {
      // Save to server in background
      try {
        const response = await fetch('/api/user/progress', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({ questionId, genre, subgenre, level }),
        })

        if (!response.ok) {
          console.warn('Failed to save progress to server')
        }
      }
      catch (error) {
        console.warn('Error saving progress to server:', error)
      }
    }
  }

  const isQuestionAnsweredCorrectly = (questionId: number): boolean => {
    if (!userProgress.value) return false
    return userProgress.value.correctAnswers.some(answer => answer.questionId === questionId)
  }

  const getProgressByGenre = () => {
    const genreStats: Record<string, { total: number, correct: number }> = {}

    // Initialize with total counts from all questions
    sqlQuestions.forEach((question) => {
      const genre = question.genre || 'その他'
      if (!genreStats[genre]) {
        genreStats[genre] = { total: 0, correct: 0 }
      }
      genreStats[genre].total++
    })

    if (!userProgress.value) return genreStats

    // Add correct answer counts
    userProgress.value.correctAnswers.forEach((answer) => {
      const genre = answer.genre || 'その他'
      if (genreStats[genre]) {
        genreStats[genre].correct++
      }
    })

    return genreStats
  }

  const getProgressByLevel = () => {
    const levelStats: Record<string, { total: number, correct: number }> = {}

    // Initialize with total counts from all questions
    sqlQuestions.forEach((question) => {
      const level = question.level ? `Level ${question.level}` : 'レベル未設定'
      if (!levelStats[level]) {
        levelStats[level] = { total: 0, correct: 0 }
      }
      levelStats[level].total++
    })

    if (!userProgress.value) return levelStats

    // Add correct answer counts
    userProgress.value.correctAnswers.forEach((answer) => {
      const level = answer.level ? `Level ${answer.level}` : 'レベル未設定'
      if (levelStats[level]) {
        levelStats[level].correct++
      }
    })

    return levelStats
  }

  const clearProgress = async (): Promise<boolean> => {
    const { isLoggedIn } = useAuth()

    if (isLoggedIn.value) {
      try {
        const response = await fetch('/api/user/reset', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
          },
        })

        if (!response.ok) {
          console.error('Failed to reset progress on server')
          return false
        }
      }
      catch (error) {
        console.error('Error resetting progress:', error)
        return false
      }
    }

    // Clear local state
    if (userProgress.value) {
      userProgress.value.correctAnswers = []
      userProgress.value.stats.totalCorrect = 0
      userProgress.value.stats.lastActivity = new Date().toISOString()
    }

    const localData = getLocalCookie()
    localData.value = null

    return true
  }

  const progress = computed(() => userProgress.value)
  const totalCorrectAnswers = computed(() => userProgress.value?.stats.totalCorrect || 0)
  const lastActivity = computed(() => userProgress.value?.stats.lastActivity || null)

  return {
    progress,
    totalCorrectAnswers,
    lastActivity,
    isLoading: computed(() => isLoading.value),
    isInitialized: computed(() => isInitialized.value),
    initializeProgress,
    syncProgress,
    resetProgressState,
    recordCorrectAnswer,
    isQuestionAnsweredCorrectly,
    getProgressByGenre,
    getProgressByLevel,
    clearProgress,
    loadProgressFromServer,
    loadProgressFromLocal,
  }
}
