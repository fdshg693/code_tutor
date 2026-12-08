// server/api/stripe/create-checkout-session.post.ts
import Stripe from 'stripe'
import { defineEventHandler, readBody, getHeader, createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'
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

    const body = await readBody(event)
    const { priceId, plan } = body || {}

    if (!runtimeConfig.stripeSecretKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Stripe secret key not configured',
      })
    }

    // Resolve price ID from plan or explicit priceId
    let resolvedPriceId = priceId
    const selectedPlan = plan || (priceId === 'basic' || priceId === 'price_basic' ? 'basic' : undefined)

    if (selectedPlan === 'basic' || priceId === 'basic' || priceId === 'price_basic') {
      resolvedPriceId = runtimeConfig.stripePriceBasic || priceId || 'price_basic'
    }

    if (!resolvedPriceId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Price ID or plan is required',
      })
    }

    const user = await requireAuthUser(event)

    const stripe = new Stripe(runtimeConfig.stripeSecretKey, {
      typescript: true,
    })

    // Get or create Stripe customer
    let customerId = user.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: {
          userId: user.id.toString(),
        },
      })
      customerId = customer.id

      // Update user with Stripe customer ID
      await database.updateUser(user.id, { stripe_customer_id: customerId })
    }

    // Create checkout session
    const origin = getHeader(event, 'origin') || 'http://localhost:3000'
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: resolvedPriceId,
          quantity: 1,
        },
      ],
      customer: customerId,
      success_url: `${origin}/subscription?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/subscription?canceled=true`,
      metadata: {
        userId: user.id.toString(),
        plan: selectedPlan || 'basic',
      },
    })

    return {
      sessionId: session.id,
      url: session.url,
    }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Stripe checkout session creation error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Failed to create checkout session',
    })
  }
})
