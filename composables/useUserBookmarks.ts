import { ref, computed } from 'vue'
import { useAuth } from '~/composables/useAuth'

export interface BookmarkItem {
  questionId: number
  createdAt: string
}

// Module-level singleton state for user bookmarks
const globalBookmarkState = {
  bookmarkedQuestionIds: ref<number[]>([]),
  isLoading: ref(false),
  isInitialized: ref(false),
}

export const _resetBookmarksStateForTest = () => {
  globalBookmarkState.bookmarkedQuestionIds.value = []
  globalBookmarkState.isLoading.value = false
  globalBookmarkState.isInitialized.value = false
  try {
    const cookie = useCookie<number[] | null>('user_bookmarks')
    if (cookie) cookie.value = null
  }
  catch {
    // Ignore in non-Nuxt test environment
  }
}

export const useUserBookmarks = () => {
  const bookmarkedQuestionIds = globalBookmarkState.bookmarkedQuestionIds
  const isLoading = globalBookmarkState.isLoading
  const isInitialized = globalBookmarkState.isInitialized

  const getLocalCookie = () => {
    try {
      return useCookie<number[] | null>('user_bookmarks')
    }
    catch {
      return ref<number[] | null>(null)
    }
  }

  const normalizeBookmarkIds = (ids: unknown[]): number[] => {
    const uniqueIds = new Set<number>()
    for (const id of ids) {
      const numId = Number(id)
      if (Number.isInteger(numId) && numId > 0) {
        uniqueIds.add(numId)
      }
    }
    return Array.from(uniqueIds)
  }

  const saveBookmarksToLocal = (ids: number[]) => {
    const localData = getLocalCookie()
    localData.value = [...ids]
  }

  const loadBookmarksFromLocal = (): number[] => {
    const localData = getLocalCookie()
    if (!localData.value || !Array.isArray(localData.value)) {
      bookmarkedQuestionIds.value = []
      saveBookmarksToLocal([])
      return []
    }
    const normalized = normalizeBookmarkIds(localData.value)
    bookmarkedQuestionIds.value = normalized
    return bookmarkedQuestionIds.value
  }

  const loadBookmarksFromServer = async (): Promise<void> => {
    isLoading.value = true
    try {
      const response = await fetch('/api/user/bookmarks', {
        method: 'GET',
        credentials: 'include',
        headers: {
          Accept: 'application/json',
        },
      })

      if (response.ok) {
        const data = await response.json()
        const ids: number[] = Array.isArray(data.bookmarks)
          ? normalizeBookmarkIds(data.bookmarks.map((b: { questionId: number }) => b.questionId))
          : []
        bookmarkedQuestionIds.value = ids
        saveBookmarksToLocal(ids)
        isInitialized.value = true
      }
      else {
        throw new Error(`Failed to load bookmarks from server: ${response.status}`)
      }
    }
    finally {
      isLoading.value = false
    }
  }

  const syncBookmarks = async (force = false): Promise<void> => {
    if (isInitialized.value && !force) {
      return
    }

    const { isLoggedIn } = useAuth()

    if (isLoggedIn.value) {
      // Capture offline/guest local bookmarks before server fetch overwrites the cookie
      const localCookie = getLocalCookie()
      const localSnapshot = Array.isArray(localCookie.value)
        ? normalizeBookmarkIds(localCookie.value)
        : []

      try {
        await loadBookmarksFromServer()

        // Sync local offline bookmarks to server if any
        if (localSnapshot.length > 0) {
          const serverSet = new Set(bookmarkedQuestionIds.value)
          const unSynced = localSnapshot.filter(id => !serverSet.has(id))

          for (const qId of unSynced) {
            try {
              const res = await fetch('/api/user/bookmarks', {
                method: 'POST',
                credentials: 'include',
                headers: {
                  'Content-Type': 'application/json',
                  'Accept': 'application/json',
                },
                body: JSON.stringify({ questionId: qId, action: 'add' }),
              })
              if (!res.ok) {
                console.warn(`Failed to sync offline bookmark (${qId}) to server: ${res.status}`)
              }
            }
            catch (err) {
              console.warn('Failed to sync offline bookmark to server:', err)
            }
          }

          if (unSynced.length > 0) {
            await loadBookmarksFromServer()
          }
        }
      }
      catch (error) {
        console.warn('Failed to load bookmarks from server, using local fallback:', error)
        loadBookmarksFromLocal()
      }
    }
    else {
      loadBookmarksFromLocal()
    }

    isInitialized.value = true
  }

  const toggleBookmark = async (questionId: number): Promise<boolean> => {
    const numId = Number(questionId)
    const exists = bookmarkedQuestionIds.value.includes(numId)
    const isNowBookmarked = !exists

    // Update local state immediately for responsive UI
    if (exists) {
      bookmarkedQuestionIds.value = bookmarkedQuestionIds.value.filter(id => id !== numId)
    }
    else {
      bookmarkedQuestionIds.value = [...bookmarkedQuestionIds.value, numId]
    }
    saveBookmarksToLocal(bookmarkedQuestionIds.value)

    const { isLoggedIn } = useAuth()
    if (isLoggedIn.value) {
      try {
        const response = await fetch('/api/user/bookmarks', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            questionId: numId,
            action: isNowBookmarked ? 'add' : 'remove',
          }),
        })

        if (!response.ok) {
          console.warn('Failed to sync bookmark toggle to server')
        }
      }
      catch (error) {
        console.warn('Error toggling bookmark on server:', error)
      }
    }

    return isNowBookmarked
  }

  const isBookmarked = (questionId: number): boolean => {
    return bookmarkedQuestionIds.value.includes(Number(questionId))
  }

  const resetBookmarksState = () => {
    bookmarkedQuestionIds.value = []
    isLoading.value = false
    isInitialized.value = false
    const localData = getLocalCookie()
    localData.value = null
  }

  return {
    bookmarkedQuestionIds: computed(() => bookmarkedQuestionIds.value),
    bookmarkCount: computed(() => bookmarkedQuestionIds.value.length),
    isLoading: computed(() => isLoading.value),
    isInitialized: computed(() => isInitialized.value),
    syncBookmarks,
    toggleBookmark,
    isBookmarked,
    resetBookmarksState,
    loadBookmarksFromServer,
    loadBookmarksFromLocal,
  }
}
