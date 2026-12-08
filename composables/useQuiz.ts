import { ref, computed } from 'vue'
import type { RandomQuestion } from '~/types/data'
import randomQuestions from '@/data/randomQuestions.json'

export type Question = RandomQuestion

const typedRandomQuestions = randomQuestions as RandomQuestion[]

export function useQuiz() {
  const allQuestions = ref<RandomQuestion[]>([])
  const questions = ref<RandomQuestion[]>([])
  const currentIndex = ref(0)
  const userAnswer = ref<string | number | null>(null)
  const result = ref<string | null>(null)
  const isAnswered = ref(false)
  const isCorrect = ref<boolean | null>(null)
  const correctNumber = ref(0)
  const wrongNumber = ref(0)
  const streak = ref(0)
  const maxStreak = ref(0)
  const selectedCategory = ref<string>('all')
  const isRoundFinished = ref(false)

  const currentQuestion = computed(() => questions.value[currentIndex.value] || null)

  const categories = computed(() => {
    const set = new Set<string>()
    typedRandomQuestions.forEach((q) => {
      if (q.category) set.add(q.category)
    })
    return ['all', ...Array.from(set)]
  })

  const progressPercent = computed(() => {
    if (questions.value.length === 0) return 0
    return Math.round(((currentIndex.value + 1) / questions.value.length) * 100)
  })

  const accuracyRate = computed(() => {
    const total = correctNumber.value + wrongNumber.value
    if (total === 0) return 0
    return Math.round((correctNumber.value / total) * 100)
  })

  /**
   * JSONファイルから問題をロード
   */
  async function loadQuestions(shuffle = true) {
    allQuestions.value = [...typedRandomQuestions]
    filterAndSetQuestions(shuffle)
  }

  function filterAndSetQuestions(shuffle = true) {
    let pool = [...allQuestions.value]
    if (selectedCategory.value !== 'all') {
      pool = pool.filter(q => q.category === selectedCategory.value)
    }
    if (shuffle) {
      pool = pool.sort(() => Math.random() - 0.5)
    }
    questions.value = pool
    currentIndex.value = 0
    userAnswer.value = null
    result.value = null
    isAnswered.value = false
    isCorrect.value = null
    isRoundFinished.value = false
  }

  function setCategory(category: string) {
    selectedCategory.value = category
    filterAndSetQuestions(true)
  }

  /**
   * ユーザー回答を判定
   */
  function checkAnswer(answerIndex?: number) {
    if (isAnswered.value) return

    if (answerIndex !== undefined) {
      userAnswer.value = answerIndex
    }

    if (userAnswer.value === null || userAnswer.value === undefined) {
      result.value = '回答を選択してください'
      return
    }

    if (!currentQuestion.value) {
      return
    }

    isAnswered.value = true

    // Multiple choice question
    if (currentQuestion.value.options && currentQuestion.value.correctAnswer !== undefined) {
      const correctIndex = currentQuestion.value.correctAnswer
      if (userAnswer.value === correctIndex) {
        result.value = '正解！🎉'
        isCorrect.value = true
        correctNumber.value++
        streak.value++
        if (streak.value > maxStreak.value) {
          maxStreak.value = streak.value
        }
      }
      else {
        const correctAnswerText = currentQuestion.value.options[correctIndex]
        result.value = `不正解… 正解は「${correctAnswerText}」です`
        isCorrect.value = false
        wrongNumber.value++
        streak.value = 0
      }
    }
    // Legacy text answer question
    else if (currentQuestion.value.answer) {
      const correct = currentQuestion.value.answer
      if (String(userAnswer.value).trim().toLowerCase() === String(correct).trim().toLowerCase()) {
        result.value = '正解！🎉'
        isCorrect.value = true
        correctNumber.value++
        streak.value++
        if (streak.value > maxStreak.value) {
          maxStreak.value = streak.value
        }
      }
      else {
        result.value = `不正解… 正解は「${correct}」です`
        isCorrect.value = false
        wrongNumber.value++
        streak.value = 0
      }
    }
  }

  /**
   * 次の問題へ
   */
  function nextQuestion() {
    if (questions.value.length === 0) {
      return
    }

    if (currentIndex.value + 1 >= questions.value.length) {
      isRoundFinished.value = true
      return
    }

    currentIndex.value++
    userAnswer.value = null
    result.value = null
    isAnswered.value = false
    isCorrect.value = null
  }

  /**
   * クイズを最初からやり直す
   */
  function restartQuiz(shuffle = true) {
    filterAndSetQuestions(shuffle)
    correctNumber.value = 0
    wrongNumber.value = 0
    streak.value = 0
  }

  return {
    questions,
    allQuestions,
    currentIndex,
    currentQuestion,
    userAnswer,
    result,
    isAnswered,
    isCorrect,
    correctNumber,
    wrongNumber,
    streak,
    maxStreak,
    selectedCategory,
    categories,
    progressPercent,
    accuracyRate,
    isRoundFinished,
    loadQuestions,
    setCategory,
    checkAnswer,
    nextQuestion,
    restartQuiz,
  }
}
