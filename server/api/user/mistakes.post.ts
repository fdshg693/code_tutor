// server/api/user/mistakes.post.ts
import { readBody } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { defineAuthEventHandler } from '~/server/utils/auth/handler'

interface MistakeRequestBody {
  questionId?: unknown
  action?: unknown
  genre?: unknown
  subgenre?: unknown
  level?: unknown
}

export default defineAuthEventHandler(async (event, user) => {
  try {
    const body = (await readBody<MistakeRequestBody | null>(event)) ?? {}
    const { questionId, action = 'record', genre, subgenre, level } = body

    if (typeof questionId !== 'number' || !Number.isInteger(questionId) || questionId <= 0) {
      event.res.statusCode = 400
      return { error: '有効な問題IDが必要です' }
    }

    if (genre !== undefined && genre !== null && typeof genre !== 'string') {
      event.res.statusCode = 400
      return { error: 'ジャンルは文字列で指定してください' }
    }

    if (subgenre !== undefined && subgenre !== null && typeof subgenre !== 'string') {
      event.res.statusCode = 400
      return { error: 'サブジャンルは文字列で指定してください' }
    }

    if (level !== undefined && level !== null && (typeof level !== 'number' || !Number.isInteger(level) || level < 0)) {
      event.res.statusCode = 400
      return { error: 'レベルは0以上の整数で指定してください' }
    }

    if (action === 'record') {
      await database.recordMistake(
        user.id,
        questionId,
        typeof genre === 'string' ? genre : undefined,
        typeof subgenre === 'string' ? subgenre : undefined,
        typeof level === 'number' ? level : undefined,
      )
      return { success: true, message: '不正解を記録しました' }
    }
    else if (action === 'resolve') {
      await database.resolveMistake(user.id, questionId)
      return { success: true, message: '弱点を克服済みに更新しました' }
    }

    event.res.statusCode = 400
    return { error: '無効なアクションです' }
  }
  catch (error: unknown) {
    if (error && typeof error === 'object' && 'statusCode' in error) throw error
    console.error('Error recording mistake:', error)
    event.res.statusCode = 500
    return { error: '弱点データの保存に失敗しました' }
  }
})
