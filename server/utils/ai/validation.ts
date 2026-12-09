import { createError } from 'h3'

/**
 * AI エンドポイント共通の入力文字数上限
 * Phase 1 のコードレビューコメント（最大 2,000 文字）を見据えたサーバー側ガード
 */
export const AI_INPUT_LIMITS = {
  USER_PROMPT_MAX_LENGTH: 2000,
  REVIEW_COMMENT_MIN_LENGTH: 10,
  REVIEW_COMMENT_MAX_LENGTH: 2000,
  CASE_ID_MAX_LENGTH: 100,
  CODE_MAX_LENGTH: 8000,
  CONTEXT_MAX_LENGTH: 4000,
  GENRE_MAX_LENGTH: 100,
} as const

const REVIEW_CASE_ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export interface ValidatedReviewEvaluateRequestBody {
  caseId: string
  reviewComment: string
}

export interface ValidatedOpenAIRequestBody {
  prompt?: string
  sqlQuery?: string
  question?: string
  userPrompt?: string
  genre?: string
  analysisCode?: string
  databasesInfo?: string
}

/**
 * 任意文字列フィールドの型・最大文字数を検証する。
 * 不正な型または文字数超過時は 400 Bad Request をスローする。
 */
export function validateOptionalStringField(
  value: unknown,
  fieldName: string,
  maxLength: number,
): string | undefined {
  if (value === undefined || value === null) {
    return undefined
  }

  if (typeof value !== 'string') {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: `${fieldName}は文字列で指定してください。`,
      data: {
        code: 'AI_INVALID_INPUT',
        field: fieldName,
      },
    })
  }

  if (value.length > maxLength) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: `${fieldName}は${maxLength}文字以内で入力してください。`,
      data: {
        code: 'AI_INPUT_TOO_LONG',
        field: fieldName,
        maxLength,
        actualLength: value.length,
      },
    })
  }

  return value
}

/**
 * POST /api/openai リクエストボディの型・入力文字数上限を検証する。
 */
export function validateOpenAIRequestBody(body: unknown): ValidatedOpenAIRequestBody {
  if (body !== undefined && body !== null && (typeof body !== 'object' || Array.isArray(body))) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'リクエストボディの形式が不正です。',
      data: {
        code: 'AI_INVALID_INPUT',
      },
    })
  }

  const record = (body ?? {}) as Record<string, unknown>

  return {
    prompt: validateOptionalStringField(record.prompt, 'prompt', AI_INPUT_LIMITS.USER_PROMPT_MAX_LENGTH),
    userPrompt: validateOptionalStringField(record.userPrompt, 'userPrompt', AI_INPUT_LIMITS.USER_PROMPT_MAX_LENGTH),
    sqlQuery: validateOptionalStringField(record.sqlQuery, 'sqlQuery', AI_INPUT_LIMITS.CODE_MAX_LENGTH),
    analysisCode: validateOptionalStringField(record.analysisCode, 'analysisCode', AI_INPUT_LIMITS.CODE_MAX_LENGTH),
    question: validateOptionalStringField(record.question, 'question', AI_INPUT_LIMITS.CONTEXT_MAX_LENGTH),
    databasesInfo: validateOptionalStringField(record.databasesInfo, 'databasesInfo', AI_INPUT_LIMITS.CONTEXT_MAX_LENGTH),
    genre: validateOptionalStringField(record.genre, 'genre', AI_INPUT_LIMITS.GENRE_MAX_LENGTH),
  }
}

/**
 * POST /api/review/evaluate リクエストボディの型・必須・文字数制限・形式を検証する。
 */
export function validateReviewEvaluateRequestBody(body: unknown): ValidatedReviewEvaluateRequestBody {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: 'リクエストボディの形式が不正です。',
      data: {
        code: 'AI_INVALID_INPUT',
      },
    })
  }

  const record = body as Record<string, unknown>

  const rawCaseId = validateOptionalStringField(record.caseId, 'caseId', AI_INPUT_LIMITS.CASE_ID_MAX_LENGTH)
  const caseId = rawCaseId?.trim() ?? ''
  if (!caseId || !REVIEW_CASE_ID_PATTERN.test(caseId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: '有効な caseId を指定してください。',
      data: {
        code: 'AI_INVALID_INPUT',
        field: 'caseId',
      },
    })
  }

  const rawComment = validateOptionalStringField(
    record.reviewComment,
    'reviewComment',
    AI_INPUT_LIMITS.REVIEW_COMMENT_MAX_LENGTH,
  )
  const reviewComment = rawComment?.trim() ?? ''

  if (reviewComment.length < AI_INPUT_LIMITS.REVIEW_COMMENT_MIN_LENGTH) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Bad Request',
      message: `レビューコメントは${AI_INPUT_LIMITS.REVIEW_COMMENT_MIN_LENGTH}文字以上で入力してください。`,
      data: {
        code: 'AI_INPUT_TOO_SHORT',
        field: 'reviewComment',
        minLength: AI_INPUT_LIMITS.REVIEW_COMMENT_MIN_LENGTH,
        actualLength: reviewComment.length,
      },
    })
  }

  return {
    caseId,
    reviewComment,
  }
}
