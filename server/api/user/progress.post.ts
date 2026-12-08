// server/api/user/progress.post.ts
import { defineEventHandler, readBody } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { requireAuthUser } from '~/server/utils/auth/guard'

interface SaveProgressRequest {
  questionId: number
  genre?: string
  subgenre?: string
  level?: number
}

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)

  try {
    const { questionId, genre, subgenre, level } = await readBody<SaveProgressRequest>(event)

    if (!questionId || typeof questionId !== 'number') {
      event.res.statusCode = 400
      return { error: '有効な問題IDが必要です' }
    }

    // Save progress to database
    await database.saveProgress(user.id, questionId, genre, subgenre, level)

    return { success: true, message: '進捗が保存されました' }
  }
  catch (error: any) {
    if (error.statusCode) throw error
    console.error('Error saving user progress:', error)
    event.res.statusCode = 500
    return { error: '進捗データの保存に失敗しました' }
  }
})
