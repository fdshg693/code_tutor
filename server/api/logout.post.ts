// server/api/logout.post.ts
import { defineEventHandler } from 'h3'
import { sessionService } from '~/server/utils/services/session.service'
import { getSessionIdFromCookie, clearSessionCookie } from '~/server/utils/auth/cookies'

export default defineEventHandler(async (event) => {
  const sessionId = getSessionIdFromCookie(event)

  if (sessionId) {
    await sessionService.destroySession(sessionId)
  }

  clearSessionCookie(event)

  return { success: true, message: 'ログアウトしました' }
})
