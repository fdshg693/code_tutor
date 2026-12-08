// test/unit/server/api/user-review-api.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createError, type H3Event } from 'h3'
import bookmarksGetHandler from '~/server/api/user/bookmarks.get'
import bookmarksPostHandler from '~/server/api/user/bookmarks.post'
import mistakesGetHandler from '~/server/api/user/mistakes.get'
import mistakesPostHandler from '~/server/api/user/mistakes.post'
import resetPostHandler from '~/server/api/user/reset.post'

const {
  mockUser,
  authMocks,
  mockDatabase,
  mockReadBody,
} = vi.hoisted(() => {
  const mockUser = {
    id: 42,
    email: 'learner@example.com',
    username: 'learner',
    is_admin: false,
    created_at: '2026-01-01T00:00:00.000Z',
    updated_at: '2026-01-01T00:00:00.000Z',
  }

  const authMocks = {
    currentUser: mockUser as typeof mockUser | null,
  }

  const mockDatabase = {
    getUserBookmarks: vi.fn(),
    isBookmarked: vi.fn(),
    addBookmark: vi.fn(),
    removeBookmark: vi.fn(),
    getUserMistakes: vi.fn(),
    recordMistake: vi.fn(),
    resolveMistake: vi.fn(),
    clearUserProgress: vi.fn(),
    clearUserBookmarks: vi.fn(),
    clearUserMistakes: vi.fn(),
  }

  const mockReadBody = vi.fn()

  return {
    mockUser,
    authMocks,
    mockDatabase,
    mockReadBody,
  }
})

vi.mock('~/server/utils/db/database-factory', () => ({
  database: mockDatabase,
}))

vi.mock('~/server/utils/auth/guard', () => ({
  requireAuthUser: vi.fn(async () => {
    if (!authMocks.currentUser) {
      throw createError({ statusCode: 401, statusMessage: 'Unauthorized', message: '認証が必要です' })
    }
    return authMocks.currentUser
  }),
  requireAdminUser: vi.fn(),
  getOptionalAuthUser: vi.fn(),
}))

vi.mock('h3', async (importOriginal) => {
  const actual = await importOriginal<typeof import('h3')>()
  return {
    ...actual,
    readBody: mockReadBody,
  }
})

function createMockEvent() {
  return {
    res: { statusCode: 200 },
    node: { res: { statusCode: 200 } },
  } as unknown as H3Event
}

describe('User Review API Endpoints (bookmarks / mistakes / reset)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authMocks.currentUser = { ...mockUser }
  })

  describe('GET /api/user/bookmarks', () => {
    it('returns 401 when unauthenticated', async () => {
      authMocks.currentUser = null
      const event = createMockEvent()
      await expect(bookmarksGetHandler(event)).rejects.toMatchObject({ statusCode: 401 })
    })

    it('returns formatted bookmarks for authenticated user', async () => {
      mockDatabase.getUserBookmarks.mockResolvedValue([
        { id: 1, user_id: 42, question_id: 10, created_at: '2026-01-02T00:00:00.000Z' },
        { id: 2, user_id: 42, question_id: 20, created_at: '2026-01-03T00:00:00.000Z' },
      ])

      const event = createMockEvent()
      const res = await bookmarksGetHandler(event)

      expect(mockDatabase.getUserBookmarks).toHaveBeenCalledWith(42)
      expect(res).toEqual({
        bookmarks: [
          { id: 1, questionId: 10, createdAt: '2026-01-02T00:00:00.000Z' },
          { id: 2, questionId: 20, createdAt: '2026-01-03T00:00:00.000Z' },
        ],
      })
    })
  })

  describe('POST /api/user/bookmarks', () => {
    it('returns 401 when unauthenticated', async () => {
      authMocks.currentUser = null
      const event = createMockEvent()
      await expect(bookmarksPostHandler(event)).rejects.toMatchObject({ statusCode: 401 })
    })

    it('rejects invalid questionId (missing, negative, float)', async () => {
      for (const badId of [undefined, 0, -5, 1.5, '10']) {
        mockReadBody.mockResolvedValue({ questionId: badId })
        const event = createMockEvent()
        const res = await bookmarksPostHandler(event)
        expect(event.res.statusCode).toBe(400)
        expect(res).toHaveProperty('error')
      }
    })

    it('rejects invalid action value', async () => {
      mockReadBody.mockResolvedValue({ questionId: 10, action: 'invalid' })
      const event = createMockEvent()
      const res = await bookmarksPostHandler(event)

      expect(event.res.statusCode).toBe(400)
      expect(res).toEqual({ error: '無効なアクションです' })
      expect(mockDatabase.addBookmark).not.toHaveBeenCalled()
      expect(mockDatabase.removeBookmark).not.toHaveBeenCalled()
    })

    it('toggles bookmark on when not currently bookmarked', async () => {
      mockReadBody.mockResolvedValue({ questionId: 10 })
      mockDatabase.isBookmarked.mockResolvedValue(false)
      mockDatabase.addBookmark.mockResolvedValue(undefined)

      const event = createMockEvent()
      const res = await bookmarksPostHandler(event)

      expect(mockDatabase.addBookmark).toHaveBeenCalledWith(42, 10)
      expect(res).toMatchObject({ success: true, questionId: 10, isBookmarked: true })
    })

    it('removes bookmark when action is remove', async () => {
      mockReadBody.mockResolvedValue({ questionId: 10, action: 'remove' })
      mockDatabase.isBookmarked.mockResolvedValue(true)
      mockDatabase.removeBookmark.mockResolvedValue(true)

      const event = createMockEvent()
      const res = await bookmarksPostHandler(event)

      expect(mockDatabase.removeBookmark).toHaveBeenCalledWith(42, 10)
      expect(res).toMatchObject({ success: true, questionId: 10, isBookmarked: false })
    })
  })

  describe('GET /api/user/mistakes', () => {
    it('returns mistakes and computed stats', async () => {
      mockDatabase.getUserMistakes.mockResolvedValue([
        {
          id: 1,
          user_id: 42,
          question_id: 101,
          mistake_count: 2,
          last_failed_at: '2026-01-05T00:00:00.000Z',
          is_resolved: false,
          resolved_at: null,
          genre: 'SELECT',
          subgenre: 'Basic',
          level: 1,
        },
        {
          id: 2,
          user_id: 42,
          question_id: 102,
          mistake_count: 1,
          last_failed_at: '2026-01-04T00:00:00.000Z',
          is_resolved: true,
          resolved_at: '2026-01-06T00:00:00.000Z',
          genre: 'JOIN',
          subgenre: 'Inner',
          level: 2,
        },
      ])

      const event = createMockEvent()
      const res = await mistakesGetHandler(event)

      expect(res).toEqual({
        mistakes: [
          {
            id: 1,
            questionId: 101,
            mistakeCount: 2,
            lastFailedAt: '2026-01-05T00:00:00.000Z',
            isResolved: false,
            resolvedAt: null,
            genre: 'SELECT',
            subgenre: 'Basic',
            level: 1,
          },
          {
            id: 2,
            questionId: 102,
            mistakeCount: 1,
            lastFailedAt: '2026-01-04T00:00:00.000Z',
            isResolved: true,
            resolvedAt: '2026-01-06T00:00:00.000Z',
            genre: 'JOIN',
            subgenre: 'Inner',
            level: 2,
          },
        ],
        stats: {
          totalMistakes: 2,
          unresolvedCount: 1,
          resolvedCount: 1,
        },
      })
    })
  })

  describe('POST /api/user/mistakes', () => {
    it('records mistake with valid payload', async () => {
      mockReadBody.mockResolvedValue({
        questionId: 101,
        action: 'record',
        genre: 'SELECT',
        subgenre: 'WHERE',
        level: 1,
      })
      mockDatabase.recordMistake.mockResolvedValue(undefined)

      const event = createMockEvent()
      const res = await mistakesPostHandler(event)

      expect(mockDatabase.recordMistake).toHaveBeenCalledWith(42, 101, 'SELECT', 'WHERE', 1)
      expect(res).toEqual({ success: true, message: '不正解を記録しました' })
    })

    it('resolves mistake when action is resolve', async () => {
      mockReadBody.mockResolvedValue({ questionId: 101, action: 'resolve' })
      mockDatabase.resolveMistake.mockResolvedValue(true)

      const event = createMockEvent()
      const res = await mistakesPostHandler(event)

      expect(mockDatabase.resolveMistake).toHaveBeenCalledWith(42, 101)
      expect(res).toEqual({ success: true, message: '弱点を克服済みに更新しました' })
    })

    it('rejects invalid questionId, level, or action', async () => {
      mockReadBody.mockResolvedValue({ questionId: -1 })
      let event = createMockEvent()
      await mistakesPostHandler(event)
      expect(event.res.statusCode).toBe(400)

      mockReadBody.mockResolvedValue({ questionId: 10, level: -2 })
      event = createMockEvent()
      await mistakesPostHandler(event)
      expect(event.res.statusCode).toBe(400)

      mockReadBody.mockResolvedValue({ questionId: 10, action: 'delete' })
      event = createMockEvent()
      await mistakesPostHandler(event)
      expect(event.res.statusCode).toBe(400)
    })
  })

  describe('POST /api/user/reset', () => {
    it('returns 401 when unauthenticated', async () => {
      authMocks.currentUser = null
      const event = createMockEvent()
      await expect(resetPostHandler(event)).rejects.toMatchObject({ statusCode: 401 })
    })

    it('clears progress, bookmarks, and mistakes for authenticated user', async () => {
      mockDatabase.clearUserProgress.mockResolvedValue(true)
      mockDatabase.clearUserBookmarks.mockResolvedValue(true)
      mockDatabase.clearUserMistakes.mockResolvedValue(true)

      const event = createMockEvent()
      const res = await resetPostHandler(event)

      expect(mockDatabase.clearUserProgress).toHaveBeenCalledWith(42)
      expect(mockDatabase.clearUserBookmarks).toHaveBeenCalledWith(42)
      expect(mockDatabase.clearUserMistakes).toHaveBeenCalledWith(42)
      expect(res).toEqual({
        success: true,
        message: 'ユーザー進捗および学習データがリセットされました',
      })
    })
  })
})
