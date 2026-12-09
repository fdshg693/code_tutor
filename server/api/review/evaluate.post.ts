import { createError, readBody } from 'h3'
import { defineAuthEventHandler } from '../../utils/auth/handler'
import { assertAiQuotaAvailable, consumeAiQuotaAfterSuccess } from '../../utils/ai/quota'
import { validateReviewEvaluateRequestBody } from '../../utils/ai/validation'
import { detectReviewPromptInjection } from '../../utils/ai/prompts'
import { evaluateCodeReview } from '../../utils/ai/review-evaluator'
import { loadServerReviewCaseById } from '../../utils/review-cases/server-loader'
import { database } from '../../utils/db/database-factory'
import type { ReviewEvaluationApiResponse } from '../../utils/ai/types'

/**
 * AI 構造化コードレビュー採点エンドポイント
 *
 * 処理順:
 * 1. 認証（defineAuthEventHandler: 未認証は 401）
 * 2. 入力バリデーション（caseId 形式・reviewComment 10〜2,000文字、超過/不正時は 400、クォータ非消費）
 * 3. インジェクション事前検知（検知時は 400、クォータ非消費）
 * 4. サーバー専用ローダー（Nitro serverAssets）からケース＆非公開ルーブリック読込（不存在は 404）
 * 5. クォータ上限事前チェック（非消費、上限到達時は 429）
 * 6. OpenAI Response API 構造化採点＋zod 検証実行（失敗時は例外スロー、クォータ非消費）
 * 7. 実 API 正常完了時のみ（!usedMock）アトミックにクォータ 1 消費
 * 8. 合否（score >= 70）に応じた user_progress / user_mistakes DB 反映
 *
 * @route POST /api/review/evaluate
 */
export default defineAuthEventHandler(async (event, user): Promise<ReviewEvaluationApiResponse> => {
  const rawBody = await readBody(event)
  const { caseId, reviewComment } = validateReviewEvaluateRequestBody(rawBody)

  if (detectReviewPromptInjection(reviewComment)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'レビュー内容に採点システムへの不正な指示とみなされる表現が含まれています。コードの指摘内容のみを記述してください。',
      data: {
        code: 'AI_PROMPT_INJECTION',
      },
    })
  }

  const reviewCase = await loadServerReviewCaseById(caseId)
  if (!reviewCase) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Not Found',
      message: '指定されたレビュー演習ケースが見つかりません。',
      data: {
        code: 'REVIEW_CASE_NOT_FOUND',
        caseId,
      },
    })
  }

  // AI 利用枠の事前上限チェック（非消費）
  const currentQuota = await assertAiQuotaAvailable(user)

  try {
    const { evaluation, usedMock } = await evaluateCodeReview({
      reviewCase,
      reviewComment,
    })

    // 実 API 正常完了かつ zod 検証成功時のみアトミックに 1 消費（モック応答時は非消費）
    const quota = usedMock
      ? currentQuota
      : await consumeAiQuotaAfterSuccess(user)

    // 合否に応じた学習進捗・弱点履歴のサーバー側直接反映
    // DB 反映エラーで採点結果自体は巻き戻さず、ログ記録のうえ採点結果を返却する
    const { numericId, category, difficultyLevel, tags } = reviewCase.meta
    try {
      if (evaluation.passed) {
        const subgenre = evaluation.weaknessTags.slice(0, 2).join(', ') || undefined
        await database.saveProgress(user.id, numericId, category, subgenre, difficultyLevel)
        await database.resolveMistake(user.id, numericId)
      }
      else {
        const primaryWeaknessTag = evaluation.weaknessTags[0] || tags[0] || undefined
        await database.recordMistake(user.id, numericId, category, primaryWeaknessTag, difficultyLevel)
      }
    }
    catch (dbError) {
      console.error('Failed to persist review evaluation learning progress:', dbError)
    }

    return {
      caseId: reviewCase.meta.id,
      evaluation,
      quota,
      usedMock,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err?.statusCode) {
      throw error
    }
    console.error('Error in /api/review/evaluate:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Internal Server Error',
      message: 'AI採点の実行中にエラーが発生しました。時間をおいて再度お試しください。',
    })
  }
})
