import { describe, it, expect } from 'vitest'
import { useSqlQuestionState, QuestionType } from '~/composables/useSqlQuestionState'

describe('useSqlQuestionState', () => {
  it('should define QuestionType enum with correct values', () => {
    expect(QuestionType.ANALYSIS).toBe('analysis')
    expect(QuestionType.EXECUTION).toBe('execution')
    expect(QuestionType.MULTIPLE_CHOICE).toBe('multiple-choice')
  })

  it('should initialize with default state and QuestionType.EXECUTION', () => {
    const { currentQA, index, sql, isCorrect, result } = useSqlQuestionState()

    expect(index.value).toBe(0)
    expect(sql.value).toBe('')
    expect(isCorrect.value).toBeNull()
    expect(result.value).toEqual([])
    expect(currentQA.value.type).toBe(QuestionType.EXECUTION)
  })

  it('should reset SQL and AI states correctly', () => {
    const { sql, aiAnswer, isAiLoading, sqlErrorDisplay, isCorrect, resetSqlAndAi } = useSqlQuestionState()

    sql.value = 'SELECT * FROM users'
    aiAnswer.value = 'Some AI feedback'
    isAiLoading.value = true
    sqlErrorDisplay.value = 'Syntax error'
    isCorrect.value = true

    resetSqlAndAi()

    expect(sql.value).toBe('')
    expect(aiAnswer.value).toBe('')
    expect(isAiLoading.value).toBe(false)
    expect(sqlErrorDisplay.value).toBeNull()
    expect(isCorrect.value).toBeNull()
  })

  it('should set no question state with QuestionType.EXECUTION', () => {
    const { currentQA, setNoQuestion } = useSqlQuestionState()

    currentQA.value = {
      id: 1,
      question: 'Custom question',
      type: QuestionType.ANALYSIS,
      analysisCode: 'EXPLAIN ...',
      showRecordsSql: '',
      dbNames: [],
      dbs: [],
      genre: [],
      subgenre: [],
    }

    setNoQuestion()

    expect(currentQA.value.question).toBe('問題が見つかりません')
    expect(currentQA.value.type).toBe(QuestionType.EXECUTION)
  })
})
