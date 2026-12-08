// server/utils/ai/quota.ts
import { createError } from 'h3'
import type { UserData } from '../db/types'
import type { IDatabaseAdapter } from '../db/interfaces'
import { database as defaultDatabase } from '../db/database-factory'

/**
 * プラン別月間 AI 利用回数上限
 */
export const AI_QUOTA_LIMITS = {
  free: 50,
  basic: 1000,
} as const

export type SubscriptionTier = 'free' | 'basic'

export interface AiQuotaInfo {
  usageCount: number
  limit: number
  remaining: number
  resetAt: number
  tier: SubscriptionTier
  isLimitReached: boolean
}

/**
 * 次回利用枠リセット日時（UNIXミリ秒）を計算します。
 *
 * @param user 対象ユーザーデータ
 * @param now 基準日時（デフォルト: 現在時刻）
 * @returns 次回リセット日時の UNIX タイムスタンプ（ミリ秒）
 */
export function calculateNextResetTime(user: Partial<UserData>, now: Date = new Date()): number {
  const isActive = user.subscription_status === 'active' || user.subscription_status === 'trialing'
  const isBasic = isActive && user.subscription_tier === 'basic'

  // Basic プランで有効期限（current_period_end）が未来にある場合はその日時をリセット日時に同期
  if (isBasic && user.current_period_end) {
    const periodEndMs = user.current_period_end < 10_000_000_000
      ? user.current_period_end * 1000
      : user.current_period_end

    if (periodEndMs > now.getTime()) {
      return periodEndMs
    }
  }

  // Free プランまたは期間終了日がない場合は翌月1日 00:00:00 UTC にリセット
  const nextMonthUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0, 0))
  return nextMonthUtc.getTime()
}

/**
 * ユーザーの現在の AI 利用枠状態（クォータステータス）を算出します。
 *
 * @param user 対象ユーザーデータ
 * @param now 基準日時（デフォルト: 現在時刻）
 */
export function getAiQuotaStatus(user: Partial<UserData>, now: Date = new Date()): {
  tier: SubscriptionTier
  limit: number
  usageCount: number
  resetAt: number
  remaining: number
  isLimitReached: boolean
  shouldReset: boolean
} {
  const isActive = user.subscription_status === 'active' || user.subscription_status === 'trialing'
  const isBasic = isActive && user.subscription_tier === 'basic'
  const tier: SubscriptionTier = isBasic ? 'basic' : 'free'
  const limit = AI_QUOTA_LIMITS[tier]

  const nowMs = now.getTime()
  const resetAtMs = user.ai_usage_reset_at

  // リセット日時が未設定、または現在時刻を過ぎている場合はリセット対象
  const shouldReset = resetAtMs === undefined || resetAtMs === null || nowMs >= resetAtMs
  const resetAt = shouldReset ? calculateNextResetTime(user, now) : resetAtMs!
  const usageCount = shouldReset ? 0 : (user.ai_usage_count || 0)
  const remaining = Math.max(0, limit - usageCount)
  const isLimitReached = usageCount >= limit

  return {
    tier,
    limit,
    usageCount,
    resetAt,
    remaining,
    isLimitReached,
    shouldReset,
  }
}

function createQuotaExceededError(status: {
  tier: SubscriptionTier
  limit: number
  usageCount: number
  resetAt: number
}) {
  const formattedResetDate = new Date(status.resetAt).toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  const message = `今月のAI利用可能枠（${status.limit}回）の上限に達しました。次回リセット日（${formattedResetDate}）以降に再度ご利用いただけます。`

  return createError({
    statusCode: 429,
    statusMessage: 'Too Many Requests',
    message,
    data: {
      code: 'AI_QUOTA_EXCEEDED',
      tier: status.tier,
      limit: status.limit,
      usageCount: status.usageCount,
      remaining: 0,
      resetAt: status.resetAt,
    },
  })
}

/**
 * AI 利用枠の上限到達有無を事前チェックします（クォータは消費しません）。
 * 上限に達している場合は 429 Too Many Requests エラーをスローします。
 *
 * @param user 対象ユーザーデータ
 * @param db データベースアダプター（テスト用モック注入可能）
 * @param now 基準日時（デフォルト: 現在時刻）
 * @returns 現在の AI クォータ情報
 */
export async function assertAiQuotaAvailable(
  user: UserData,
  db: IDatabaseAdapter = defaultDatabase,
  now: Date = new Date(),
): Promise<AiQuotaInfo> {
  const currentUser = (await db.getUserById(user.id)) || user
  const status = getAiQuotaStatus(currentUser, now)

  if (status.isLimitReached) {
    throw createQuotaExceededError(status)
  }

  return {
    usageCount: status.usageCount,
    limit: status.limit,
    remaining: status.remaining,
    resetAt: status.resetAt,
    tier: status.tier,
    isLimitReached: false,
  }
}

/**
 * 実 OpenAI API の正常完了後に、DB の条件付き単一 UPDATE で利用枠を 1 アトミック消費します。
 * 並行リクエスト等によりすでに上限到達済みの場合は 429 Too Many Requests をスローし、
 * カウントが上限を超えて増加しないことを保証します。
 *
 * @param user 対象ユーザーデータ
 * @param db データベースアダプター（テスト用モック注入可能）
 * @param now 基準日時（デフォルト: 現在時刻）
 * @returns 消費後の最新 AI クォータ情報
 */
export async function consumeAiQuotaAfterSuccess(
  user: UserData,
  db: IDatabaseAdapter = defaultDatabase,
  now: Date = new Date(),
): Promise<AiQuotaInfo> {
  const currentUser = (await db.getUserById(user.id)) || user
  const status = getAiQuotaStatus(currentUser, now)
  const nextResetAt = calculateNextResetTime(currentUser, now)

  const consumed = await db.consumeAiQuotaAtomically(
    currentUser.id,
    status.limit,
    now.getTime(),
    nextResetAt,
  )

  if (!consumed) {
    const latestUser = (await db.getUserById(currentUser.id)) || currentUser
    const latestStatus = getAiQuotaStatus(latestUser, now)
    throw createQuotaExceededError({
      tier: latestStatus.tier,
      limit: latestStatus.limit,
      usageCount: Math.max(latestStatus.usageCount, latestStatus.limit),
      resetAt: latestStatus.resetAt,
    })
  }

  const updatedUser = await db.getUserById(currentUser.id)
  const latestStatus = updatedUser ? getAiQuotaStatus(updatedUser, now) : null
  const newCount = latestStatus && latestStatus.usageCount > status.usageCount
    ? latestStatus.usageCount
    : Math.min(status.limit, status.usageCount + 1)
  const resetAt = status.shouldReset ? nextResetAt : (latestStatus?.resetAt ?? status.resetAt)

  return {
    usageCount: newCount,
    limit: status.limit,
    remaining: Math.max(0, status.limit - newCount),
    resetAt,
    tier: status.tier,
    isLimitReached: newCount >= status.limit,
  }
}
