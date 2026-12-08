// server/utils/auth/guard.ts
import { createError, type H3Event } from 'h3'
import type { UserData } from '../db/types'
import { sessionService } from '../services/session.service'
import { getSessionIdFromCookie } from './cookies'

/**
 * 認証ガード: 認証済みユーザーを取得します。
 * 未認証の場合は 401 Unauthorized エラーをスローします。
 */
export async function requireAuthUser(event: H3Event): Promise<UserData> {
  const sessionId = getSessionIdFromCookie(event)
  if (!sessionId) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: '認証が必要です',
    })
  }

  const user = await sessionService.getUserBySessionId(sessionId)
  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Unauthorized',
      message: 'セッションが無効または期限切れです',
    })
  }

  return user
}

/**
 * 管理者ガード: 管理者権限を持つユーザーを取得します。
 * 未認証の場合は 401、管理者権限がない場合は 403 Forbidden エラーをスローします。
 */
export async function requireAdminUser(event: H3Event): Promise<UserData> {
  const user = await requireAuthUser(event)

  if (!user.is_admin) {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
      message: '管理者権限が必要です',
    })
  }

  return user
}

/**
 * オプショナル認証: ログイン中であればユーザーを返し、未ログインであれば null を返します。
 */
export async function getOptionalAuthUser(event: H3Event): Promise<UserData | null> {
  const sessionId = getSessionIdFromCookie(event)
  if (!sessionId) {
    return null
  }

  return await sessionService.getUserBySessionId(sessionId)
}
