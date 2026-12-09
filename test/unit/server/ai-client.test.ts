import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { z } from 'zod'
import {
  DEFAULT_OPENAI_MODEL,
  callOpenAI,
  callOpenAIWithMeta,
  callOpenAIJson,
  callOpenAIStructuredWithMeta,
  createOpenAIClient,
  getOpenAIConfig,
} from '~/server/utils/ai/client'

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
  openaiModel: 'gpt-6-luna',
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
      openaiModel: 'gpt-6-luna',
    }
    mockCreate.mockResolvedValue({
      output_text: 'AI response text',
    })
    mockChatCreate.mockResolvedValue({
      choices: [{ message: { content: 'Fallback chat response' } }],
    })
  })

  describe('getOpenAIConfig & createOpenAIClient', () => {
    it('should read gpt-6-luna from useRuntimeConfig by default', () => {
      const config = getOpenAIConfig()
      expect(DEFAULT_OPENAI_MODEL).toBe('gpt-6-luna')
      expect(config.apiKey).toBe('test-api-key')
      expect(config.model).toBe('gpt-6-luna')
      expect(config.hasApiKey).toBe(true)
    })

    it('should return null client when apiKey is empty', () => {
      mockRuntimeConfig.openaiApiKey = ''
      const { client, model } = createOpenAIClient()
      expect(client).toBeNull()
      expect(model).toBe('gpt-6-luna')
    })
  })

  describe('callOpenAI & callOpenAIWithMeta', () => {
    it('should use gpt-6-luna by default from runtimeConfig and return usedMock: false', async () => {
      const result = await callOpenAIWithMeta({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
        maxTokens: 1000,
      })

      expect(result).toEqual({
        text: 'AI response text',
        usedMock: false,
      })
      expect(mockCreate).toHaveBeenCalledWith({
        model: 'gpt-6-luna',
        instructions: 'system instruction',
        input: 'user input',
        max_output_tokens: 1000,
      })
    })

    it('should fallback to gpt-6-luna if openaiModel is undefined', async () => {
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
        model: 'gpt-6-luna',
        instructions: 'system instruction',
        input: 'user input',
        max_output_tokens: 2000,
      })
    })

    it('should fallback to Chat Completions API using the same gpt-6-luna model if Response API fails', async () => {
      mockCreate.mockRejectedValueOnce(new Error('Response API unsupported'))

      const result = await callOpenAIWithMeta({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
        maxTokens: 1000,
      })

      expect(result).toEqual({
        text: 'Fallback chat response',
        usedMock: false,
      })
      expect(mockChatCreate).toHaveBeenCalledWith({
        model: 'gpt-6-luna',
        messages: [
          { role: 'system', content: 'system instruction' },
          { role: 'user', content: 'user input' },
        ],
        temperature: 0.7,
        max_tokens: 1000,
      })
    })

    it('should throw error instead of falling back to mock when real API calls fail', async () => {
      mockCreate.mockRejectedValueOnce(new Error('Response API down'))
      mockChatCreate.mockRejectedValueOnce(new Error('Chat API down'))

      await expect(callOpenAIWithMeta({
        systemPrompt: 'system instruction',
        userPrompt: 'user input',
        mockResponse: 'should not be used on real API failure',
      })).rejects.toThrow('Chat API down')
    })

    it('should return mock response with usedMock: true when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-6-luna',
      }

      const result = await callOpenAIWithMeta({
        systemPrompt: 'system',
        userPrompt: 'user',
        mockResponse: 'fallback mock response',
      })

      expect(result).toEqual({
        text: 'fallback mock response',
        usedMock: true,
      })
      expect(mockCreate).not.toHaveBeenCalled()
    })

    it('should evaluate functional mock response when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-6-luna',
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
        openaiModel: 'gpt-6-luna',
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

  describe('callOpenAIStructuredWithMeta', () => {
    const sampleSchema = z.object({
      score: z.number().int().min(0).max(100),
      summary: z.string().min(1),
    })

    const sampleJsonSchema = {
      type: 'object',
      additionalProperties: false,
      required: ['score', 'summary'],
      properties: {
        score: { type: 'integer' },
        summary: { type: 'string' },
      },
    }

    it('should call Response API with text.format json_schema strict mode and return parsed data with usedMock: false', async () => {
      mockCreate.mockResolvedValueOnce({
        output_text: JSON.stringify({ score: 85, summary: '的確なレビューです' }),
      })

      const result = await callOpenAIStructuredWithMeta({
        systemPrompt: 'system prompt',
        userPrompt: 'user prompt',
        schemaName: 'review_eval',
        jsonSchema: sampleJsonSchema,
        parse: raw => sampleSchema.parse(raw),
        maxTokens: 1500,
      })

      expect(result).toEqual({
        data: { score: 85, summary: '的確なレビューです' },
        usedMock: false,
      })
      expect(mockCreate).toHaveBeenCalledWith({
        model: 'gpt-6-luna',
        instructions: 'system prompt',
        input: 'user prompt',
        max_output_tokens: 1500,
        text: {
          format: {
            type: 'json_schema',
            name: 'review_eval',
            strict: true,
            schema: sampleJsonSchema,
          },
        },
      })
      expect(mockChatCreate).not.toHaveBeenCalled()
    })

    it('should throw when zod validation fails on Response API output', async () => {
      mockCreate.mockResolvedValueOnce({
        output_text: JSON.stringify({ score: 'invalid-number', summary: '' }),
      })

      await expect(callOpenAIStructuredWithMeta({
        systemPrompt: 'system prompt',
        userPrompt: 'user prompt',
        schemaName: 'review_eval',
        jsonSchema: sampleJsonSchema,
        parse: raw => sampleSchema.parse(raw),
      })).rejects.toThrow()
    })

    it('should throw when Response API returns non-JSON output', async () => {
      mockCreate.mockResolvedValueOnce({
        output_text: 'not valid json',
      })

      await expect(callOpenAIStructuredWithMeta({
        systemPrompt: 'system prompt',
        userPrompt: 'user prompt',
        schemaName: 'review_eval',
        jsonSchema: sampleJsonSchema,
        parse: raw => sampleSchema.parse(raw),
      })).rejects.toThrow('JSONパースに失敗しました')
    })

    it('should return mock data with usedMock: true when API key is missing', async () => {
      mockRuntimeConfig = {
        openaiApiKey: '',
        openaiModel: 'gpt-6-luna',
      }

      const result = await callOpenAIStructuredWithMeta({
        systemPrompt: 'system prompt',
        userPrompt: 'user prompt',
        schemaName: 'review_eval',
        jsonSchema: sampleJsonSchema,
        parse: raw => sampleSchema.parse(raw),
        mockResponse: () => ({ score: 75, summary: 'モック採点です' }),
      })

      expect(result).toEqual({
        data: { score: 75, summary: 'モック採点です' },
        usedMock: true,
      })
      expect(mockCreate).not.toHaveBeenCalled()
    })
  })
})
