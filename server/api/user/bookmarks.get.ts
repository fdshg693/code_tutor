// server/api/user/bookmarks.get.ts
import { database } from '~/server/utils/db/database-factory'
import { defineAuthEventHandler } from '~/server/utils/auth/handler'

export default defineAuthEventHandler(async (event, user) => {
  try {
    const bookmarks = await database.getUserBookmarks(user.id)

    return {
      bookmarks: bookmarks.map(b => ({
        id: b.id,
        questionId: b.question_id,
        createdAt: b.created_at,
      })),
    }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error loading user bookmarks:', error)
    event.res.statusCode = 500
    return { error: 'ブックマークの読み込みに失敗しました' }
  }
})
