import { ref, computed } from 'vue'
import { useSqlDb } from '~/composables/useSqlDb'
import { useSqlQuestionState, QuestionType } from '~/composables/useSqlQuestionState'
import { useSqlExecution } from '~/composables/useSqlExecution'
import { useAuth } from '~/composables/useAuth'
import { useUserProgress } from '~/composables/useUserProgress'
import { useUserMistakes } from '~/composables/useUserMistakes'
import { useSqlQuizAssistant } from '~/composables/ai/use-sql-quiz-assistant'
import { useSqlAnalysisAssistant } from '~/composables/ai/use-sql-analysis-assistant'
import type { SqlQuestion, DatabaseTable } from '~/types/data'

export interface UseSqlQuestionControllerOptions {
  disableProgressRecording?: boolean
}

export function useSqlQuestionController(options: UseSqlQuestionControllerOptions = {}) {
  const { disableProgressRecording = false } = options

  // AI services
  const { askSqlQuestion } = useSqlQuizAssistant()
  const { analyzeSql } = useSqlAnalysisAssistant()

  // Low-level composables
  const { getDatabaseByName } = useSqlDb()
  const { isLoggedIn } = useAuth()
  const { recordCorrectAnswer, isQuestionAnsweredCorrectly } = useUserProgress()
  const { recordMistake, markResolved } = useUserMistakes()
  const questionState = useSqlQuestionState()
  const {
    index,
    sql,
    isCorrect,
    aiErrorDisplay,
    aiAnswer,
    isAiLoading,
    sqlErrorDisplay,
    showAiPromptModal,
    userAnswerColumns,
    result,
    correctResult,
    currentQA,
    resetSqlAndAi,
    setNoQuestion,
  } = questionState

  const {
    executeUserSQL: executeUserSQLComposable,
    executeAnswerSQL,
    createUserCopyTables,
    createAnswerCopyTables,
    checkAnswer: checkAnswerComposable,
  } = useSqlExecution()

  // Modal states
  const showExplanationModal = ref(false)
  const explanationGenre = ref('')
  const explanationQuestionId = ref<number | undefined>(undefined)

  function openExplanationModal(data: { questionId?: number, genre: string }) {
    explanationGenre.value = data.genre
    explanationQuestionId.value = data.questionId
    showExplanationModal.value = true
  }

  function closeExplanationModal() {
    showExplanationModal.value = false
    explanationGenre.value = ''
    explanationQuestionId.value = undefined
  }

  // Answered state
  const currentQuestionAnswered = computed(() => {
    if (disableProgressRecording || currentQA.value.generated) return false
    if (!isLoggedIn.value || !index.value) return false
    return isQuestionAnsweredCorrectly(index.value)
  })

  /**
   * SqlQuestion または AI生成問題データを QuestionAnswer 形式にマッピングする
   */
  function mapQuestionToCurrentQA(question: Partial<SqlQuestion> & { DbName?: string | string[], dbNames?: string[], dbs?: DatabaseTable[], generated?: boolean, analysisCode?: string }) {
    let dbNames: string[] = []
    if (typeof question.DbName === 'string') {
      dbNames = question.DbName.split(',').map(s => s.trim()).filter(Boolean)
    }
    else if (Array.isArray(question.DbName)) {
      dbNames = question.DbName
    }
    else if (Array.isArray(question.dbNames)) {
      dbNames = question.dbNames
    }

    let dbs: DatabaseTable[] = []
    if (question.dbs && question.dbs.length > 0) {
      dbs = question.dbs
    }
    else if (dbNames.length > 0) {
      dbs = dbNames.map(getDatabaseByName).filter((db): db is DatabaseTable => db !== undefined)
    }
    else if (question.generated) {
      const defaultDb = getDatabaseByName('users')
      if (defaultDb) {
        dbs = [defaultDb]
        dbNames = ['users']
      }
    }

    const genreList = Array.isArray(question.genre)
      ? question.genre
      : (question.genre ? [question.genre] : [])

    const subgenreList = Array.isArray(question.subgenre)
      ? question.subgenre
      : (question.subgenre ? [question.subgenre] : [])

    currentQA.value = {
      id: question.id,
      question: question.question || '',
      answer: question.answer || '',
      analysisCode: question.analysisCode || '',
      type: question.type || QuestionType.EXECUTION,
      options: question.options,
      correctAnswer: question.correctAnswer,
      dbNames: dbNames,
      dbs: dbs,
      genre: genreList,
      showRecordsSql: question.showRecordsSql || '',
      subgenre: subgenreList,
      level: question.level,
      generated: question.generated || false,
    }
  }

  /**
   * 指定した問題をロードし、テーブル初期化やリセットを行う
   */
  async function loadQuestion(question: (Partial<SqlQuestion> & { DbName?: string | string[], dbNames?: string[], dbs?: DatabaseTable[], generated?: boolean, analysisCode?: string }) | null | undefined) {
    if (!question) {
      setNoQuestion()
      return
    }
    mapQuestionToCurrentQA(question)
    index.value = question.id || 0
    resetSqlAndAi()
    if (currentQA.value.dbs && currentQA.value.dbs.length > 0) {
      await createUserCopyTables(currentQA.value.dbs)
      await createAnswerCopyTables(currentQA.value.dbs)
    }
  }

  /**
   * ユーザーの SQL を実行する（構文エラー時は自動で弱点として記録）
   */
  async function executeUserSQL(currentQuestion?: SqlQuestion | null) {
    await executeUserSQLComposable(sql.value, currentQA, result, userAnswerColumns, sqlErrorDisplay)
    isCorrect.value = null

    if (sqlErrorDisplay.value && !disableProgressRecording && !currentQA.value.generated) {
      const targetId = currentQuestion?.id || currentQA.value.id || index.value
      if (targetId) {
        const genre = currentQuestion?.genre || currentQA.value.genre?.[0]
        const subgenre = currentQuestion?.subgenre || currentQA.value.subgenre?.[0]
        const level = currentQuestion?.level ?? currentQA.value.level
        await recordMistake(targetId, genre, subgenre, level)
      }
    }
  }

  /**
   * 回答を判定し、正解時は自動で学習進捗・弱点克服を記録、不正解時は弱点として記録する（練習問題モード時はスキップ）
   */
  async function checkAnswer(currentQuestion?: SqlQuestion | null) {
    await checkAnswerComposable(
      result,
      correctResult,
      isCorrect,
      () => executeAnswerSQL(currentQA, correctResult),
    )

    if (disableProgressRecording || currentQA.value.generated) {
      return
    }

    const targetId = currentQuestion?.id || currentQA.value.id || index.value
    const genre = currentQuestion?.genre || currentQA.value.genre?.[0]
    const subgenre = currentQuestion?.subgenre || currentQA.value.subgenre?.[0]
    const level = currentQuestion?.level ?? currentQA.value.level

    if (targetId) {
      if (isCorrect.value === true) {
        await recordCorrectAnswer(targetId, genre, subgenre, level)
        await markResolved(targetId)
      }
      else if (isCorrect.value === false) {
        await recordMistake(targetId, genre, subgenre, level)
      }
    }
  }

  /**
   * SQL問題に関するAIアシスタント質問を送信する
   */
  async function askAI(userPrompt: string) {
    isAiLoading.value = true
    aiErrorDisplay.value = null
    aiAnswer.value = ''

    try {
      const databasesInfo = currentQA.value.dbs.map((db) => {
        const rows = db.rows.map((row: Record<string, unknown>) => JSON.stringify(row)).join('\n')
        return `テーブル名: ${db.name}\nカラム: ${db.columns.join(', ')}\nデータ:\n${rows}`
      }).join('\n')

      const response = await askSqlQuestion(
        userPrompt,
        sql.value,
        currentQA.value.question,
        databasesInfo,
      )

      if (response.error) {
        aiErrorDisplay.value = response.error
      }
      else {
        aiAnswer.value = response.response
      }
    }
    catch (error) {
      console.error('Error calling SQL quiz assistant:', error)
      aiErrorDisplay.value = 'AIからの応答に失敗しました。'
    }
    finally {
      isAiLoading.value = false
    }
  }

  /**
   * 分析問題のユーザー回答を保存し進捗を記録する
   */
  function submitAnalysisAnswer(userAnswer: string, currentQuestion?: SqlQuestion | null) {
    if (!disableProgressRecording && !currentQA.value.generated) {
      if (isLoggedIn.value) {
        const targetId = currentQuestion?.id || currentQA.value.id || index.value
        if (targetId) {
          const genre = currentQuestion?.genre || currentQA.value.genre?.[0]
          const subgenre = currentQuestion?.subgenre || currentQA.value.subgenre?.[0]
          const level = currentQuestion?.level
          recordCorrectAnswer(targetId, genre, subgenre, level)
        }
      }
      aiAnswer.value = `✅ あなたの分析が保存されました。\n\n【あなたの回答】\n${userAnswer}\n\n「SQL分析を開始」ボタンをクリックして、AIの分析と比較してみてください。`
    }
    else {
      aiAnswer.value = `✅ あなたの分析が保存されました。\n\n【あなたの回答】\n${userAnswer}\n\n「SQL分析を開始」ボタンをクリックして、AIの分析と比較してみてください。\n\n※ この練習問題の結果はプロフィールに記録されません。`
    }
  }

  /**
   * 分析問題に関するAIアシスタント質問を送信する
   */
  async function askAnalysisAI(userPrompt: string) {
    isAiLoading.value = true
    aiErrorDisplay.value = null
    aiAnswer.value = ''

    try {
      const genre = currentQA.value.genre[0] || ''
      const response = await analyzeSql(
        userPrompt,
        genre,
        currentQA.value.analysisCode || '',
        currentQA.value.question,
      )

      if (response.error) {
        aiErrorDisplay.value = response.error
      }
      else {
        aiAnswer.value = response.response
      }
    }
    catch (error) {
      console.error('Error calling SQL analysis assistant:', error)
      aiErrorDisplay.value = 'AIからの応答に失敗しました。'
    }
    finally {
      isAiLoading.value = false
    }
  }

  return {
    // State from useSqlQuestionState
    index,
    sql,
    isCorrect,
    aiErrorDisplay,
    aiAnswer,
    isAiLoading,
    sqlErrorDisplay,
    showAiPromptModal,
    userAnswerColumns,
    result,
    correctResult,
    currentQA,
    resetSqlAndAi,
    setNoQuestion,

    // Explanation modal
    showExplanationModal,
    explanationGenre,
    explanationQuestionId,
    openExplanationModal,
    closeExplanationModal,

    // Computed
    currentQuestionAnswered,

    // Actions
    mapQuestionToCurrentQA,
    loadQuestion,
    executeUserSQL,
    checkAnswer,
    askAI,
    submitAnalysisAnswer,
    askAnalysisAI,
  }
}
