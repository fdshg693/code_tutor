// server/api/user/mistakes.get.ts
import { database } from '~/server/utils/db/database-factory'
import { defineAuthEventHandler } from '~/server/utils/auth/handler'

export default defineAuthEventHandler(async (event, user) => {
  try {
    const mistakes = await database.getUserMistakes(user.id)

    return {
      mistakes: mistakes.map(m => ({
        id: m.id,
        questionId: m.question_id,
        mistakeCount: m.mistake_count,
        lastFailedAt: m.last_failed_at,
        isResolved: Boolean(m.is_resolved),
        resolvedAt: m.resolved_at,
        genre: m.genre || undefined,
        subgenre: m.subgenre || undefined,
        level: m.level || undefined,
      })),
      stats: {
        totalMistakes: mistakes.length,
        unresolvedCount: mistakes.filter(m => !m.is_resolved).length,
        resolvedCount: mistakes.filter(m => m.is_resolved).length,
      },
    }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error loading user mistakes:', error)
    event.res.statusCode = 500
    return { error: '弱点データの読み込みに失敗しました' }
  }
})
