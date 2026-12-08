import { sqlQuestionGenerationConfig } from './configs'
import { useDatabaseValidation } from '../useDatabaseValidation'
import type { GeneratedQuestion, SqlGenre, SqlAnalysisGenre } from './types'

/**
 * SQL問題生成アシスタント
 * クライアント側から /api/generate-question エンドポイントを呼び出す
 */
export function useSqlQuestionGenerator() {
  const {
    validateTable,
    getAvailableTables,
  } = useDatabaseValidation()

  /**
   * SQL問題を生成
   * @param genre ジャンル
   * @param level レベル (1-5)
   * @param dbName データベース名 (オプション)
   * @returns 生成された問題またはエラー
   */
  async function generateQuestion(
    genre: SqlGenre | SqlAnalysisGenre | string,
    level: number,
    dbName?: string,
  ): Promise<GeneratedQuestion> {
    try {
      // パラメータ検証
      if (!genre || !level) {
        throw new Error('ジャンルとレベルを指定してください。')
      }

      // データベース名の検証
      if (dbName && !validateTable(dbName)) {
        throw new Error(`指定されたテーブル '${dbName}' が存在しません。`)
      }

      const response = await $fetch<GeneratedQuestion | { error?: string }>('/api/generate-question', {
        method: 'POST',
        body: { genre, level, dbName },
      })

      if ('error' in response && response.error && !('question' in response)) {
        throw new Error(response.error)
      }

      return response as GeneratedQuestion
    }
    catch (error: any) {
      console.error('Error generating SQL question:', error)

      const selectedTable = dbName || getAvailableTables()[0] || 'users'
      // エラー時のフォールバック応答
      return {
        id: Date.now(),
        level: level,
        genre: genre,
        question: `${genre}に関するレベル${level}の問題を生成中にエラーが発生しました。`,
        answer: `-- Generated question parsing failed`,
        DbName: selectedTable,
        explanation: 'AIの応答をパースできませんでした。',
        generated: true,
        error: error instanceof Error ? error.message : 'SQL問題の生成に失敗しました。',
      }
    }
  }

  /**
   * 利用可能なテーブル一覧を取得
   * @returns テーブル名の配列
   */
  function getAvailableTableList(): string[] {
    return getAvailableTables()
  }

  /**
   * テーブルの存在確認
   * @param tableName テーブル名
   * @returns 存在するかどうか
   */
  function isValidTable(tableName: string): boolean {
    return validateTable(tableName)
  }

  function validatePrompt(prompt: string): boolean {
    return sqlQuestionGenerationConfig.validatePrompt ? sqlQuestionGenerationConfig.validatePrompt(prompt) : true
  }

  return {
    generateQuestion,
    getAvailableTableList,
    isValidTable,
    validatePrompt,
  }
}
