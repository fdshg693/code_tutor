import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { ref } from 'vue'
import { useUserMistakes, _resetMistakesStateForTest } from '~/composables/useUserMistakes'
import type { UserMistakeItem } from '~/composables/useUserMistakes'

// Mock useAuth
const mockIsLoggedIn = { value: false }

vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

// Mock useCookie via Nuxt test-utils
const cookieState = ref<UserMistakeItem[] | null>(null)
mockNuxtImport('useCookie', () => {
  return () => cookieState
})

describe('useUserMistakes', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.clearAllMocks()
    cookieState.value = null
    _resetMistakesStateForTest()
    mockIsLoggedIn.value = false
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('records mistakes, tracks unresolved count, and computes resolutionRate reactively', async () => {
    const {
      recordMistake,
      markResolved,
      resolveMistake,
      isMistake,
      isUnresolvedMistake,
      unresolvedMistakes,
      resolvedMistakes,
      unresolvedCount,
      resolvedCount,
      resolutionRate,
    } = useUserMistakes()

    expect(isMistake(10)).toBe(false)
    expect(unresolvedCount.value).toBe(0)
    expect(resolutionRate.value).toBe(100)
    expect(resolveMistake).toBe(markResolved)

    // Record first mistake
    await recordMistake(10, 'SELECT', 'Basic', 1)
    expect(isMistake(10)).toBe(true)
    expect(isUnresolvedMistake(10)).toBe(true)
    expect(unresolvedCount.value).toBe(1)
    expect(resolvedCount.value).toBe(0)
    expect(resolutionRate.value).toBe(0)
    expect(unresolvedMistakes.value[0].mistakeCount).toBe(1)

    // Record second mistake on same question
    await recordMistake(10, 'SELECT', 'Basic', 1)
    expect(unresolvedMistakes.value[0].mistakeCount).toBe(2)

    // Record mistake on another question
    await recordMistake(11, 'JOIN', 'Inner', 2)
    expect(unresolvedCount.value).toBe(2)
    expect(resolutionRate.value).toBe(0)

    // Resolve first mistake
    await markResolved(10)
    expect(isMistake(10)).toBe(true)
    expect(isUnresolvedMistake(10)).toBe(false)
    expect(unresolvedCount.value).toBe(1)
    expect(resolvedCount.value).toBe(1)
    expect(resolutionRate.value).toBe(50)
    expect(resolvedMistakes.value[0].isResolved).toBe(true)

    // Resolve second mistake via alias
    await resolveMistake(11)
    expect(unresolvedCount.value).toBe(0)
    expect(resolvedCount.value).toBe(2)
    expect(resolutionRate.value).toBe(100)

    // Failing again re-opens the mistake as unresolved
    await recordMistake(10, 'SELECT', 'Basic', 1)
    expect(isUnresolvedMistake(10)).toBe(true)
    expect(unresolvedCount.value).toBe(1)
    expect(resolvedCount.value).toBe(1)
    expect(resolutionRate.value).toBe(50)
  })

  it('syncs offline guest mistakes (unresolved and resolved) to server on login', async () => {
    const now = new Date().toISOString()
    cookieState.value = [
      // Unsynced unresolved mistake
      { questionId: 101, mistakeCount: 1, lastFailedAt: now, isResolved: false, genre: 'SELECT', subgenre: 'Basic', level: 1 },
      // Unsynced resolved mistake (must send record then resolve)
      { questionId: 102, mistakeCount: 1, lastFailedAt: now, isResolved: true, resolvedAt: now, genre: 'JOIN', subgenre: 'Left', level: 2 },
      // Exists on server as unresolved, resolved locally (must send resolve)
      { questionId: 103, mistakeCount: 2, lastFailedAt: now, isResolved: true, resolvedAt: now },
    ]
    mockIsLoggedIn.value = true

    const fetchMock = vi.fn()
      // 1st GET: server has 103 (unresolved)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          mistakes: [{ questionId: 103, mistakeCount: 2, lastFailedAt: now, isResolved: false }],
        }),
      })
      // POST record 101
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      // POST record 102
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      // POST resolve 102
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      // POST resolve 103
      .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true }) })
      // 2nd GET: merged server data
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          mistakes: [
            { questionId: 101, mistakeCount: 1, lastFailedAt: now, isResolved: false },
            { questionId: 102, mistakeCount: 1, lastFailedAt: now, isResolved: true, resolvedAt: now },
            { questionId: 103, mistakeCount: 2, lastFailedAt: now, isResolved: true, resolvedAt: now },
          ],
        }),
      })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { syncMistakes, unresolvedCount, resolvedCount, resolutionRate } = useUserMistakes()
    await syncMistakes(true)

    expect(fetchMock).toHaveBeenCalledTimes(6)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 101, action: 'record', genre: 'SELECT', subgenre: 'Basic', level: 1 }),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      3,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 102, action: 'record', genre: 'JOIN', subgenre: 'Left', level: 2 }),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      4,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 102, action: 'resolve' }),
      }),
    )
    expect(fetchMock).toHaveBeenNthCalledWith(
      5,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 103, action: 'resolve' }),
      }),
    )
    expect(unresolvedCount.value).toBe(1)
    expect(resolvedCount.value).toBe(2)
    expect(resolutionRate.value).toBe(67)
  })

  it('falls back to local cookie when server sync fails', async () => {
    const now = new Date().toISOString()
    cookieState.value = [
      { questionId: 50, mistakeCount: 1, lastFailedAt: now, isResolved: false },
    ]
    mockIsLoggedIn.value = true

    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch = vi.fn().mockRejectedValueOnce(new Error('Network error')) as unknown as typeof fetch

    const { syncMistakes, unresolvedCount, isInitialized } = useUserMistakes()
    await syncMistakes(true)

    expect(isInitialized.value).toBe(true)
    expect(unresolvedCount.value).toBe(1)
    expect(warnSpy).toHaveBeenCalled()
    warnSpy.mockRestore()
  })

  it('skips redundant server sync when already initialized unless force is true', async () => {
    mockIsLoggedIn.value = true
    const now = new Date().toISOString()
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        mistakes: [{ questionId: 1, mistakeCount: 1, lastFailedAt: now, isResolved: false }],
      }),
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { syncMistakes } = useUserMistakes()
    await syncMistakes()
    await syncMistakes()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    await syncMistakes(true)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('sends record and resolve actions to server when logged in and ignores resolving unknown mistakes', async () => {
    mockIsLoggedIn.value = true
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true }),
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch

    const { recordMistake, markResolved, isUnresolvedMistake } = useUserMistakes()

    // Resolving an unrecorded question should be a no-op
    await markResolved(999)
    expect(fetchMock).not.toHaveBeenCalled()

    await recordMistake(30, 'JOIN', 'LEFT', 2)
    expect(isUnresolvedMistake(30)).toBe(true)
    expect(fetchMock).toHaveBeenNthCalledWith(
      1,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 30, action: 'record', genre: 'JOIN', subgenre: 'LEFT', level: 2 }),
      }),
    )

    await markResolved(30)
    expect(isUnresolvedMistake(30)).toBe(false)
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      '/api/user/mistakes',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ questionId: 30, action: 'resolve' }),
      }),
    )

    // Resolving an already-resolved mistake should be a no-op
    await markResolved(30)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('preserves local state even when server POST fails on recordMistake / markResolved', async () => {
    mockIsLoggedIn.value = true
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    globalThis.fetch = vi.fn().mockRejectedValue(new Error('Offline')) as unknown as typeof fetch

    const { recordMistake, markResolved, isUnresolvedMistake, resolvedCount } = useUserMistakes()
    await recordMistake(40, 'SELECT', 'Basic', 1)
    expect(isUnresolvedMistake(40)).toBe(true)

    await markResolved(40)
    expect(isUnresolvedMistake(40)).toBe(false)
    expect(resolvedCount.value).toBe(1)
    expect(warnSpy).toHaveBeenCalledTimes(2)
    warnSpy.mockRestore()
  })

  it('resets mistakes state properly', async () => {
    const { recordMistake, resetMistakesState, mistakes } = useUserMistakes()

    await recordMistake(20)
    expect(mistakes.value.length).toBe(1)

    resetMistakesState()
    expect(mistakes.value.length).toBe(0)
    expect(cookieState.value).toBeNull()
  })
})
