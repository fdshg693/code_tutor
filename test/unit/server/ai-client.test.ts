import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { callOpenAI, callOpenAIJson, createOpenAIClient, getOpenAIConfig } from '~/server/utils/ai/client'

const mockCreate = vi.fn()
const mockChatCreate = vi.fn()

vi.mock('openai', () => {
  return {
    default: class MockOpenAI {
      responses = {
        create: mockCreate,
      }

      chat = {
        completions: {
          create: mockChatCreate,
        },
      }
    },
  }
})

let mockRuntimeConfig = {
  openaiApiKey: 'test-api-key',
  openaiModel: 'gpt-5.6-luna',
}

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})

vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

describe('Server AI Client (server/utils/ai/client.ts)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRuntimeConfig = {
      openaiApiKey: 'test-api-key',
      openaiModel: 'gpt-5.6-luna',
    }
    mockCreate.mockResolvedValue({
      output_text: 'AI response text',
    })
    mockChatCreate.mockResolvedValue({
      choices: [{ message: { content: 'Fallback chat response' } }],
    })
  })

  describe('getOpenAIConfig & createOpenAIClient', () => {
    it('should read config from useRuntimeConfig', () => {
      const config = getOpenAIConfig()
      expect(config.apiKey).toBe('test-api-key')
      expect(config.model).toBe('gpt-5.6-luna')
      expect(config.hasApiKey).toBe(true)
    })

    it('should return null client when apiKey is empty', () => {
      mockRuntimeConfig.openaiApiKey = ''
      const { client, model } = createOpenAIClient()
      expect(client).toBeNull()
      expect(model).toBe('gpt-5.6-luna')
    })
  })

  describe('callOpenAI', () => {
    it('should use gpt-5.6-luna by default from runtimeConfig', async () => {
      const result = await callOpenAI({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
        maxTokens: 1000,
      })

      expect(result).toBe('AI response text')
      expect(mockCreate).toHaveBeenCalledWith({
        model: 'gpt-5.6-luna',
        instructions: 'system instruction',
        input: 'user input',
        max_output_tokens: 1000,
      })
    })

    it('should use injected model when openaiModel is configured in runtimeConfig', async () => {
      mockRuntimeConfig = {
        openaiApiKey: 'test-api-key',
        openaiModel: 'custom-gpt-model',
      }

      const result = await callOpenAI({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
      })

      expect(result).toBe('AI response text')
      expect(mockCreate).toHaveBeenCalledWith({
        model: 'custom-gpt-model',
        instructions: 'system instruction',
        input: 'user input',
        max_output_tokens: 2000,
      })
    })

    it('should fallback to gpt-5.6-luna if openaiModel is undefined', async () => {
      mockRuntimeConfig = {
        openaiApiKey: 'test-api-key',
        openaiModel: undefined as unknown as string,
      }

      const result = await callOpenAI({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
      })

      expect(result).toBe('AI response text')
      expect(mockCreate).toHaveBeenCalledWith({
        model: 'gpt-5.6-luna',
        instructions: 'system instruction',
        input: 'user input',
        max_output_tokens: 2000,
      })
    })

    it('should fallback to Chat Completions API if Response API fails', async () => {
      mockCreate.mockRejectedValueOnce(new Error('Response API unsupported'))

      const result = await callOpenAI({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
        maxTokens: 1000,
      })

      expect(result).toBe('Fallback chat response')
      expect(mockChatCreate).toHaveBeenCalledWith({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'system instruction' },
          { role: 'user', content: 'user input' },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      })
    })

    it('should return mock response when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-5.6-luna',
      }

      const result = await callOpenAI({
        systemPrompt: 'system',
        userPrompt: 'user',
        mockResponse: 'fallback mock response',
      })

      expect(result).toBe('fallback mock response')
      expect(mockCreate).not.toHaveBeenCalled()
    })

    it('should evaluate functional mock response when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-5.6-luna',
      }

      const result = await callOpenAI({
        systemPrompt: 'system',
        userPrompt: 'test user input',
        mockResponse: prompt => `Mock: ${prompt}`,
      })

      expect(result).toBe('Mock: test user input')
      expect(mockCreate).not.toHaveBeenCalled()
    })
  })

  describe('callOpenAIJson', () => {
    it('should parse JSON response and strip markdown fences', async () => {
      mockCreate.mockResolvedValue({
        output_text: '```json\n{"question":"Sample Q","answer":"SELECT 1"}\n```',
      })

      const result = await callOpenAIJson<{ question: string, answer: string }>({
        systemPrompt: 'system',
        userPrompt: 'user',
      })

      expect(result).toEqual({ question: 'Sample Q', answer: 'SELECT 1' })
    })

    it('should return mock object when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-5.6-luna',
      }

      const mockObj = { question: 'Mock Q', answer: 'SELECT * FROM users' }
      const result = await callOpenAIJson({
        systemPrompt: 'system',
        userPrompt: 'user',
        mockResponse: mockObj,
      })

      expect(result).toEqual(mockObj)
    })

    it('should run validator function and fail on invalid data', async () => {
      mockCreate.mockResolvedValue({
        output_text: '{"question":""}',
      })

      await expect(callOpenAIJson({
        systemPrompt: 'system',
        userPrompt: 'user',
        validate: (data: Record<string, unknown>) => Boolean(data.question) || 'Question required',
      })).rejects.toThrow('Question required')
    })
  })
})
