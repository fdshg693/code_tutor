// server/api/stripe/subscription-status.get.ts
import { defineEventHandler, createError } from 'h3'
import { requireAuthUser } from '~/server/utils/auth/guard'
import { getAiQuotaStatus } from '~/server/utils/ai/quota'

export default defineEventHandler(async (event) => {
  try {
    const user = await requireAuthUser(event)

    const isActive = user.subscription_status === 'active' || user.subscription_status === 'trialing'
    const tier = user.subscription_tier || (isActive ? 'basic' : 'free')
    const quotaStatus = getAiQuotaStatus(user)

    return {
      hasSubscription: isActive && tier === 'basic',
      subscriptionStatus: user.subscription_status || 'none',
      subscriptionId: user.subscription_id || null,
      subscriptionTier: tier,
      currentPeriodEnd: user.current_period_end || null,
      cancelAtPeriodEnd: !!user.cancel_at_period_end,
      aiUsageCount: quotaStatus.usageCount,
      aiUsageLimit: quotaStatus.limit,
      aiUsageRemaining: quotaStatus.remaining,
      aiUsageResetAt: quotaStatus.resetAt,
      isAiQuotaExceeded: quotaStatus.isLimitReached,
      hasCustomerPortal: Boolean(user.stripe_customer_id),
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Get subscription status error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to get subscription status',
    })
  }
})
