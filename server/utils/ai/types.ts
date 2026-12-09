/**
 * Types for AI service system (Server & Shared)
 */

/**
 * SQL分析アシスタント用ジャンルEnum
 */
export enum SqlAnalysisGenre {
  PERFORMANCE = 'PERFORMANCE',
  TRANSACTION = 'TRANSACTION',
  DEADLOCK = 'DEADLOCK',
}

/**
 * SQL全般ジャンルEnum
 */
export enum SqlGenre {
  SELECT = 'SELECT',
  INSERT = 'INSERT',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  JOIN = 'JOIN',
  GROUP_BY = 'GROUP BY',
  ORDER_BY = 'ORDER BY',
  WHERE = 'WHERE',
  COUNT = 'COUNT',
  SUM = 'SUM',
  PERFORMANCE = 'PERFORMANCE',
  TRANSACTION = 'TRANSACTION',
  DEADLOCK = 'DEADLOCK',
}

export interface AIPromptConfig {
  /** システムプロンプト */
  systemPrompt: string
  /** 最大出力トークン数 */
  maxTokens: number
  /** プロンプト検証関数 */
  validatePrompt?: (prompt: string) => boolean
  /** モック応答生成関数 */
  generateMockResponse?: (userPrompt: string, context?: AIServiceContext) => string
}

export interface AIServiceContext {
  /** SQLクエリ（オプション） */
  sqlQuery?: string
  /** 質問内容（オプション） */
  question?: string
  /** データベース名（オプション） */
  dbName?: string
  /** ジャンル（オプション） */
  genre?: SqlAnalysisGenre | SqlGenre | string
  /** レベル（オプション） */
  level?: number
  /** 分析コード（オプション） */
  analysisCode?: string
  /** データベース情報（オプション） */
  databasesInfo?: string
  /** ユーザー入力（オプション） */
  userPrompt?: string
}

export interface AIResponse {
  /** AI応答テキスト */
  response: string
  /** エラーがある場合のエラーメッセージ */
  error?: string
  /** 検証警告がある場合 */
  warnings?: string[]
  /** APIキー未設定によるモック応答かどうか */
  usedMock?: boolean
}

export interface CallOpenAIResult {
  /** AI応答テキスト */
  text: string
  /** APIキー未設定によるモック応答かどうか */
  usedMock: boolean
}

export interface CallOpenAIOptions {
  systemPrompt: string
  userPrompt: string
  maxTokens?: number
  mockResponse?: string | ((userPrompt: string, context?: AIServiceContext) => string)
  context?: AIServiceContext
}

export interface CallOpenAIJsonOptions<T> {
  systemPrompt: string
  userPrompt: string
  maxTokens?: number
  mockResponse?: T | ((userPrompt: string, context?: AIServiceContext) => T)
  context?: AIServiceContext
  validate?: (parsed: T) => boolean | string
}

export interface CallOpenAIStructuredOptions<T> {
  systemPrompt: string
  userPrompt: string
  schemaName: string
  jsonSchema: Record<string, unknown>
  parse: (data: unknown) => T
  maxTokens?: number
  mockResponse?: T | ((userPrompt: string, context?: AIServiceContext) => T)
  context?: AIServiceContext
}

export interface CallOpenAIStructuredResult<T> {
  /** スキーマ検証済みの構造化出力データ */
  data: T
  /** APIキー未設定によるモック応答かどうか */
  usedMock: boolean
}

export type ReviewIssueSeverity = 'high' | 'medium' | 'low'

export interface ReviewIssueFeedback {
  title: string
  severity: ReviewIssueSeverity
  file?: string
  explanation: string
}

export interface ReviewEvaluationResult {
  score: number
  passed: boolean
  summary: string
  matchedIssues: ReviewIssueFeedback[]
  missedIssues: ReviewIssueFeedback[]
  weaknessTags: string[]
}

export interface ReviewEvaluationApiResponse {
  caseId: string
  evaluation: ReviewEvaluationResult
  quota: {
    usageCount: number
    limit: number
    remaining: number
    resetAt: number
    tier: 'free' | 'basic' | string
    isLimitReached: boolean
  }
  usedMock: boolean
}
