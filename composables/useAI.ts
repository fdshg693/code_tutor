import { useAiQuota } from '~/composables/useAiQuota'

/**
 * Centralized AI service for client-side AI calls
 *
 * クライアント側から安全にAI機能を利用するための Composable です。
 * OpenAI SDK はクライアント側では直接実行せず、サーバーサイドエンドポイント (/api/openai) 経由で呼び出します。
 */
export function useAI() {
  /**
   * サーバーサイド API を呼び出してAI応答を生成
   *
   * @param systemPrompt - システム指示（後方互換性のため受け付けます）
   * @param userPrompt - ユーザー入力
   * @param maxTokens - 最大出力トークン数
   * @returns AI応答テキスト
   */
  async function callOpenAI(systemPrompt?: string, userPrompt?: string, maxTokens: number = 2000): Promise<string> {
    const prompt = userPrompt || systemPrompt || ''
    try {
      const response = await $fetch<string | { error?: string, response?: string, quota?: any }>('/api/openai', {
        method: 'POST',
        body: {
          prompt,
          userPrompt: prompt,
          maxTokens,
        },
        credentials: 'include',
      })

      if (typeof response === 'object' && response !== null) {
        if (response.quota) {
          useAiQuota().updateQuotaFromResponse(response.quota)
        }
        if (response.error) {
          throw new Error(response.error)
        }
        return response.response || ''
      }

      return typeof response === 'string' ? response : ''
    }
    catch (error) {
      console.error('Error calling /api/openai:', error)
      throw error
    }
  }

  /**
   * モック応答フォールバック付きでAI応答を取得
   *
   * @param systemPrompt - システム指示
   * @param userPrompt - ユーザー入力
   * @param mockResponse - API呼び出し失敗時またはモック時のフォールバック応答
   * @param maxTokens - 最大出力トークン数
   * @returns AI応答テキストまたはモック応答
   */
  async function callOpenAIWithMock(
    systemPrompt: string,
    userPrompt: string,
    mockResponse: string,
    maxTokens: number = 2000,
  ): Promise<string> {
    try {
      return await callOpenAI(systemPrompt, userPrompt, maxTokens)
    }
    catch (error) {
      console.warn('AI call failed, falling back to mock response:', error)
      return mockResponse
    }
  }

  return {
    callOpenAI,
    callOpenAIWithMock,
  }
}
