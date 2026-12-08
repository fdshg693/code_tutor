import { defineEventHandler, readBody, createError } from 'h3'
import { askSqlQuizAssistantService, analyzeSqlAssistantService } from '../utils/ai/services'
import { requireAuthUser } from '../utils/auth/guard'
import { assertAiQuotaAvailable, consumeAiQuotaAfterSuccess } from '../utils/ai/quota'
import { validateOpenAIRequestBody } from '../utils/ai/validation'

/**
 * OpenAI API を使用した学習支援エンドポイント
 *
 * 処理順:
 * 1. 認証
 * 2. 入力文字数・型バリデーション（超過時は 400、クォータ非消費）
 * 3. クォータ上限事前チェック（非消費、上限到達時は 429）
 * 4. AI サービス実行
 * 5. 実 API 正常完了時のみ（!result.error && !result.usedMock）アトミックにクォータ消費
 *
 * @route POST /api/openai
 * @returns {Object} AI応答テキストおよび利用枠情報
 */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const rawBody = await readBody(event) || {}
  const { prompt, sqlQuery, question, userPrompt, genre, analysisCode, databasesInfo } = validateOpenAIRequestBody(rawBody)

  // AI利用枠の事前上限チェック（非消費）
  const currentQuota = await assertAiQuotaAvailable(user)

  try {
    const result = (genre || analysisCode)
      ? await analyzeSqlAssistantService({
          userPrompt: userPrompt || prompt || '',
          genre: genre || 'GENERAL',
          analysisCode,
          question,
        })
      : await askSqlQuizAssistantService({
          prompt,
          sqlQuery,
          question,
          userPrompt,
          databasesInfo,
        })

    // プロンプト検証エラーや実 API エラー時はクォータを消費しない
    if (result.error) {
      return { error: result.error, quota: currentQuota }
    }

    // API キー未設定のモック応答時はクォータを消費しない
    if (result.usedMock) {
      return {
        response: result.response,
        quota: currentQuota,
      }
    }

    // 実 API 正常完了時のみアトミックに 1 消費
    const quota = await consumeAiQuotaAfterSuccess(user)

    return {
      response: result.response,
      quota,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Error in /api/openai:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to fetch data from OpenAI API',
    })
  }
})
