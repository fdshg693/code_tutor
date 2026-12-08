// server/api/auth/verify-email.post.ts
import { defineEventHandler, readBody } from 'h3'
import { verificationService } from '~/server/utils/services/verification.service'
import { sessionService } from '~/server/utils/services/session.service'
import { setSessionCookie } from '~/server/utils/auth/cookies'

interface VerifyEmailRequest {
  token: string
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<VerifyEmailRequest>(event)
    const token = body?.token

    if (!token || typeof token !== 'string') {
      event.res.statusCode = 400
      return {
        success: false,
        message: '検証トークンが必要です',
      }
    }

    const result = await verificationService.verifyToken(token)

    if (!result.success || !result.user) {
      event.res.statusCode = 400
      return {
        success: false,
        message: result.message || 'メールアドレスの検証に失敗しました',
      }
    }

    // 検証成功時にセッションを作成して自動ログイン
    const sessionId = await sessionService.createSession(result.user.id)
    setSessionCookie(event, sessionId)

    return {
      success: true,
      user: {
        id: result.user.id,
        username: result.user.username,
        email: result.user.email,
        is_admin: result.user.is_admin,
      },
      message: 'メールアドレスの認証が完了しました',
    }
  }
  catch (error) {
    console.error('Email verification error:', error)
    event.res.statusCode = 500
    return {
      success: false,
      message: 'メールアドレスの認証処理中にエラーが発生しました',
    }
  }
})
