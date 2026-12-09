// server/api/register.post.ts
import { defineEventHandler, readBody, getRequestHost, getRequestProtocol } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { authService } from '~/server/utils/services/auth.service'
import { verificationService } from '~/server/utils/services/verification.service'
import { mailService } from '~/server/utils/services/mail.service'
import { sanitizeRedirectPath } from '~/utils/redirect'

interface RegisterRequest {
  email: string
  password: string
  username?: string
  redirect?: string
}

export default defineEventHandler(async (event) => {
  try {
    const { email, password, username, redirect } = await readBody<RegisterRequest>(event)

    // Validate input
    if (!email || !password) {
      event.res.statusCode = 400
      return {
        success: false,
        message: 'メールアドレスとパスワードは必須です',
      }
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      event.res.statusCode = 400
      return {
        success: false,
        message: '有効なメールアドレスを入力してください',
      }
    }

    // Validate password length
    if (password.length < 4) {
      event.res.statusCode = 400
      return {
        success: false,
        message: 'パスワードは4文字以上で入力してください',
      }
    }

    const displayName = username || email.split('@')[0] || email
    const passwordHash = await authService.hashPassword(password)

    // Check if user already exists
    const existingUser = await database.getUserByEmail(email)
    let userToVerify = existingUser

    if (existingUser) {
      if (existingUser.email_verified) {
        event.res.statusCode = 409
        return {
          success: false,
          message: 'このメールアドレスは既に登録されています。ログインしてください',
        }
      }

      // 未検証ユーザーが再登録を試みた場合、パスワードとユーザー名を更新して再検証メールを送信
      await database.updateUser(existingUser.id, {
        username: displayName,
        password_hash: passwordHash,
      })
    }
    else {
      // Create unverified user
      userToVerify = await database.createUser(email, displayName, passwordHash, false, false)
    }

    if (!userToVerify) {
      event.res.statusCode = 500
      return {
        success: false,
        message: 'ユーザーの作成に失敗しました',
      }
    }

    // Generate verification token
    const { rawToken } = await verificationService.createToken(userToVerify.id)

    // Determine base URL
    let baseUrl = process.env.APP_URL
    if (!baseUrl) {
      const protocol = getRequestProtocol(event)
      const host = getRequestHost(event)
      baseUrl = `${protocol}://${host}`
    }

    const safeRedirect = sanitizeRedirectPath(redirect)
    const redirectQuery = safeRedirect ? `&redirect=${encodeURIComponent(safeRedirect)}` : ''
    const verificationUrl = `${baseUrl.replace(/\/$/, '')}/verify-email?token=${encodeURIComponent(rawToken)}${redirectQuery}`

    // Send verification email
    const mailResult = await mailService.sendVerificationEmail({
      to: email,
      username: displayName,
      verificationUrl,
    })

    if (!mailResult.success) {
      console.warn('Failed to deliver verification email:', mailResult.error)
    }

    return {
      success: true,
      requiresVerification: true,
      email: email,
      message: '確認メールを送信しました。メール内のリンクをクリックして登録を完了してください',
    }
  }
  catch (error) {
    console.error('Registration error:', error)
    event.res.statusCode = 500
    return {
      success: false,
      message: '登録処理中にエラーが発生しました',
    }
  }
})
