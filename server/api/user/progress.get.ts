// server/api/user/progress.get.ts
import { defineEventHandler } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { requireAuthUser } from '~/server/utils/auth/guard'

export default defineEventHandler(async (event) => {
  const user = await requireAuthUser(event)

  try {
    const progress = await database.getUserProgress(user.id)

    // Transform to match frontend format
    const correctAnswers = progress.map(p => ({
      questionId: p.question_id,
      answeredAt: p.answered_at,
      genre: p.genre || undefined,
      subgenre: p.subgenre || undefined,
      level: p.level || undefined,
    }))

    return {
      username: user.username,
      correctAnswers,
      stats: {
        totalCorrect: correctAnswers.length,
        lastActivity: progress[0]?.answered_at ?? new Date().toISOString(),
      },
    }
  }
  catch (error: any) {
    if (error.statusCode) throw error
    console.error('Error loading user progress:', error)
    event.res.statusCode = 500
    return { error: '進捗データの読み込みに失敗しました' }
  }
})
