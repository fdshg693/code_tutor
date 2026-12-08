import { defineEventHandler, readBody, createError } from 'h3'
import { generateAiQuizService } from '../utils/ai/services'
import { requireAuthUser } from '../utils/auth/guard'
import { checkAndConsumeAiQuota } from '../utils/ai/quota'

/**
 * 4択AIクイズ生成エンドポイント
 *
 * @route POST /api/ai-quiz
 * @body {string} topic - クイズのテーマ
 * @returns {Object} 生成されたクイズまたはエラー
 */
export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)
  const body = await readBody(event) || {}
  const { topic } = body

  // AI利用枠チェック & 1回消費
  const quota = await checkAndConsumeAiQuota(user)

  try {
    const result = await generateAiQuizService({ topic })
    return {
      ...result,
      quota,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Error in /api/ai-quiz:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to generate AI quiz',
    })
  }
})
