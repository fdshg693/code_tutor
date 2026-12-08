import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useSqlQuestionController } from '~/composables/useSqlQuestionController'
import type { Questions } from '~/composables/useSqlQuiz'

const mockRecordCorrectAnswer = vi.fn()
const mockIsQuestionAnsweredCorrectly = vi.fn().mockReturnValue(true)
const mockRecordMistake = vi.fn()
const mockMarkResolved = vi.fn()
const mockIsLoggedIn = { value: true }
const mockCheckAnswerFn = vi.fn()
const mockExecuteUserSQLFn = vi.fn()

// useAuth のモック
vi.mock('~/composables/useAuth', () => ({
  useAuth: () => ({
    isLoggedIn: mockIsLoggedIn,
  }),
}))

// useUserProgress のモック
vi.mock('~/composables/useUserProgress', () => ({
  useUserProgress: () => ({
    recordCorrectAnswer: mockRecordCorrectAnswer,
    isQuestionAnsweredCorrectly: mockIsQuestionAnsweredCorrectly,
    loadProgressFromServer: vi.fn(),
  }),
}))

// useUserMistakes のモック
vi.mock('~/composables/useUserMistakes', () => ({
  useUserMistakes: () => ({
    recordMistake: mockRecordMistake,
    markResolved: mockMarkResolved,
    resolveMistake: mockMarkResolved,
  }),
}))

const mockCreateUserCopyTables = vi.fn().mockResolvedValue(undefined)
const mockCreateAnswerCopyTables = vi.fn().mockResolvedValue(undefined)

// useSqlExecution のモック
vi.mock('~/composables/useSqlExecution', () => ({
  useSqlExecution: () => ({
    executeUserSQL: mockExecuteUserSQLFn,
    executeAnswerSQL: vi.fn(),
    createUserCopyTables: mockCreateUserCopyTables,
    createAnswerCopyTables: mockCreateAnswerCopyTables,
    checkAnswer: mockCheckAnswerFn,
  }),
}))

const mockAskSqlQuestion = vi.fn().mockResolvedValue({ response: 'モックのヒント回答です。' })

// useSqlQuizAssistant のモック
vi.mock('~/composables/ai/use-sql-quiz-assistant', () => ({
  useSqlQuizAssistant: () => ({
    askSqlQuestion: mockAskSqlQuestion,
    validatePrompt: vi.fn().mockReturnValue(true),
  }),
}))

describe('useSqlQuestionController', () => {
  const dummyQuestion: Questions = {
    id: 10,
    question: 'SELECT * FROM users',
    answer: 'SELECT * FROM users',
    DbName: 'users',
    genre: 'SELECT',
    subgenre: 'BASIC',
    level: 1,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn.value = true
  })

  it('should initialize with default states', () => {
    const controller = useSqlQuestionController()

    expect(controller.index.value).toBe(0)
    expect(controller.sql.value).toBe('')
    expect(controller.isCorrect.value).toBeNull()
    expect(controller.showExplanationModal.value).toBe(false)
  })

  it('should map question data correctly in mapQuestionToCurrentQA', () => {
    const controller = useSqlQuestionController()

    controller.mapQuestionToCurrentQA(dummyQuestion)

    expect(controller.currentQA.value.id).toBe(10)
    expect(controller.currentQA.value.question).toBe('SELECT * FROM users')
    expect(controller.currentQA.value.answer).toBe('SELECT * FROM users')
    expect(controller.currentQA.value.genre).toEqual(['SELECT'])
    expect(controller.currentQA.value.subgenre).toEqual(['BASIC'])
    expect(controller.currentQA.value.dbNames).toEqual(['users'])
    // テーブル情報が正しく解決されて格納されていること
    expect(controller.currentQA.value.dbs).toBeDefined()
    expect(controller.currentQA.value.dbs.length).toBeGreaterThan(0)
    expect(controller.currentQA.value.dbs[0]?.name).toBe('users')
  })

  it('should resolve multiple databases from comma-separated DbName', () => {
    const controller = useSqlQuestionController()

    controller.mapQuestionToCurrentQA({
      id: 20,
      question: 'JOIN query',
      answer: 'SELECT * FROM users JOIN customers ON users.id = customers.id',
      DbName: 'users,customers',
      genre: 'JOIN',
    })

    expect(controller.currentQA.value.dbNames).toEqual(['users', 'customers'])
    expect(controller.currentQA.value.dbs).toHaveLength(2)
    expect(controller.currentQA.value.dbs.map(d => d.name)).toEqual(['users', 'customers'])
  })

  it('should load question and reset previous states', async () => {
    const controller = useSqlQuestionController()

    controller.sql.value = 'PREVIOUS SQL'
    controller.aiAnswer.value = 'PREVIOUS AI'
    controller.isCorrect.value = true

    await controller.loadQuestion(dummyQuestion)

    expect(controller.index.value).toBe(10)
    expect(controller.sql.value).toBe('')
    expect(controller.aiAnswer.value).toBe('')
    expect(controller.isCorrect.value).toBeNull()
    expect(controller.currentQA.value.id).toBe(10)
    expect(controller.currentQA.value.dbs.length).toBeGreaterThan(0)
    expect(mockCreateUserCopyTables).toHaveBeenCalledWith(controller.currentQA.value.dbs)
    expect(mockCreateAnswerCopyTables).toHaveBeenCalledWith(controller.currentQA.value.dbs)
  })

  it('should handle null/undefined question gracefully', async () => {
    const controller = useSqlQuestionController()

    await controller.loadQuestion(null)

    expect(controller.currentQA.value.question).toBe('問題が見つかりません')
  })

  it('should control explanation modal state', () => {
    const controller = useSqlQuestionController()

    expect(controller.showExplanationModal.value).toBe(false)

    controller.openExplanationModal({ questionId: 10, genre: 'SELECT' })
    expect(controller.showExplanationModal.value).toBe(true)
    expect(controller.explanationQuestionId.value).toBe(10)
    expect(controller.explanationGenre.value).toBe('SELECT')

    controller.closeExplanationModal()
    expect(controller.showExplanationModal.value).toBe(false)
    expect(controller.explanationQuestionId.value).toBeUndefined()
    expect(controller.explanationGenre.value).toBe('')
  })

  it('should record progress and resolve mistake when answer is correct', async () => {
    mockCheckAnswerFn.mockImplementation((res, correctRes, isCorrect) => {
      isCorrect.value = true
    })

    const controller = useSqlQuestionController()
    await controller.loadQuestion(dummyQuestion)

    await controller.checkAnswer(dummyQuestion)

    expect(mockRecordCorrectAnswer).toHaveBeenCalledWith(10, 'SELECT', 'BASIC', 1)
    expect(mockMarkResolved).toHaveBeenCalledWith(10)
    expect(mockRecordMistake).not.toHaveBeenCalled()
  })

  it('should record mistake when answer is incorrect', async () => {
    mockCheckAnswerFn.mockImplementation((res, correctRes, isCorrect) => {
      isCorrect.value = false
    })

    const controller = useSqlQuestionController()
    await controller.loadQuestion(dummyQuestion)

    await controller.checkAnswer(dummyQuestion)

    expect(mockRecordMistake).toHaveBeenCalledWith(10, 'SELECT', 'BASIC', 1)
    expect(mockRecordCorrectAnswer).not.toHaveBeenCalled()
    expect(mockMarkResolved).not.toHaveBeenCalled()
  })

  it('should automatically record mistake when executeUserSQL encounters a syntax/execution error', async () => {
    mockExecuteUserSQLFn.mockImplementation((_sql, _qa, _res, _cols, sqlErrorDisplay) => {
      sqlErrorDisplay.value = 'SQLの実行中にエラーが発生しました。Syntax error'
    })

    const controller = useSqlQuestionController()
    await controller.loadQuestion(dummyQuestion)
    controller.sql.value = 'SELEC * FROM users'

    await controller.executeUserSQL()

    expect(mockRecordMistake).toHaveBeenCalledWith(10, 'SELECT', 'BASIC', 1)
  })

  it('should NOT record mistake when executeUserSQL succeeds without error', async () => {
    mockExecuteUserSQLFn.mockImplementation((_sql, _qa, _res, _cols, sqlErrorDisplay) => {
      sqlErrorDisplay.value = null
    })

    const controller = useSqlQuestionController()
    await controller.loadQuestion(dummyQuestion)
    controller.sql.value = 'SELECT * FROM users'

    await controller.executeUserSQL()

    expect(mockRecordMistake).not.toHaveBeenCalled()
  })

  it('should NOT record mistake on syntax error when disableProgressRecording is enabled', async () => {
    mockExecuteUserSQLFn.mockImplementation((_sql, _qa, _res, _cols, sqlErrorDisplay) => {
      sqlErrorDisplay.value = 'Syntax error'
    })

    const controller = useSqlQuestionController({ disableProgressRecording: true })
    await controller.loadQuestion(dummyQuestion)

    await controller.executeUserSQL()

    expect(mockRecordMistake).not.toHaveBeenCalled()
  })

  it('should save analysis answer and record progress', () => {
    const controller = useSqlQuestionController()
    controller.mapQuestionToCurrentQA(dummyQuestion)

    controller.submitAnalysisAnswer('My analysis output', dummyQuestion)

    expect(controller.aiAnswer.value).toContain('あなたの分析が保存されました')
    expect(mockRecordCorrectAnswer).toHaveBeenCalledWith(10, 'SELECT', 'BASIC', 1)
  })

  it('should NOT record progress when disableProgressRecording is enabled', async () => {
    mockCheckAnswerFn.mockImplementation((res, correctRes, isCorrect) => {
      isCorrect.value = true
    })

    const controller = useSqlQuestionController({ disableProgressRecording: true })
    await controller.loadQuestion(dummyQuestion)

    await controller.checkAnswer(dummyQuestion)
    expect(mockRecordCorrectAnswer).not.toHaveBeenCalled()

    controller.submitAnalysisAnswer('Analysis without progress', dummyQuestion)
    expect(mockRecordCorrectAnswer).not.toHaveBeenCalled()
    expect(controller.aiAnswer.value).toContain('※ この練習問題の結果はプロフィールに記録されません。')
    expect(controller.currentQuestionAnswered.value).toBe(false)
  })

  it('should handle AI generated question format correctly', async () => {
    const generatedQuestion = {
      id: 999,
      question: 'AIが作成した問題',
      answer: 'SELECT * FROM users',
      DbName: 'users',
      type: 'execution' as const,
      genre: 'SELECT',
      generated: true,
    }

    const controller = useSqlQuestionController({ disableProgressRecording: true })
    await controller.loadQuestion(generatedQuestion)

    expect(controller.currentQA.value.question).toBe('AIが作成した問題')
    expect(controller.currentQA.value.generated).toBe(true)
    expect(controller.currentQA.value.genre).toEqual(['SELECT'])
  })

  describe('askAI', () => {
    it('should pass userPrompt directly to askSqlQuestion without contextual wrapper', async () => {
      const controller = useSqlQuestionController()
      await controller.loadQuestion(dummyQuestion)
      controller.sql.value = 'SELECT * FROM users WHERE age > 20'

      const presetPrompt = 'ヒントを教えてください。ただし、絶対に答えは教えないでください'
      await controller.askAI(presetPrompt)

      expect(mockAskSqlQuestion).toHaveBeenCalledTimes(1)
      expect(mockAskSqlQuestion).toHaveBeenCalledWith(
        presetPrompt,
        'SELECT * FROM users WHERE age > 20',
        dummyQuestion.question,
        expect.stringContaining('テーブル名: users'),
      )
      // 第1引数が純粋な userPrompt であり、問題文やSQLクエリが混入していないこと
      const firstArg = mockAskSqlQuestion.mock.calls[0][0]
      expect(firstArg).toBe(presetPrompt)
      expect(firstArg).not.toContain('問題文:')
      expect(firstArg).not.toContain('正しいSQLクエリ:')

      expect(controller.aiAnswer.value).toBe('モックのヒント回答です。')
      expect(controller.aiErrorDisplay.value).toBeNull()
      expect(controller.isAiLoading.value).toBe(false)
    })

    it('should set aiErrorDisplay when askSqlQuestion returns error', async () => {
      mockAskSqlQuestion.mockResolvedValueOnce({
        response: '',
        error: 'SQLに関する質問のみ受け付けています。',
      })

      const controller = useSqlQuestionController()
      await controller.loadQuestion(dummyQuestion)

      await controller.askAI('テスト質問')

      expect(controller.aiErrorDisplay.value).toBe('SQLに関する質問のみ受け付けています。')
      expect(controller.aiAnswer.value).toBe('')
      expect(controller.isAiLoading.value).toBe(false)
    })

    it('should set fallback error message when askSqlQuestion rejects', async () => {
      mockAskSqlQuestion.mockRejectedValueOnce(new Error('Network error'))

      const controller = useSqlQuestionController()
      await controller.loadQuestion(dummyQuestion)

      await controller.askAI('テスト質問')

      expect(controller.aiErrorDisplay.value).toBe('AIからの応答に失敗しました。')
      expect(controller.isAiLoading.value).toBe(false)
    })
  })
})
