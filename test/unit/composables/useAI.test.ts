import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useAI } from '~/composables/useAI'

const { mockFetch } = vi.hoisted(() => ({
  mockFetch: vi.fn(),
}))

mockNuxtImport('$fetch', () => {
  return mockFetch
})

vi.stubGlobal('$fetch', mockFetch)

describe('useAI (client composable)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFetch.mockResolvedValue('AI response text')
  })

  it('should call /api/openai endpoint with prompt', async () => {
    const { callOpenAI } = useAI()
    const result = await callOpenAI('system instruction', 'user input', 1000)

    expect(result).toBe('AI response text')
    expect(mockFetch).toHaveBeenCalledWith('/api/openai', {
      method: 'POST',
      body: {
        prompt: 'user input',
        userPrompt: 'user input',
        maxTokens: 1000,
      },
      credentials: 'include',
    })
  })

  it('should throw error when API returns error object', async () => {
    mockFetch.mockResolvedValue({ error: 'SQLに関する質問のみ受け付けています。' })

    const { callOpenAI } = useAI()
    await expect(callOpenAI('system', 'invalid prompt')).rejects.toThrow('SQLに関する質問のみ受け付けています。')
  })

  it('should return mock response in callOpenAIWithMock when fetch fails', async () => {
    mockFetch.mockRejectedValue(new Error('Network error'))

    const { callOpenAIWithMock } = useAI()
    const result = await callOpenAIWithMock('system', 'user', 'fallback mock response')

    expect(result).toBe('fallback mock response')
  })
})
