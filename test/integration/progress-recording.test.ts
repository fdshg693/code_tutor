// test/integration/progress-recording.test.ts
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { database } from '~/server/utils/db/database-factory'
import progressPostHandler from '~/server/api/user/progress.post'
import progressGetHandler from '~/server/api/user/progress.get'

const { authMocks } = vi.hoisted(() => {
  const testUser = {
    id: 1,
    email: 'test-user@example.com',
    username: 'テストユーザー',
    is_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  return {
    authMocks: {
      currentUser: { ...testUser } as any,
    },
  }
})

vi.mock('~/server/utils/auth/guard', () => ({
  requireAuthUser: vi.fn(async () => {
    if (!authMocks.currentUser) {
      const error: any = new Error('Unauthorized')
      error.statusCode = 401
      throw error
    }
    return authMocks.currentUser
  }),
}))

vi.mock('h3', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    readBody: vi.fn(async (event: any) => event._body || {}),
  }
})

describe('Progress Recording Integration', () => {
  const testProgressData = {
    questionId: 99,
    genre: 'TEST',
    subgenre: 'Integration',
    level: 1,
  }

  beforeEach(async () => {
    authMocks.currentUser = {
      id: 1,
      email: 'test-user@example.com',
      username: 'テストユーザー',
      is_admin: false,
    }
    await database.clearUserProgress(1)
  })

  afterEach(async () => {
    await database.clearUserProgress(1)
  })

  it('should save progress successfully', async () => {
    const mockEvent = {
      res: { statusCode: 200 },
      _body: testProgressData,
    } as any

    const progressResponse = await progressPostHandler(mockEvent)

    expect(progressResponse.success).toBe(true)
    expect(progressResponse.message).toBe('進捗が保存されました')
  })

  it('should retrieve progress successfully', async () => {
    // 1. Save progress first
    const mockPostEvent = {
      res: { statusCode: 200 },
      _body: testProgressData,
    } as any
    await progressPostHandler(mockPostEvent)

    // 2. Retrieve progress
    const mockGetEvent = {
      res: { statusCode: 200 },
    } as any
    const progressResponse: any = await progressGetHandler(mockGetEvent)

    expect(progressResponse.username).toBe('テストユーザー')
    expect(progressResponse.correctAnswers).toBeDefined()
    expect(Array.isArray(progressResponse.correctAnswers)).toBe(true)
    expect(progressResponse.correctAnswers.length).toBeGreaterThan(0)
    expect(progressResponse.correctAnswers[0].questionId).toBe(99)
    expect(progressResponse.stats).toBeDefined()
    expect(progressResponse.stats.totalCorrect).toBeGreaterThan(0)
  })

  it('should return 401 for unauthenticated request', async () => {
    authMocks.currentUser = null

    const mockEvent = {
      res: { statusCode: 200 },
      _body: testProgressData,
    } as any

    await expect(progressPostHandler(mockEvent)).rejects.toThrow()
  })

  it('should validate required fields (missing questionId)', async () => {
    const mockEvent = {
      res: { statusCode: 200 },
      _body: {
        genre: 'TEST',
        subgenre: 'Integration',
      },
    } as any

    const response = await progressPostHandler(mockEvent)

    expect(mockEvent.res.statusCode).toBe(400)
    expect(response.error).toBe('有効な問題IDが必要です')
  })
})
