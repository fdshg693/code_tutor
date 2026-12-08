// test/unit/server/api/openai-api.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import openaiHandler from '~/server/api/openai.post'
import { AI_INPUT_LIMITS } from '~/server/utils/ai/validation'
import type { UserData } from '~/server/utils/db/types'

const {
  authMocks,
  mockDatabase,
  mockServices,
} = vi.hoisted(() => {
  const mockUser: UserData = {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    is_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    subscription_tier: 'free',
    ai_usage_count: 0,
    ai_usage_reset_at: Date.now() + 1000 * 60 * 60 * 24 * 30,
  }

  const authMocks = {
    currentUser: { ...mockUser } as UserData | null,
  }

  const mockDatabase = {
    getUserById: vi.fn(async (_id: number) => {
      return authMocks.currentUser
    }),
    updateUser: vi.fn().mockResolvedValue(true),
    consumeAiQuotaAtomically: vi.fn().mockResolvedValue(true),
  }

  const mockServices = {
    askSqlQuizAssistantService: vi.fn().mockResolvedValue({
      response: 'これはテスト回答です。',
      usedMock: false,
    }),
    analyzeSqlAssistantService: vi.fn().mockResolvedValue({
      response: 'これは分析テスト回答です。',
      usedMock: false,
    }),
  }

  return {
    authMocks,
    mockDatabase,
    mockServices,
  }
})

vi.mock('h3', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    readBody: vi.fn(async (event: any) => event._body || {}),
  }
})

vi.mock('~/server/utils/auth/guard', () => ({
  requireAuthUser: vi.fn(async () => {
    if (!authMocks.currentUser) {
      const error: any = new Error('認証が必要です')
      error.statusCode = 401
      throw error
    }
    return authMocks.currentUser
  }),
}))

vi.mock('~/server/utils/db/database-factory', () => ({
  database: mockDatabase,
}))

vi.mock('~/server/utils/ai/services', () => ({
  askSqlQuizAssistantService: mockServices.askSqlQuizAssistantService,
  analyzeSqlAssistantService: mockServices.analyzeSqlAssistantService,
}))

describe('OpenAI API Endpoint (/api/openai)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDatabase.consumeAiQuotaAtomically.mockResolvedValue(true)
    mockServices.askSqlQuizAssistantService.mockResolvedValue({
      response: 'これはテスト回答です。',
      usedMock: false,
    })
    mockServices.analyzeSqlAssistantService.mockResolvedValue({
      response: 'これは分析テスト回答です。',
      usedMock: false,
    })
    authMocks.currentUser = {
      id: 1,
      email: 'test@example.com',
      username: 'testuser',
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      subscription_tier: 'free',
      ai_usage_count: 0,
      ai_usage_reset_at: Date.now() + 1000 * 60 * 60 * 24 * 30,
    }
  })

  it('throws 401 when user is not authenticated', async () => {
    authMocks.currentUser = null
    const mockEvent = { _body: { prompt: 'SELECT * FROM users' } } as any

    await expect(openaiHandler(mockEvent)).rejects.toMatchObject({
      statusCode: 401,
    })
  })

  it('throws 400 and does NOT consume quota when prompt exceeds max length', async () => {
    const mockEvent = {
      _body: {
        prompt: 'a'.repeat(AI_INPUT_LIMITS.USER_PROMPT_MAX_LENGTH + 1),
      },
    } as any

    await expect(openaiHandler(mockEvent)).rejects.toMatchObject({
      statusCode: 400,
      statusMessage: 'Bad Request',
    })

    expect(mockServices.askSqlQuizAssistantService).not.toHaveBeenCalled()
    expect(mockDatabase.consumeAiQuotaAtomically).not.toHaveBeenCalled()
  })

  it('throws 400 and does NOT consume quota when analysisCode exceeds max length', async () => {
    const mockEvent = {
      _body: {
        userPrompt: 'パフォーマンスを分析して',
        genre: 'PERFORMANCE',
        analysisCode: 'x'.repeat(AI_INPUT_LIMITS.CODE_MAX_LENGTH + 1),
      },
    } as any

    await expect(openaiHandler(mockEvent)).rejects.toMatchObject({
      statusCode: 400,
    })

    expect(mockServices.analyzeSqlAssistantService).not.toHaveBeenCalled()
    expect(mockDatabase.consumeAiQuotaAtomically).not.toHaveBeenCalled()
  })

  it('consumes 1 quota atomically after real API succeeds and returns updated quota info', async () => {
    const mockEvent = {
      _body: {
        prompt: 'SELECT * FROM users',
      },
    } as any

    const result = await openaiHandler(mockEvent)

    expect(result).toMatchObject({
      response: 'これはテスト回答です。',
      quota: {
        usageCount: 1,
        limit: 50,
        remaining: 49,
        tier: 'free',
        isLimitReached: false,
      },
    })

    expect(mockDatabase.consumeAiQuotaAtomically).toHaveBeenCalledWith(
      1,
      50,
      expect.any(Number),
      expect.any(Number),
    )
  })

  it('does NOT consume quota when AI service returns validation or API error', async () => {
    mockServices.askSqlQuizAssistantService.mockResolvedValueOnce({
      response: '',
      error: 'SQLに関する質問のみ受け付けています。',
    })

    const mockEvent = {
      _body: {
        prompt: '今日の天気は？',
      },
    } as any

    const result = await openaiHandler(mockEvent)

    expect(result).toMatchObject({
      error: 'SQLに関する質問のみ受け付けています。',
      quota: {
        usageCount: 0,
        remaining: 50,
      },
    })
    expect(mockDatabase.consumeAiQuotaAtomically).not.toHaveBeenCalled()
  })

  it('does NOT consume quota when AI service returns mock response (OPENAI_API_KEY unset)', async () => {
    mockServices.askSqlQuizAssistantService.mockResolvedValueOnce({
      response: 'モック応答です。',
      usedMock: true,
    })

    const mockEvent = {
      _body: {
        prompt: 'SELECT * FROM users',
      },
    } as any

    const result = await openaiHandler(mockEvent)

    expect(result).toMatchObject({
      response: 'モック応答です。',
      quota: {
        usageCount: 0,
        remaining: 50,
      },
    })
    expect(mockDatabase.consumeAiQuotaAtomically).not.toHaveBeenCalled()
  })

  it('throws 429 when quota is already exceeded (50/50 for Free)', async () => {
    authMocks.currentUser = {
      ...authMocks.currentUser!,
      ai_usage_count: 50,
    }

    const mockEvent = {
      _body: {
        prompt: 'SELECT * FROM users',
      },
    } as any

    await expect(openaiHandler(mockEvent)).rejects.toMatchObject({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
    })

    expect(mockServices.askSqlQuizAssistantService).not.toHaveBeenCalled()
    expect(mockDatabase.consumeAiQuotaAtomically).not.toHaveBeenCalled()
  })

  it('throws 429 if atomic consumption fails due to concurrent quota exhaustion', async () => {
    authMocks.currentUser = {
      ...authMocks.currentUser!,
      ai_usage_count: 49,
    }
    mockDatabase.consumeAiQuotaAtomically.mockResolvedValueOnce(false)

    const mockEvent = {
      _body: {
        prompt: 'SELECT * FROM users',
      },
    } as any

    await expect(openaiHandler(mockEvent)).rejects.toMatchObject({
      statusCode: 429,
      statusMessage: 'Too Many Requests',
    })
  })

  it('handles analysis mode when genre is specified', async () => {
    const mockEvent = {
      _body: {
        userPrompt: 'パフォーマンスを分析して',
        genre: 'PERFORMANCE',
        analysisCode: 'SELECT * FROM big_table',
      },
    } as any

    const result = await openaiHandler(mockEvent)

    expect(result).toMatchObject({
      response: 'これは分析テスト回答です。',
      quota: {
        usageCount: 1,
        limit: 50,
        remaining: 49,
      },
    })

    expect(mockServices.analyzeSqlAssistantService).toHaveBeenCalled()
  })
})
