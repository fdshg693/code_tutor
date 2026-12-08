import type { AIPromptConfig, AIServiceContext, AIResponse } from './types'
import { useAiQuota } from '~/composables/useAiQuota'

/**
 * Base AI service for specialized use cases
 * 各AI用途に特化したサービスのベースクラス
 */
export function createAIService(config: AIPromptConfig) {
  /**
   * AI応答を取得する
   * @param userPrompt ユーザーからの入力
   * @param context 追加のコンテキスト情報
   * @returns AI応答またはエラー
   */
  async function getResponse(userPrompt: string, context?: AIServiceContext): Promise<AIResponse> {
    try {
      // プロンプト検証（クライアント側即時チェック）
      if (config.validatePrompt && !config.validatePrompt(userPrompt)) {
        return {
          response: '',
          error: 'SQLに関する質問のみ受け付けています。',
        }
      }

      // モック応答の生成
      const mockResponse = config.generateMockResponse
        ? config.generateMockResponse(userPrompt, context)
        : '標準的なモック応答です。'

      try {
        const payload: Record<string, any> = {
          prompt: userPrompt,
          userPrompt,
          sqlQuery: context?.sqlQuery,
          question: context?.question,
          genre: context?.genre,
          analysisCode: context?.analysisCode,
          databasesInfo: context?.databasesInfo,
        }

        const data = await $fetch<string | { error?: string, response?: string, quota?: any }>('/api/openai', {
          method: 'POST',
          body: payload,
          credentials: 'include',
        })

        if (typeof data === 'object' && data !== null) {
          if (data.quota) {
            useAiQuota().updateQuotaFromResponse(data.quota)
          }
          if (data.error) {
            return { response: '', error: data.error }
          }
          if (data.response) {
            return { response: data.response }
          }
        }

        if (typeof data === 'string') {
          return { response: data }
        }

        return { response: mockResponse }
      }
      catch (fetchErr: any) {
        // 401 (認証エラー) や 429 (クォータ超過エラー) などの明示的なエラーはモックフォールバックせずユーザーに通知
        const status = fetchErr?.statusCode || fetchErr?.status || fetchErr?.response?.status
        const errorMessage = fetchErr?.data?.message || fetchErr?.data?.error || fetchErr?.message

        if (status === 401 || status === 429 || (errorMessage && (errorMessage.includes('利用枠') || errorMessage.includes('ログイン')))) {
          return {
            response: '',
            error: errorMessage || (status === 401 ? 'AI機能の利用にはログインが必要です。' : '今月のAI利用可能枠の上限に達しました。'),
          }
        }

        console.warn('API call failed or in mock environment, falling back to mock:', fetchErr?.message)
        return {
          response: mockResponse,
        }
      }
    }
    catch (error) {
      console.error('AI service error:', error)
      return {
        response: '',
        error: 'AIからの応答に失敗しました。',
      }
    }
  }

  /**
   * プロンプトの妥当性をチェック
   * @param prompt チェックするプロンプト
   * @returns 妥当性の結果
   */
  function validatePrompt(prompt: string): boolean {
    if (config.validatePrompt) {
      return config.validatePrompt(prompt)
    }
    return true
  }

  return {
    getResponse,
    validatePrompt,
    config,
  }
}
