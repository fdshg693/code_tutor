// server/api/stripe/webhook.post.ts
import Stripe from 'stripe'
import { defineEventHandler, readRawBody, getHeader, createError } from 'h3'
import { database } from '~/server/utils/db/database-factory'

export default defineEventHandler(async (event) => {
  try {
    const runtimeConfig = useRuntimeConfig()

    if (!runtimeConfig.stripeSecretKey || !runtimeConfig.stripeWebhookSecret) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Stripe configuration incomplete',
      })
    }

    const stripe = new Stripe(runtimeConfig.stripeSecretKey, {
      typescript: true,
    })
    const body = await readRawBody(event)
    const signature = getHeader(event, 'stripe-signature')

    if (!signature || !body) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Missing signature or body',
      })
    }

    let stripeEvent: Stripe.Event

    try {
      stripeEvent = stripe.webhooks.constructEvent(
        body,
        signature,
        runtimeConfig.stripeWebhookSecret,
      )
    }
    catch (error: unknown) {
      const err = error as Error
      console.error('Webhook signature verification failed:', err.message)
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid signature',
      })
    }

    // Idempotency check: Skip if event has already been processed
    if (stripeEvent.id && await database.isStripeEventProcessed(stripeEvent.id)) {
      console.log(`Stripe event already processed: ${stripeEvent.id}`)
      return { received: true, duplicate: true }
    }

    // Handle the event
    switch (stripeEvent.type) {
      case 'checkout.session.completed': {
        const session = stripeEvent.data.object as Stripe.Checkout.Session
        console.log('Checkout session completed:', session.id)

        const plan = session.metadata?.plan || 'basic'
        if (session.metadata?.userId) {
          const userId = parseInt(session.metadata.userId)
          await database.updateUser(userId, {
            subscription_status: 'active',
            subscription_id: session.subscription as string,
            subscription_tier: plan,
          })
          console.log(`Updated user ${userId} subscription status to active (${plan})`)
        }
        else if (session.customer) {
          const user = await database.getUserByStripeCustomerId(session.customer as string)
          if (user) {
            await database.updateUser(user.id, {
              subscription_status: 'active',
              subscription_id: session.subscription as string,
              subscription_tier: plan,
            })
            console.log(`Updated user ${user.id} subscription status to active (${plan}) via customerId`)
          }
        }
        break
      }

      case 'customer.subscription.updated': {
        const subscription = stripeEvent.data.object as Stripe.Subscription & {
          current_period_end?: number
          cancel_at_period_end?: boolean
        }
        console.log('Subscription updated:', subscription.id)

        // Find user directly by Stripe customer ID (O(1) search)
        const user = await database.getUserByStripeCustomerId(subscription.customer as string)

        if (user) {
          const isActive = subscription.status === 'active' || subscription.status === 'trialing'
          await database.updateUser(user.id, {
            subscription_status: subscription.status,
            subscription_id: subscription.id,
            subscription_tier: isActive ? 'basic' : 'free',
            current_period_end: subscription.current_period_end,
            cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
          })
          console.log(`Updated user ${user.id} subscription status to ${subscription.status}`)
        }
        break
      }

      case 'customer.subscription.deleted': {
        const deletedSubscription = stripeEvent.data.object as Stripe.Subscription
        console.log('Subscription deleted:', deletedSubscription.id)

        // Find user directly by Stripe customer ID (O(1) search)
        const userToUpdate = await database.getUserByStripeCustomerId(deletedSubscription.customer as string)

        if (userToUpdate) {
          await database.updateUser(userToUpdate.id, {
            subscription_status: 'canceled',
            subscription_id: undefined,
            subscription_tier: 'free',
            cancel_at_period_end: false,
          })
          console.log(`Updated user ${userToUpdate.id} subscription status to canceled`)
        }
        break
      }

      case 'invoice.payment_succeeded': {
        const invoice = stripeEvent.data.object as Stripe.Invoice & {
          subscription?: string | Stripe.Subscription | null
          customer?: string | Stripe.Customer | null
        }
        console.log('Invoice payment succeeded:', invoice.id)

        const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id
        if (customerId) {
          const user = await database.getUserByStripeCustomerId(customerId)
          if (user) {
            const subscriptionId = typeof invoice.subscription === 'string' ? invoice.subscription : invoice.subscription?.id
            await database.updateUser(user.id, {
              subscription_status: 'active',
              subscription_tier: 'basic',
              ...(subscriptionId ? { subscription_id: subscriptionId } : {}),
            })
            console.log(`Updated user ${user.id} subscription status to active on invoice payment success`)
          }
        }
        break
      }

      case 'invoice.payment_failed': {
        const invoice = stripeEvent.data.object as Stripe.Invoice & {
          customer?: string | Stripe.Customer | null
        }
        console.warn('Invoice payment failed:', invoice.id)

        const customerId = typeof invoice.customer === 'string' ? invoice.customer : invoice.customer?.id
        if (customerId) {
          const user = await database.getUserByStripeCustomerId(customerId)
          if (user) {
            await database.updateUser(user.id, {
              subscription_status: 'past_due',
            })
            console.log(`Updated user ${user.id} subscription status to past_due on invoice payment failure`)
          }
        }
        break
      }

      default:
        console.log(`Unhandled event type: ${stripeEvent.type}`)
    }

    // Mark event as processed for idempotency
    if (stripeEvent.id) {
      await database.markStripeEventProcessed(stripeEvent.id, stripeEvent.type)
    }

    return { received: true }
  }
  catch (error: unknown) {
    const err = error as { statusCode?: number, message?: string }
    if (err.statusCode) throw error
    console.error('Webhook error:', error)
    throw createError({
      statusCode: 500,
      statusMessage: err.message || 'Webhook processing failed',
    })
  }
})
