import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'

export interface UserMistakeItem {
  id?: number
  questionId: number
  mistakeCount: number
  lastFailedAt: string
  isResolved: boolean
  resolvedAt?: string | null
  genre?: string
  subgenre?: string
  level?: number
}

// Module-level singleton state for user mistakes
const globalMistakesState = {
  mistakes: ref<UserMistakeItem[]>([]),
  isLoading: ref(false),
  isInitialized: ref(false),
}

export const _resetMistakesStateForTest = () => {
  globalMistakesState.mistakes.value = []
  globalMistakesState.isLoading.value = false
  globalMistakesState.isInitialized.value = false
  try {
    const cookie = useCookie<UserMistakeItem[] | null>('user_mistakes')
    if (cookie) cookie.value = null
  }
  catch {
    // Ignore in non-Nuxt test environment
  }
}

export const useUserMistakes = () => {
  const mistakes = globalMistakesState.mistakes
  const isLoading = globalMistakesState.isLoading
  const isInitialized = globalMistakesState.isInitialized

  const getLocalCookie = () => {
    try {
      return useCookie<UserMistakeItem[] | null>('user_mistakes')
    }
    catch {
      return ref<UserMistakeItem[] | null>(null)
    }
  }

  const normalizeMistakeItems = (items: UserMistakeItem[]): UserMistakeItem[] => {
    return items
      .filter(item => item && Number.isInteger(Number(item.questionId)) && Number(item.questionId) > 0)
      .map(item => ({
        ...item,
        questionId: Number(item.questionId),
        mistakeCount: Number(item.mistakeCount) || 1,
        isResolved: Boolean(item.isResolved),
      }))
  }

  const saveMistakesToLocal = (items: UserMistakeItem[]) => {
    const localData = getLocalCookie()
    localData.value = JSON.parse(JSON.stringify(items))
  }

  const loadMistakesFromLocal = (): UserMistakeItem[] => {
    const localData = getLocalCookie()
    if (!localData.value || !Array.isArray(localData.value)) {
      mistakes.value = []
      saveMistakesToLocal([])
      return []
    }
    mistakes.value = normalizeMistakeItems(JSON.parse(JSON.stringify(localData.value)))
    return mistakes.value
  }

  const loadMistakesFromServer = async (): Promise<void> => {
    isLoading.value = true
    try {
      const response = await fetch('/api/user/mistakes', {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        const items: UserMistakeItem[] = Array.isArray(data.mistakes)
          ? normalizeMistakeItems(data.mistakes)
          : []
        mistakes.value = items
        saveMistakesToLocal(items)
        isInitialized.value = true
      }
      else {
        throw new Error(`Failed to load mistakes from server: ${response.status}`)
      }
    }
    finally {
      isLoading.value = false
    }
  }

  const syncMistakes = async (force = false): Promise<void> => {
    if (isInitialized.value && !force) {
      return
    }

    const { isLoggedIn } = useAuth()

    if (isLoggedIn.value) {
      // Capture offline/guest local mistakes before server fetch overwrites the cookie
      const localCookie = getLocalCookie()
      const localSnapshot: UserMistakeItem[] = Array.isArray(localCookie.value)
        ? normalizeMistakeItems(JSON.parse(JSON.stringify(localCookie.value)))
        : []

      try {
        await loadMistakesFromServer()

        // Sync local offline mistakes to server
        if (localSnapshot.length > 0) {
          const serverMap = new Map(mistakes.value.map(m => [m.questionId, m]))
          let syncedAny = false

          for (const item of localSnapshot) {
            const serverItem = serverMap.get(item.questionId)
            if (!serverItem) {
              syncedAny = true
              try {
                const recordRes = await fetch('/api/user/mistakes', {
                  method: 'POST',
                  credentials: 'include',
                  headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                  },
                  body: JSON.stringify({
                    questionId: item.questionId,
                    action: 'record',
                    genre: item.genre,
                    subgenre: item.subgenre,
                    level: item.level,
                  }),
                })
                if (!recordRes.ok) {
                  console.warn(`Failed to sync offline mistake (${item.questionId}) to server: ${recordRes.status}`)
                  continue
                }

                // If the offline mistake was already resolved, mark it resolved on server too
                if (item.isResolved) {
                  const resolveRes = await fetch('/api/user/mistakes', {
                    method: 'POST',
                    credentials: 'include',
                    headers: {
                      'Content-Type': 'application/json',
                      'Accept': 'application/json',
                    },
                    body: JSON.stringify({
                      questionId: item.questionId,
                      action: 'resolve',
                    }),
                  })
                  if (!resolveRes.ok) {
                    console.warn(`Failed to sync resolved state (${item.questionId}) to server: ${resolveRes.status}`)
                  }
                }
              }
              catch (err) {
                console.warn('Failed to sync offline mistake to server:', err)
              }
            }
            else if (!serverItem.isResolved && item.isResolved) {
              syncedAny = true
              try {
                const resolveRes = await fetch('/api/user/mistakes', {
                  method: 'POST',
                  credentials: 'include',
                  headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                  },
                  body: JSON.stringify({
                    questionId: item.questionId,
                    action: 'resolve',
                  }),
                })
                if (!resolveRes.ok) {
                  console.warn(`Failed to sync resolved state (${item.questionId}) to server: ${resolveRes.status}`)
                }
              }
              catch (err) {
                console.warn('Failed to sync resolved mistake to server:', err)
              }
            }
          }

          if (syncedAny) {
            await loadMistakesFromServer()
          }
        }
      }
      catch (error) {
        console.warn('Failed to load mistakes from server, using local fallback:', error)
        loadMistakesFromLocal()
      }
    }
    else {
      loadMistakesFromLocal()
    }

    isInitialized.value = true
  }

  const recordMistake = async (questionId: number, genre?: string, subgenre?: string, level?: number) => {
    const numId = Number(questionId)
    const now = new Date().toISOString()
    const index = mistakes.value.findIndex(m => m.questionId === numId)

    if (index >= 0) {
      const existing = mistakes.value[index]
      mistakes.value[index] = {
        ...existing,
        mistakeCount: existing.mistakeCount + 1,
        lastFailedAt: now,
        isResolved: false,
        resolvedAt: null,
        genre: genre || existing.genre,
        subgenre: subgenre || existing.subgenre,
        level: level !== undefined ? level : existing.level,
      }
    }
    else {
      mistakes.value.push({
        questionId: numId,
        mistakeCount: 1,
        lastFailedAt: now,
        isResolved: false,
        genre,
        subgenre,
        level,
      })
    }

    saveMistakesToLocal(mistakes.value)

    const { isLoggedIn } = useAuth()
    if (isLoggedIn.value) {
      try {
        const response = await fetch('/api/user/mistakes', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            questionId: numId,
            action: 'record',
            genre,
            subgenre,
            level,
          }),
        })
        if (!response.ok) {
          console.warn('Failed to sync mistake record to server')
        }
      }
      catch (error) {
        console.warn('Error recording mistake on server:', error)
      }
    }
  }

  const markResolved = async (questionId: number) => {
    const numId = Number(questionId)
    const index = mistakes.value.findIndex(m => m.questionId === numId)

    // If it was previously a mistake and not yet resolved
    if (index >= 0 && !mistakes.value[index].isResolved) {
      const now = new Date().toISOString()
      mistakes.value[index] = {
        ...mistakes.value[index],
        isResolved: true,
        resolvedAt: now,
      }

      saveMistakesToLocal(mistakes.value)

      const { isLoggedIn } = useAuth()
      if (isLoggedIn.value) {
        try {
          const response = await fetch('/api/user/mistakes', {
            method: 'POST',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
              'Accept': 'application/json',
            },
            body: JSON.stringify({
              questionId: numId,
              action: 'resolve',
            }),
          })
          if (!response.ok) {
            console.warn('Failed to sync mistake resolution to server')
          }
        }
        catch (error) {
          console.warn('Error resolving mistake on server:', error)
        }
      }
    }
  }

  const isMistake = (questionId: number): boolean => {
    return mistakes.value.some(m => m.questionId === Number(questionId))
  }

  const isUnresolvedMistake = (questionId: number): boolean => {
    return mistakes.value.some(m => m.questionId === Number(questionId) && !m.isResolved)
  }

  const resetMistakesState = () => {
    mistakes.value = []
    isLoading.value = false
    isInitialized.value = false
    const localData = getLocalCookie()
    localData.value = null
  }

  const unresolvedMistakes = computed(() => mistakes.value.filter(m => !m.isResolved))
  const resolvedMistakes = computed(() => mistakes.value.filter(m => m.isResolved))
  const resolutionRate = computed(() => {
    const total = mistakes.value.length
    if (total === 0) return 100
    return Math.round((resolvedMistakes.value.length / total) * 100)
  })

  return {
    mistakes: computed(() => mistakes.value),
    unresolvedMistakes,
    resolvedMistakes,
    unresolvedCount: computed(() => unresolvedMistakes.value.length),
    resolvedCount: computed(() => resolvedMistakes.value.length),
    totalMistakesCount: computed(() => mistakes.value.length),
    resolutionRate,
    isLoading: computed(() => isLoading.value),
    isInitialized: computed(() => isInitialized.value),
    syncMistakes,
    recordMistake,
    markResolved,
    resolveMistake: markResolved,
    isMistake,
    isUnresolvedMistake,
    resetMistakesState,
    loadMistakesFromServer,
    loadMistakesFromLocal,
  }
}
