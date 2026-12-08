// server/api/user/bookmarks.post.ts
import { readBody } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { defineAuthEventHandler } from '~/server/utils/auth/handler'

interface BookmarkRequestBody {
  questionId?: unknown
  action?: unknown
}

const VALID_ACTIONS = new Set(['add', 'remove', 'toggle'])

export default defineAuthEventHandler(async (event, user) => {
  try {
    const body = (await readBody<BookmarkRequestBody | null>(event)) ?? {}
    const { questionId, action = 'toggle' } = body

    if (typeof questionId !== 'number' || !Number.isInteger(questionId) || questionId <= 0) {
      event.res.statusCode = 400
      return { error: '有効な問題IDが必要です' }
    }

    if (typeof action !== 'string' || !VALID_ACTIONS.has(action)) {
      event.res.statusCode = 400
      return { error: '無効なアクションです' }
    }

    const currentlyBookmarked = await database.isBookmarked(user.id, questionId)
    let isNowBookmarked = currentlyBookmarked

    if (action === 'add' || (action === 'toggle' && !currentlyBookmarked)) {
      await database.addBookmark(user.id, questionId)
      isNowBookmarked = true
    }
    else if (action === 'remove' || (action === 'toggle' && currentlyBookmarked)) {
      await database.removeBookmark(user.id, questionId)
      isNowBookmarked = false
    }

    return {
      success: true,
      questionId,
      isBookmarked: isNowBookmarked,
      message: isNowBookmarked ? 'ブックマークに追加しました' : 'ブックマークを解除しました',
    }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error toggling bookmark:', error)
    event.res.statusCode = 500
    return { error: 'ブックマークの更新に失敗しました' }
  }
})
