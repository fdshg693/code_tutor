// server/api/user/reset.post.ts
import { database } from '~/server/utils/db/database-factory'
import { defineAuthEventHandler } from '~/server/utils/auth/handler'

export default defineAuthEventHandler(async (event, user) => {
  try {
    await Promise.all([
      database.clearUserProgress(user.id),
      database.clearUserBookmarks(user.id),
      database.clearUserMistakes(user.id),
    ])

    return {
      success: true,
      message: 'ユーザー進捗および学習データがリセットされました',
    }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error resetting user progress:', error)
    event.res.statusCode = 500
    return { error: 'データのリセットに失敗しました' }
  }
})
