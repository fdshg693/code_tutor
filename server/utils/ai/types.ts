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
}

export interface GeneratedQuestion {
  id: number
  level: number
  genre: SqlGenre | SqlAnalysisGenre | string
  question: string
  answer: string
  DbName: string
  explanation: string
  generated: boolean
  validationWarnings?: string[]
  suggestions?: string[]
  error?: string
}

export interface AIQuizResponse {
  question: string
  options: string[]
  correctAnswer: number
  explanation: string
  topic?: string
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
