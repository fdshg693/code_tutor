import { ref } from 'vue'
import type { SqlQuestion } from '~/types/data'
import sqlQuestions from '@/data/sqlQuestions.json'

export type Questions = SqlQuestion

const typedSqlQuestions = sqlQuestions as SqlQuestion[]

export function useSqlQuiz() {
  const questions = ref<SqlQuestion[]>([])

  /**
   * 問題データを読み込み、ジャンル・サブジャンル・難易度順にソート
   * @returns ソートされた問題配列
   */
  async function loadQuestions(): Promise<SqlQuestion[]> {
    const sorted = [...typedSqlQuestions].sort((a, b) => {
      if (a.genre !== b.genre) return (a.genre || '').localeCompare(b.genre || '')
      if ((a.subgenre || '') !== (b.subgenre || '')) return (a.subgenre || '').localeCompare(b.subgenre || '')
      return (a.level || 0) - (b.level || 0)
    })

    questions.value = sorted
    return sorted
  }

  /**
   * 問題IDから問題を取得
   * @param id 問題ID
   * @returns 問題オブジェクトまたはundefined
   */
  function getQuestionById(id: number): SqlQuestion | undefined {
    return questions.value.find(q => q.id === id)
  }

  return {
    questions,
    loadQuestions,
    getQuestionById,
  }
}
