import {
  isValidSqlPrompt,
  validatePromptByGenre,
  SQL_QUIZ_SYSTEM_PROMPT,
  SQL_PERFORMANCE_SYSTEM_PROMPT,
  SQL_TRANSACTION_SYSTEM_PROMPT,
  SQL_DEADLOCK_SYSTEM_PROMPT,
  SQL_GENERAL_ANALYSIS_SYSTEM_PROMPT,
  buildSqlQuizPrompt,
  buildSqlAnalysisPrompt,
  generateSqlQuizMock,
  generateSqlAnalysisMock,
} from './prompts'
import { callOpenAIWithMeta } from './client'
import { SqlAnalysisGenre } from './types'
import type { AIResponse } from './types'

/**
 * SQLクイズ回答アシスタントサービス
 */
export async function askSqlQuizAssistantService(params: {
  prompt?: string
  sqlQuery?: string
  question?: string
  userPrompt?: string
  databasesInfo?: string
}): Promise<AIResponse> {
  const promptToValidate = params.userPrompt || params.prompt || ''

  if (!isValidSqlPrompt(promptToValidate)) {
    return {
      response: '',
      error: 'SQLに関する質問のみ受け付けています。',
    }
  }

  const rawUserPrompt = params.userPrompt || params.prompt || ''
  const enrichedPrompt = buildSqlQuizPrompt(rawUserPrompt, {
    databasesInfo: params.databasesInfo,
    sqlQuery: params.sqlQuery,
    question: params.question,
  })

  try {
    const aiResult = await callOpenAIWithMeta({
      systemPrompt: SQL_QUIZ_SYSTEM_PROMPT,
      userPrompt: enrichedPrompt,
      maxTokens: 2000,
      mockResponse: () => generateSqlQuizMock(rawUserPrompt, {
        sqlQuery: params.sqlQuery,
        question: params.question,
        userPrompt: rawUserPrompt,
      }),
      context: {
        sqlQuery: params.sqlQuery,
        question: params.question,
        userPrompt: rawUserPrompt,
      },
    })

    return {
      response: aiResult.text,
      usedMock: aiResult.usedMock,
    }
  }
  catch (error: unknown) {
    console.error('Error in askSqlQuizAssistantService:', error)
    const message = error instanceof Error ? error.message : 'AIからの応答取得に失敗しました。'
    return {
      response: '',
      error: message,
    }
  }
}

/**
 * SQL分析アシスタントサービス
 */
export async function analyzeSqlAssistantService(params: {
  userPrompt: string
  genre: SqlAnalysisGenre | string
  analysisCode?: string
  question?: string
}): Promise<AIResponse> {
  if (!validatePromptByGenre(params.userPrompt, params.genre)) {
    return {
      response: '',
      error: 'SQLに関する質問のみ受け付けています。',
    }
  }

  let systemPrompt = SQL_GENERAL_ANALYSIS_SYSTEM_PROMPT
  let maxTokens = 2000

  switch (params.genre) {
    case SqlAnalysisGenre.PERFORMANCE:
    case 'PERFORMANCE':
      systemPrompt = SQL_PERFORMANCE_SYSTEM_PROMPT
      maxTokens = 2500
      break
    case SqlAnalysisGenre.TRANSACTION:
    case 'TRANSACTION':
      systemPrompt = SQL_TRANSACTION_SYSTEM_PROMPT
      maxTokens = 2500
      break
    case SqlAnalysisGenre.DEADLOCK:
    case 'DEADLOCK':
      systemPrompt = SQL_DEADLOCK_SYSTEM_PROMPT
      maxTokens = 2500
      break
  }

  const enrichedPrompt = buildSqlAnalysisPrompt(
    params.userPrompt,
    params.genre,
    params.analysisCode,
    params.question,
  )

  try {
    const aiResult = await callOpenAIWithMeta({
      systemPrompt,
      userPrompt: enrichedPrompt,
      maxTokens,
      mockResponse: () => generateSqlAnalysisMock(params.userPrompt, params.genre, {
        analysisCode: params.analysisCode,
        question: params.question,
      }),
      context: {
        analysisCode: params.analysisCode,
        question: params.question,
        genre: params.genre,
      },
    })

    return {
      response: aiResult.text,
      usedMock: aiResult.usedMock,
    }
  }
  catch (error: unknown) {
    console.error('Error in analyzeSqlAssistantService:', error)
    const message = error instanceof Error ? error.message : 'AI分析の実行に失敗しました。'
    return {
      response: '',
      error: message,
    }
  }
}
