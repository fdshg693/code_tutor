import { useSqlExplanationLinks } from '~/composables/useSqlExplanationLinks'
import { useDatabaseValidation } from '~/composables/useDatabaseValidation'
import {
  isValidSqlPrompt,
  validatePromptByGenre,
  SQL_QUIZ_SYSTEM_PROMPT,
  SQL_PERFORMANCE_SYSTEM_PROMPT,
  SQL_TRANSACTION_SYSTEM_PROMPT,
  SQL_DEADLOCK_SYSTEM_PROMPT,
  SQL_GENERAL_ANALYSIS_SYSTEM_PROMPT,
  SQL_QUESTION_GENERATION_SYSTEM_PROMPT,
  AI_QUIZ_SYSTEM_PROMPT,
  buildSqlQuizPrompt,
  buildSqlAnalysisPrompt,
  buildSqlQuestionGenerationPrompt,
  buildAiQuizUserPrompt,
  generateSqlQuizMock,
  generateSqlAnalysisMock,
  generateSqlQuestionMock,
  generateAiQuizMock,
} from './prompts'
import { callOpenAI, callOpenAIJson } from './client'
import { SqlAnalysisGenre } from './types'
import type {
  AIResponse,
  GeneratedQuestion,
  AIQuizResponse,
} from './types'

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

  const { identifyRelevantExplanations, formatExplanationLinks } = useSqlExplanationLinks()

  const rawUserPrompt = params.userPrompt || params.prompt || ''
  const enrichedPrompt = buildSqlQuizPrompt(rawUserPrompt, {
    databasesInfo: params.databasesInfo,
    sqlQuery: params.sqlQuery,
    question: params.question,
  })

  try {
    const rawAiResponse = await callOpenAI({
      systemPrompt: SQL_QUIZ_SYSTEM_PROMPT,
      userPrompt: enrichedPrompt,
      maxTokens: 2000,
      mockResponse: (p, ctx) => generateSqlQuizMock(rawUserPrompt, {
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

    // 関連解説リンクの抽出と付与
    const relevantExplanations = identifyRelevantExplanations(
      params.sqlQuery || '',
      params.question || '',
      rawUserPrompt,
    )
    const explanationLinks = formatExplanationLinks(relevantExplanations)

    return {
      response: rawAiResponse + explanationLinks,
    }
  }
  catch (error: any) {
    console.error('Error in askSqlQuizAssistantService:', error)
    return {
      response: '',
      error: error?.message || 'AIからの応答取得に失敗しました。',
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
    const rawAiResponse = await callOpenAI({
      systemPrompt,
      userPrompt: enrichedPrompt,
      maxTokens,
      mockResponse: (p, ctx) => generateSqlAnalysisMock(params.userPrompt, params.genre, {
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
      response: rawAiResponse,
    }
  }
  catch (error: any) {
    console.error('Error in analyzeSqlAssistantService:', error)
    return {
      response: '',
      error: error?.message || 'AI分析の実行に失敗しました。',
    }
  }
}

/**
 * SQL問題生成サービス
 */
export async function generateSqlQuestionService(params: {
  genre?: string
  level?: number
  dbName?: string
}): Promise<GeneratedQuestion | { error: string, availableTables?: string[] }> {
  const { genre, level, dbName } = params

  if (!genre || !level) {
    return { error: 'ジャンルとレベルを指定してください。' }
  }

  const {
    validateTable,
    getAvailableTables,
    getDatabaseSchemaForPrompt,
    validateGeneratedQuestion,
  } = useDatabaseValidation()

  if (dbName && !validateTable(dbName)) {
    return {
      error: `指定されたテーブル '${dbName}' が存在しません。`,
      availableTables: getAvailableTables(),
    }
  }

  const selectedTable = dbName || getAvailableTables()[0] || 'users'
  const schemaInfo = getDatabaseSchemaForPrompt(dbName)
  const systemPrompt = `${SQL_QUESTION_GENERATION_SYSTEM_PROMPT}\n\n${schemaInfo}`
  const userPrompt = buildSqlQuestionGenerationPrompt(genre, level, selectedTable)

  try {
    const parsed = await callOpenAIJson<{ question: string, answer: string, explanation: string }>({
      systemPrompt,
      userPrompt,
      maxTokens: 1000,
      mockResponse: () => generateSqlQuestionMock(genre, level, selectedTable),
      validate: data => Boolean(data && data.question && data.answer),
    })

    const generatedQuestion: GeneratedQuestion = {
      id: Date.now(),
      level,
      genre,
      question: parsed.question,
      answer: parsed.answer,
      DbName: selectedTable,
      explanation: parsed.explanation || '',
      generated: true,
    }

    const validation = validateGeneratedQuestion(generatedQuestion)
    if (!validation.isValid) {
      console.warn('Generated question validation warnings:', validation.errors)
      generatedQuestion.validationWarnings = validation.errors
      generatedQuestion.suggestions = validation.suggestions
    }

    return generatedQuestion
  }
  catch (error: any) {
    console.error('Error in generateSqlQuestionService:', error)
    return {
      id: Date.now(),
      level,
      genre,
      question: `${genre}に関するレベル${level}の問題を生成中にエラーが発生しました。`,
      answer: '-- Generated question parsing failed',
      DbName: selectedTable,
      explanation: 'AIの応答をパースできませんでした。',
      generated: true,
      error: error instanceof Error ? error.message : 'SQL問題の生成に失敗しました。',
    }
  }
}

/**
 * 4択AIクイズ生成サービス
 */
export async function generateAiQuizService(params: {
  topic?: string
}): Promise<{ success?: boolean, quiz?: AIQuizResponse, error?: string }> {
  const { topic } = params

  if (!topic || typeof topic !== 'string' || topic.trim().length === 0) {
    return { error: 'クイズのテーマを入力してください。' }
  }

  const cleanTopic = topic.trim().slice(0, 100)
  const userPrompt = buildAiQuizUserPrompt(cleanTopic)

  try {
    const quiz = await callOpenAIJson<AIQuizResponse>({
      systemPrompt: AI_QUIZ_SYSTEM_PROMPT,
      userPrompt,
      maxTokens: 1000,
      mockResponse: () => generateAiQuizMock(cleanTopic),
      validate: (parsed) => {
        if (
          !parsed.question
          || !Array.isArray(parsed.options)
          || parsed.options.length < 2
          || typeof parsed.correctAnswer !== 'number'
          || parsed.correctAnswer < 0
          || parsed.correctAnswer >= parsed.options.length
        ) {
          return 'AIの出力したクイズデータ形式が不正です。'
        }
        return true
      },
    })

    quiz.topic = cleanTopic

    return {
      success: true,
      quiz,
    }
  }
  catch (error: any) {
    console.error('Error in generateAiQuizService:', error)
    return {
      error: error?.message || 'AIクイズの生成中にエラーが発生しました。',
    }
  }
}
