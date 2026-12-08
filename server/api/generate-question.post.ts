import { defineEventHandler, readBody, createError } from 'h3'
import { generateSqlQuestionService } from '../utils/ai/services'
import { requireAuthUser } from '../utils/auth/guard'
import { checkAndConsumeAiQuota } from '../utils/ai/quota'

/**
 * SQL問題動的生成エンドポイント
 *
 * @route POST /api/generate-question
 * @body {string} genre - SQLジャンル
 * @body {number} level - 難易度レベル
 * @body {string} dbName - 対象データベース名（オプション）
 * @returns {Object} 生成された問題またはエラー
 */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const body = await readBody(event) || {}
  const { genre, level, dbName } = body

  // AI利用枠チェック & 1回消費
  const quota = await checkAndConsumeAiQuota(user)

  try {
    const result = await generateSqlQuestionService({
      genre,
      level: level ? Number(level) : undefined,
      dbName,
    })

    if ('error' in result && !('id' in result)) {
      return {
        ...result,
        quota,
      }
    }

    return {
      ...result,
      quota,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Error in /api/generate-question:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to generate SQL question',
    })
  }
})
