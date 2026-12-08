import { defineEventHandler, readBody, createError } from 'h3'
import { askSqlQuizAssistantService, analyzeSqlAssistantService } from '../utils/ai/services'
import { requireAuthUser } from '../utils/auth/guard'
import { checkAndConsumeAiQuota } from '../utils/ai/quota'

/**
 * OpenAI API を使用したSQL学習支援エンドポイント
 *
 * @route POST /api/openai
 * @body {string} prompt - ユーザーからのプロンプト
 * @body {string} sqlQuery - 分析対象のSQLクエリ（オプション）
 * @body {string} question - 質問内容（オプション）
 * @body {string} userPrompt - ユーザー入力プロンプト（オプション）
 * @body {string} genre - 分析ジャンル（オプション）
 * @body {string} analysisCode - 分析対象コード（オプション）
 * @body {string} databasesInfo - データベース情報（オプション）
 * @returns {Object} AI応答テキストおよび利用枠情報
 */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const body = await readBody(event) || {}
  const { prompt, sqlQuery, question, userPrompt, genre, analysisCode, databasesInfo } = body

  // AI利用枠チェック & 1回消費
  const quota = await checkAndConsumeAiQuota(user)

  try {
    // ジャンルまたは分析コードが指定されている場合は分析サービスを実行
    if (genre || analysisCode) {
      const result = await analyzeSqlAssistantService({
        userPrompt: userPrompt || prompt || '',
        genre: genre || 'GENERAL',
        analysisCode,
        question,
      })

      if (result.error) {
        return { error: result.error, quota }
      }

      return {
        response: result.response,
        quota,
      }
    }

    // 通常のSQLクイズアシスタントサービスを実行
    const result = await askSqlQuizAssistantService({
      prompt,
      sqlQuery,
      question,
      userPrompt,
      databasesInfo,
    })

    if (result.error) {
      return { error: result.error, quota }
    }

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
