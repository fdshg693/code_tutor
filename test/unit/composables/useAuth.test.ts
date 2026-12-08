import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockSyncProgress = vi.fn().mockResolvedValue(undefined)
const mockResetProgressState = vi.fn()
const mockSyncBookmarks = vi.fn().mockResolvedValue(undefined)
const mockResetBookmarksState = vi.fn()
const mockSyncMistakes = vi.fn().mockResolvedValue(undefined)
const mockResetMistakesState = vi.fn()

vi.mock('~/composables/useUserProgress', () => ({
  useUserProgress: () => ({
    syncProgress: mockSyncProgress,
    resetProgressState: mockResetProgressState,
  }),
}))

vi.mock('~/composables/useUserBookmarks', () => ({
  useUserBookmarks: () => ({
    syncBookmarks: mockSyncBookmarks,
    resetBookmarksState: mockResetBookmarksState,
  }),
}))

vi.mock('~/composables/useUserMistakes', () => ({
  useUserMistakes: () => ({
    syncMistakes: mockSyncMistakes,
    resetMistakesState: mockResetMistakesState,
  }),
}))

describe('useAuth', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('should sync progress, bookmarks, and mistakes when checkAuth succeeds', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        user: { id: 1, username: 'testuser', email: 'test@example.com', is_admin: false },
      }),
    }) as unknown as typeof fetch

    const { useAuth } = await import('~/composables/useAuth')
    const { checkAuth, isLoggedIn, username } = useAuth()

    const result = await checkAuth()

    expect(result).toBe(true)
    expect(isLoggedIn.value).toBe(true)
    expect(username.value).toBe('testuser')
    expect(mockSyncProgress).toHaveBeenCalledTimes(1)
    expect(mockSyncBookmarks).toHaveBeenCalledTimes(1)
    expect(mockSyncMistakes).toHaveBeenCalledTimes(1)
  })

  it('should force-sync user data once after login without duplicate sync', async () => {
    globalThis.fetch = vi.fn()
      // POST /api/login
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true }),
      })
      // GET /api/me
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          user: { id: 1, username: 'testuser', email: 'test@example.com', is_admin: false },
        }),
      }) as unknown as typeof fetch

    const { useAuth } = await import('~/composables/useAuth')
    const { login } = useAuth()

    const result = await login('test@example.com', 'password123')

    expect(result.success).toBe(true)
    expect(mockSyncProgress).toHaveBeenCalledTimes(1)
    expect(mockSyncProgress).toHaveBeenCalledWith(true)
    expect(mockSyncBookmarks).toHaveBeenCalledTimes(1)
    expect(mockSyncBookmarks).toHaveBeenCalledWith(true)
    expect(mockSyncMistakes).toHaveBeenCalledTimes(1)
    expect(mockSyncMistakes).toHaveBeenCalledWith(true)
  })

  it('should reset auth, progress, bookmarks, and mistakes states on logout', async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    }) as unknown as typeof fetch

    const { useAuth } = await import('~/composables/useAuth')
    const { logout, isLoggedIn, userProfile } = useAuth()

    await logout()

    expect(isLoggedIn.value).toBe(false)
    expect(userProfile.value).toBeNull()
    expect(mockResetProgressState).toHaveBeenCalledTimes(1)
    expect(mockResetBookmarksState).toHaveBeenCalledTimes(1)
    expect(mockResetMistakesState).toHaveBeenCalledTimes(1)
  })
})
