import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import { useUserBookmarks, _resetBookmarksStateForTest } from '~/composables/useUserBookmarks'

// Mock useAuth
const mockIsLoggedIn = { value: false }

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

// Mock useCookie via Nuxt test-utils
const cookieState = ref<number[] | null>(null)
mockNuxtImport('useCookie', () => {
  return () => cookieState
})

describe('useUserBookmarks', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.clearAllMocks()
    cookieState.value = null
    _resetBookmarksStateForTest()
    mockIsLoggedIn.value = false
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('toggles bookmarks in local state when logged out', async () => {
    const { isBookmarked, toggleBookmark, bookmarkedQuestionIds, bookmarkCount } = useUserBookmarks()

    expect(isBookmarked(1)).toBe(false)
    expect(bookmarkCount.value).toBe(0)

    const isNowBookmarked = await toggleBookmark(1)
    expect(isNowBookmarked).toBe(true)
    expect(isBookmarked(1)).toBe(true)
    expect(bookmarkedQuestionIds.value).toContain(1)
    expect(bookmarkCount.value).toBe(1)
    expect(cookieState.value).toEqual([1])

    // Toggle off
    const toggledOff = await toggleBookmark(1)
    expect(toggledOff).toBe(false)
    expect(isBookmarked(1)).toBe(false)
    expect(bookmarkCount.value).toBe(0)
    expect(cookieState.value).toEqual([])
  })

  it('loads bookmarks from local cookie when logged out via syncBookmarks and normalizes invalid values', async () => {
    cookieState.value = [3, 7, 3, 0, -2, Number('abc')]
    const { syncBookmarks, bookmarkedQuestionIds, isInitialized } = useUserBookmarks()

    await syncBookmarks()

    expect(isInitialized.value).toBe(true)
    expect(bookmarkedQuestionIds.value).toEqual([3, 7])
  })

  it('skips redundant server sync when already initialized unless force is true', async () => {
    mockIsLoggedIn.value = true
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ bookmarks: [{ questionId: 5 }] }),
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { syncBookmarks } = useUserBookmarks()
    await syncBookmarks()
    await syncBookmarks()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await syncBookmarks(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('sends add and remove actions to server when toggling bookmark while logged in', async () => {
    mockIsLoggedIn.value = true
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { toggleBookmark, isBookmarked } = useUserBookmarks()

    expect(await toggleBookmark(15)).toBe(true)
    expect(isBookmarked(15)).toBe(true)
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/user/bookmarks',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 15, action: 'add' }),
      }),
    )

    expect(await toggleBookmark(15)).toBe(false)
    expect(isBookmarked(15)).toBe(false)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/user/bookmarks',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 15, action: 'remove' }),
      }),
    )
  })

  it('syncs offline guest bookmarks to server on login without losing local cookie entries', async () => {
    // Guest bookmarked question 10 and 20 before login
    cookieState.value = [10, 20]
    mockIsLoggedIn.value = true

    const fetchMock = vi.fn()
      // 1st GET: server only has [10, 30]
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ bookmarks: [{ questionId: 10 }, { questionId: 30 }] }),
      })
      // POST for unsynced question 20
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, questionId: 20, isBookmarked: true }),
      })
      // 2nd GET: merged server bookmarks
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ bookmarks: [{ questionId: 10 }, { questionId: 20 }, { questionId: 30 }] }),
      })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { syncBookmarks, bookmarkedQuestionIds, bookmarkCount } = useUserBookmarks()
    await syncBookmarks(true)

    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/user/bookmarks',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 20, action: 'add' }),
      }),
    )
    expect(bookmarkedQuestionIds.value).toEqual([10, 20, 30])
    expect(bookmarkCount.value).toBe(3)
  })

  it('falls back to local cookie when server sync fails', async () => {
    cookieState.value = [4, 8]
    mockIsLoggedIn.value = true

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error')) as unknown as typeof fetch

    const { syncBookmarks, bookmarkedQuestionIds, isInitialized } = useUserBookmarks()
    await syncBookmarks(true)

    expect(isInitialized.value).toBe(true)
    expect(bookmarkedQuestionIds.value).toEqual([4, 8])
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('keeps local toggle state even when server POST fails while logged in', async () => {
    mockIsLoggedIn.value = true
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Offline')) as unknown as typeof fetch

    const { toggleBookmark, isBookmarked } = useUserBookmarks()
    const result = await toggleBookmark(12)

    expect(result).toBe(true)
    expect(isBookmarked(12)).toBe(true)
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('resets state correctly', async () => {
    const { toggleBookmark, isBookmarked, resetBookmarksState, bookmarkCount } = useUserBookmarks()

    await toggleBookmark(5)
    expect(isBookmarked(5)).toBe(true)

    resetBookmarksState()
    expect(isBookmarked(5)).toBe(false)
    expect(bookmarkCount.value).toBe(0)
    expect(cookieState.value).toBeNull()
  })
})
