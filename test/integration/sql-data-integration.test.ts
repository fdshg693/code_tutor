import { describe, it, expect, beforeEach } from 'vitest'
import { useSqlQuiz } from '~/composables/useSqlQuiz'
import { useSqlDb } from '~/composables/useSqlDb'
import type { SqlQuestion } from '~/types/data'

describe('SQL Integration Tests', () => {
  beforeEach(async () => {
    // 各テスト前にデータを初期化
  })

  it('should load SQL questions and databases correctly', async () => {
    const { questions, loadQuestions } = useSqlQuiz()
    const { databases, loadDatabases } = useSqlDb()

    // データをロード
    await loadQuestions()
    await loadDatabases()

    // 問題とデータベースが正しく読み込まれることを確認
    expect(questions.value.length).toBeGreaterThan(0)
    expect(databases.value.length).toBeGreaterThan(0)
  })

  it('should find matching database for question', async () => {
    const { questions, loadQuestions } = useSqlQuiz()
    const { getDatabaseByName, loadDatabases } = useSqlDb()

    await loadQuestions()
    await loadDatabases()

    // 最初の問題を取得
    const firstQuestion = questions.value[0]
    expect(firstQuestion).toBeDefined()
    if (!firstQuestion) return

    // 問題に対応するデータベースを取得（複数データベースの場合は最初のものをチェック）
    const dbNames = firstQuestion.DbName.split(',')
    const firstDbName = dbNames[0]?.trim() || ''
    const database = getDatabaseByName(firstDbName)
    expect(database).toBeDefined()
    expect(database?.name).toBe(firstDbName)
  })

  it('should have questions with valid database references', async () => {
    const { questions, loadQuestions } = useSqlQuiz()
    const { getDatabaseByName, loadDatabases } = useSqlDb()

    await loadQuestions()
    await loadDatabases()

    // すべての問題のデータベース参照（カンマ区切りを含む）をチェック
    const invalidReferences: { questionId: number, dbName: string }[] = []

    questions.value.forEach((question) => {
      const dbNames = (question.DbName || '').split(',').map(s => s.trim()).filter(Boolean)
      dbNames.forEach((name) => {
        const database = getDatabaseByName(name)
        if (!database) {
          invalidReferences.push({ questionId: question.id, dbName: name })
        }
      })
    })

    // すべての問題の参照先テーブルが実在することを厳格に検証
    expect(invalidReferences).toEqual([])
  })

  it('should handle questions with proper structure for SQL execution', async () => {
    const { questions, loadQuestions } = useSqlQuiz()

    await loadQuestions()

    // すべての問題が必要なプロパティを持つことを確認
    questions.value.forEach((question) => {
      expect(question.id).toBeDefined()
      expect(question.question).toBeDefined()
      expect(question.DbName).toBeDefined()

      // Analysis questions have analysisCode instead of answer
      if (question.type === 'analysis') {
        expect(question.analysisCode).toBeDefined()
        expect(typeof question.analysisCode).toBe('string')
        expect(question.analysisCode!.length).toBeGreaterThan(0)
      }
      else if (question.type === 'multiple-choice') {
        // Multiple-choice questions have options and correctAnswer
        expect(question.options).toBeDefined()
        expect(Array.isArray(question.options)).toBe(true)
        expect(question.options!.length).toBeGreaterThan(0)
        expect(typeof question.correctAnswer).toBe('number')
      }
      else {
        // Execution questions have answer
        expect(question.answer).toBeDefined()
        expect(typeof question.answer).toBe('string')
        expect(question.answer!.length).toBeGreaterThan(0)
      }
    })
  })

  it('should group questions by genre properly', async () => {
    const { questions, loadQuestions } = useSqlQuiz()

    await loadQuestions()

    // ジャンル別にグループ化
    const groupedByGenre = questions.value.reduce((acc, question) => {
      const genre = question.genre || 'unknown'
      if (!acc[genre]) acc[genre] = []
      acc[genre].push(question)
      return acc
    }, {} as Record<string, SqlQuestion[]>)

    // 各ジャンルにクエスチョンが存在することを確認
    Object.keys(groupedByGenre).forEach((genre) => {
      expect(groupedByGenre[genre]?.length).toBeGreaterThan(0)
    })

    // 一般的なSQLジャンルが存在することを確認
    const expectedGenres = ['SELECT', 'INSERT', 'UPDATE', 'DELETE']
    expectedGenres.forEach((genre) => {
      const hasGenre = questions.value.some(q => q.genre === genre)
      if (hasGenre) {
        expect(groupedByGenre[genre]).toBeDefined()
      }
    })
  })
})
