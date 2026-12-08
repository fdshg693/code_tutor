// server/api/login.post.ts
import { defineEventHandler, readBody } from 'h3'
import { database } from '~/server/utils/db/database-factory'
import { sessionService } from '~/server/utils/services/session.service'
import { authService } from '~/server/utils/services/auth.service'
import { setSessionCookie } from '~/server/utils/auth/cookies'

export default defineEventHandler(async (event) => {
  const { email, password } = await readBody<{ email: string, password: string }>(event)

  // Legacy test user support for backward compatibility
  if (email === '1@gmail.com' && password === '1234') {
    const username = 'テストユーザー'

    let user = await database.getUserByEmail(email)
    if (!user) {
      user = await database.createUser(email, username, undefined, false, true)
    }

    const sessionId = await sessionService.createSession(user.id)
    setSessionCookie(event, sessionId)

    return {
      success: true,
      user: {
        username: username,
        email: email,
      },
    }
  }

  // Regular user authentication with password hashing
  const user = await database.getUserByEmail(email)
  if (!user) {
    event.res.statusCode = 401
    return {
      success: false,
      message: 'メールアドレスまたはパスワードが正しくありません',
    }
  }

  if (user.password_hash) {
    const isValidPassword = await authService.verifyPassword(password, user.password_hash)
    if (!isValidPassword) {
      event.res.statusCode = 401
      return {
        success: false,
        message: 'メールアドレスまたはパスワードが正しくありません',
      }
    }
  }
  else {
    event.res.statusCode = 401
    return {
      success: false,
      message: 'パスワードが設定されていません。新規登録を行ってください',
    }
  }

  // メールアドレス検証チェック（未検証ユーザーはログイン制限）
  if (user.email_verified === false) {
    event.res.statusCode = 403
    return {
      success: false,
      requiresVerification: true,
      email: user.email,
      message: 'メールアドレスの確認が完了していません。送信された確認メール内のリンクをクリックしてください',
    }
  }

  // Authentication successful
  const sessionId = await sessionService.createSession(user.id)
  setSessionCookie(event, sessionId)

  return {
    success: true,
    user: {
      username: user.username,
      email: user.email,
    },
  }
})
