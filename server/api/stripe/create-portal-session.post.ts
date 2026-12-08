// server/api/stripe/create-portal-session.post.ts
import Stripe from 'stripe'
import { defineEventHandler, getHeader, createError } from 'h3'
import { requireAuthUser } from '~/server/utils/auth/guard'

export default defineEventHandler(async (event) => {
  try {
    const runtimeConfig = useRuntimeConfig()

    if (!runtimeConfig.enableBilling) {
      throw createError({
        statusCode: 503,
        statusMessage: 'Service Unavailable',
        message: '現在、アプリ内課金機能は初期検証フェーズのため一時停止しています（準備中）',
      })
    }

    if (!runtimeConfig.stripeSecretKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Stripe secret key not configured',
      })
    }

    const user = await requireAuthUser(event)

    if (!user.stripe_customer_id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'No Stripe customer found for this user',
      })
    }

    const stripe = new Stripe(runtimeConfig.stripeSecretKey, {
      typescript: true,
    })

    const origin = getHeader(event, 'origin') || 'http://localhost:3000'
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${origin}/subscription`,
    })

    return {
      url: session.url,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Stripe portal session creation error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to create customer portal session',
    })
  }
})
