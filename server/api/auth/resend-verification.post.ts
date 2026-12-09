// server/api/auth/resend-verification.post.ts
import { defineEventHandler, readBody, getRequestHost, getRequestProtocol } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { verificationService } from '~/server/utils/services/verification.service'
import { mailService } from '~/server/utils/services/mail.service'
import { sanitizeRedirectPath } from '~/utils/redirect'

interface ResendRequest {
  email: string
  redirect?: string
}

// 直近の送信タイムスタンプをメモリ上で管理（レートリミット用: 60秒）
const resendRateLimitMap = new Map<string, number>()
const RATE_LIMIT_WINDOW_MS = 60 * 1000 // 60 seconds

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<ResendRequest>(event)
    const email = body?.email?.trim()

    if (!email) {
      event.res.statusCode = 400
      return {
        success: false,
        message: 'メールアドレスは必須です',
      }
    }

    const emailKey = email.toLowerCase()
    const now = Date.now()
    const lastSentAt = resendRateLimitMap.get(emailKey)

    if (lastSentAt && now - lastSentAt < RATE_LIMIT_WINDOW_MS) {
      const remainingSeconds = Math.ceil((RATE_LIMIT_WINDOW_MS - (now - lastSentAt)) / 1000)
      event.res.statusCode = 429
      return {
        success: false,
        message: `再送信は${remainingSeconds}秒後に可能です。しばらくお待ちください`,
        remainingSeconds,
      }
    }

    const user = await database.getUserByEmail(email)

    // ユーザーが存在しない場合でも、アカウント存在探査を防ぐため同一の成功風メッセージを返す
    if (!user) {
      resendRateLimitMap.set(emailKey, now)
      return {
        success: true,
        message: '登録済みの場合は確認メールを再送信しました。メールボックスをご確認ください',
      }
    }

    // 既に検証済みの場合はログインを促す
    if (user.email_verified) {
      return {
        success: true,
        alreadyVerified: true,
        message: 'このメールアドレスは既に認証済みです。ログインしてください',
      }
    }

    // トークン生成とメール送信
    const { rawToken } = await verificationService.createToken(user.id)

    let baseUrl = process.env.APP_URL
    if (!baseUrl) {
      const protocol = getRequestProtocol(event)
      const host = getRequestHost(event)
      baseUrl = `${protocol}://${host}`
    }

    const safeRedirect = sanitizeRedirectPath(body?.redirect)
    const redirectQuery = safeRedirect ? `&redirect=${encodeURIComponent(safeRedirect)}` : ''
    const verificationUrl = `${baseUrl.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(rawToken)}${redirectQuery}`

    await mailService.sendVerificationEmail({
      to: user.email,
      username: user.username,
      verificationUrl,
    })

    // 送信成功時にレートリミットタイムスタンプを更新
    resendRateLimitMap.set(emailKey, now)

    return {
      success: true,
      message: '確認メールを再送信しました。メール内のリンクをクリックしてください',
    }
  }
  catch (error) {
    console.error('Resend verification error:', error)
    event.res.statusCode = 500
    return {
      success: false,
      message: '確認メールの再送信処理中にエラーが発生しました',
    }
  }
})
