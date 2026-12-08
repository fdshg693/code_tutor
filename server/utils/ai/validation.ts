import { createError } from 'h3'

/**
 * AI エンドポイント共通の入力文字数上限
 * Phase 1 のコードレビューコメント（最大 2,000 文字）を見据えたサーバー側ガード
 */
export const AI_INPUT_LIMITS = {
  USER_PROMPT_MAX_LENGTH: 2000,
  CODE_MAX_LENGTH: 8000,
  CONTEXT_MAX_LENGTH: 4000,
  GENRE_MAX_LENGTH: 100,
} as const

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
