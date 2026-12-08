// test/unit/server/api/stripe/stripe-api.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'

import createCheckoutSessionHandler from '~/server/api/stripe/create-checkout-session.post'
import createPortalSessionHandler from '~/server/api/stripe/create-portal-session.post'
import webhookHandler from '~/server/api/stripe/webhook.post'
import subscriptionStatusHandler from '~/server/api/stripe/subscription-status.get'

const {
  mockRuntimeConfig,
  mockUser,
  mockDatabase,
  mockCustomerCreate,
  mockSessionCreate,
  mockPortalSessionCreate,
  mockConstructEvent,
  authMocks,
} = vi.hoisted(() => {
  const mockRuntimeConfig = {
    stripeSecretKey: 'sk_test_12345',
    stripeWebhookSecret: 'whsec_test_12345',
    stripePriceBasic: 'price_env_basic_123',
    enableBilling: false,
  }

  const mockUser = {
    id: 1,
    email: 'test@example.com',
    username: 'testuser',
    stripe_customer_id: null as string | null,
    subscription_status: null as string | null,
    subscription_id: null as string | null,
  }

  const processedEvents = new Set<string>()

  const mockDatabase = {
    updateUser: vi.fn().mockResolvedValue(true),
    getUserByStripeCustomerId: vi.fn().mockImplementation((customerId: string) => {
      if (customerId === 'cus_existing123') {
        return Promise.resolve({
          id: 1,
          email: 'test@example.com',
          stripe_customer_id: 'cus_existing123',
          subscription_status: 'active',
          subscription_tier: 'basic',
        })
      }
      return Promise.resolve(null)
    }),
    getAllUsers: vi.fn().mockResolvedValue([
      { id: 1, email: 'test@example.com', stripe_customer_id: 'cus_existing123', subscription_status: 'active' },
    ]),
    isStripeEventProcessed: vi.fn().mockImplementation((eventId: string) => {
      return Promise.resolve(processedEvents.has(eventId))
    }),
    markStripeEventProcessed: vi.fn().mockImplementation((eventId: string) => {
      processedEvents.add(eventId)
      return Promise.resolve()
    }),
    _processedEvents: processedEvents,
  }

  const mockCustomerCreate = vi.fn()
  const mockSessionCreate = vi.fn()
  const mockPortalSessionCreate = vi.fn()
  const mockConstructEvent = vi.fn()

  const authMocks = {
    currentUser: { ...mockUser } as any,
  }

  return {
    mockRuntimeConfig,
    mockUser,
    mockDatabase,
    mockCustomerCreate,
    mockSessionCreate,
    mockPortalSessionCreate,
    mockConstructEvent,
    authMocks,
  }
})

vi.mock('h3', async (importOriginal) => {
  const actual: any = await importOriginal()
  return {
    ...actual,
    readBody: vi.fn(async (event: any) => event._body || {}),
    readRawBody: vi.fn(async (event: any) => event._rawBody !== undefined ? event._rawBody : ''),
    getHeader: vi.fn((event: any, name: string) => {
      const headers = event.headers || event.node?.req?.headers || {}
      return headers[name.toLowerCase()] || headers[name]
    }),
  }
})

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})

vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

vi.mock('~/server/utils/db/database-factory', () => ({
  database: mockDatabase,
}))

vi.mock('~/server/utils/auth/guard', () => ({
  requireAuthUser: vi.fn(async () => {
    if (!authMocks.currentUser) {
      const error: any = new Error('Unauthorized')
      error.statusCode = 401
      throw error
    }
    return authMocks.currentUser
  }),
}))

vi.mock('stripe', () => {
  return {
    default: class MockStripe {
      customers = {
        create: mockCustomerCreate,
      }

      checkout = {
        sessions: {
          create: mockSessionCreate,
        },
      }

      billingPortal = {
        sessions: {
          create: mockPortalSessionCreate,
        },
      }

      webhooks = {
        constructEvent: mockConstructEvent,
      }
    },
  }
})

describe('Stripe API Handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDatabase._processedEvents.clear()
    authMocks.currentUser = { ...mockUser }
    mockRuntimeConfig.stripeSecretKey = 'sk_test_12345'
    mockRuntimeConfig.stripeWebhookSecret = 'whsec_test_12345'
    mockRuntimeConfig.stripePriceBasic = 'price_env_basic_123'
    mockRuntimeConfig.enableBilling = false
  })

  describe('create-checkout-session.post', () => {
    it('returns 503 when enableBilling is false (default paused state)', async () => {
      const mockEvent = {
        node: { req: { headers: {} } },
        _body: { plan: 'basic' },
      } as any

      await expect(createCheckoutSessionHandler(mockEvent)).rejects.toMatchObject({
        statusCode: 503,
      })
      expect(mockCustomerCreate).not.toHaveBeenCalled()
      expect(mockSessionCreate).not.toHaveBeenCalled()
    })

    it('creates customer if user has no stripe_customer_id and creates checkout session when enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      mockCustomerCreate.mockResolvedValue({ id: 'cus_new123' })
      mockSessionCreate.mockResolvedValue({
        id: 'cs_test_session_id',
        url: 'https://checkout.stripe.com/pay/cs_test_session_id',
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              origin: 'https://example.com',
            },
          },
        },
        _body: { plan: 'basic' },
      } as any

      const result = await createCheckoutSessionHandler(mockEvent)

      expect(mockCustomerCreate).toHaveBeenCalledWith({
        email: 'test@example.com',
        metadata: {
          userId: '1',
        },
      })

      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        stripe_customer_id: 'cus_new123',
      })

      expect(mockSessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          mode: 'subscription',
          payment_method_types: ['card'],
          customer: 'cus_new123',
          line_items: [{ price: 'price_env_basic_123', quantity: 1 }],
          success_url: 'https://example.com/subscription?success=true&session_id={CHECKOUT_SESSION_ID}',
          cancel_url: 'https://example.com/subscription?canceled=true',
          metadata: { userId: '1', plan: 'basic' },
        }),
      )

      expect(result).toEqual({
        sessionId: 'cs_test_session_id',
        url: 'https://checkout.stripe.com/pay/cs_test_session_id',
      })
    })

    it('uses existing stripe_customer_id if already present when enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: 'cus_existing456',
      }

      mockSessionCreate.mockResolvedValue({
        id: 'cs_test_session_existing',
        url: 'https://checkout.stripe.com/pay/cs_test_session_existing',
      })

      const mockEvent = {
        node: {
          req: {
            headers: {},
          },
        },
        _body: { priceId: 'price_custom_999' },
      } as any

      const result = await createCheckoutSessionHandler(mockEvent)

      expect(mockCustomerCreate).not.toHaveBeenCalled()
      expect(mockSessionCreate).toHaveBeenCalledWith(
        expect.objectContaining({
          customer: 'cus_existing456',
          line_items: [{ price: 'price_custom_999', quantity: 1 }],
          success_url: 'http://localhost:3000/subscription?success=true&session_id={CHECKOUT_SESSION_ID}',
          cancel_url: 'http://localhost:3000/subscription?canceled=true',
        }),
      )
      expect(result).toEqual({
        sessionId: 'cs_test_session_existing',
        url: 'https://checkout.stripe.com/pay/cs_test_session_existing',
      })
    })

    it('throws error when stripeSecretKey is missing and enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      mockRuntimeConfig.stripeSecretKey = ''

      const mockEvent = {
        node: { req: { headers: {} } },
        _body: { plan: 'basic' },
      } as any

      await expect(createCheckoutSessionHandler(mockEvent)).rejects.toThrow()
    })
  })

  describe('create-portal-session.post', () => {
    it('returns 503 when enableBilling is false (default paused state)', async () => {
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: 'cus_existing123',
      }

      const mockEvent = {
        node: { req: { headers: {} } },
      } as any

      await expect(createPortalSessionHandler(mockEvent)).rejects.toMatchObject({
        statusCode: 503,
      })
      expect(mockPortalSessionCreate).not.toHaveBeenCalled()
    })

    it('creates customer portal session for user with stripe_customer_id when enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: 'cus_existing123',
      }

      mockPortalSessionCreate.mockResolvedValue({
        url: 'https://billing.stripe.com/p/session/portal_123',
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              origin: 'https://example.com',
            },
          },
        },
      } as any

      const result = await createPortalSessionHandler(mockEvent)

      expect(mockPortalSessionCreate).toHaveBeenCalledWith({
        customer: 'cus_existing123',
        return_url: 'https://example.com/subscription',
      })
      expect(result).toEqual({
        url: 'https://billing.stripe.com/p/session/portal_123',
      })
    })

    it('throws 400 error when user has no stripe_customer_id and enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: null,
      }

      const mockEvent = {
        node: { req: { headers: {} } },
      } as any

      await expect(createPortalSessionHandler(mockEvent)).rejects.toThrow()
    })

    it('throws error when stripeSecretKey is missing and enableBilling is true', async () => {
      mockRuntimeConfig.enableBilling = true
      mockRuntimeConfig.stripeSecretKey = ''
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: 'cus_existing123',
      }

      const mockEvent = {
        node: { req: { headers: {} } },
      } as any

      await expect(createPortalSessionHandler(mockEvent)).rejects.toThrow()
    })
  })

  describe('webhook.post', () => {
    it('throws 400 when signature or body is missing', async () => {
      const mockEvent = {
        node: { req: { headers: {} } },
        _rawBody: '',
      } as any

      await expect(webhookHandler(mockEvent)).rejects.toThrow()
    })

    it('handles checkout.session.completed event and sets subscription_tier', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_checkout_123',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_completed_123',
            subscription: 'sub_12345',
            metadata: { userId: '1', plan: 'basic' },
          },
        },
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_checkout_123"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(mockConstructEvent).toHaveBeenCalledWith(
        '{"id":"evt_checkout_123"}',
        'test_signature',
        'whsec_test_12345',
      )
      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        subscription_status: 'active',
        subscription_id: 'sub_12345',
        subscription_tier: 'basic',
      })
      expect(mockDatabase.markStripeEventProcessed).toHaveBeenCalledWith(
        'evt_checkout_123',
        'checkout.session.completed',
      )
      expect(response).toEqual({ received: true })
    })

    it('skips processing if event was already processed (idempotency)', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_duplicate_999',
        type: 'checkout.session.completed',
        data: {
          object: {
            id: 'cs_completed_999',
            subscription: 'sub_999',
            metadata: { userId: '1', plan: 'basic' },
          },
        },
      })

      mockDatabase._processedEvents.add('evt_duplicate_999')

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_duplicate_999"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(response).toEqual({ received: true, duplicate: true })
      expect(mockDatabase.updateUser).not.toHaveBeenCalled()
    })

    it('handles customer.subscription.updated event using getUserByStripeCustomerId', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_sub_updated',
        type: 'customer.subscription.updated',
        data: {
          object: {
            id: 'sub_updated_123',
            customer: 'cus_existing123',
            status: 'past_due',
            current_period_end: 1770000000,
            cancel_at_period_end: false,
          },
        },
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_sub_updated"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(mockDatabase.getUserByStripeCustomerId).toHaveBeenCalledWith('cus_existing123')
      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        subscription_status: 'past_due',
        subscription_id: 'sub_updated_123',
        subscription_tier: 'free',
        current_period_end: 1770000000,
        cancel_at_period_end: false,
      })
      expect(mockDatabase.markStripeEventProcessed).toHaveBeenCalledWith(
        'evt_sub_updated',
        'customer.subscription.updated',
      )
      expect(response).toEqual({ received: true })
    })

    it('handles customer.subscription.deleted event using getUserByStripeCustomerId', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_sub_deleted',
        type: 'customer.subscription.deleted',
        data: {
          object: {
            id: 'sub_deleted_123',
            customer: 'cus_existing123',
          },
        },
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_sub_deleted"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(mockDatabase.getUserByStripeCustomerId).toHaveBeenCalledWith('cus_existing123')
      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        subscription_status: 'canceled',
        subscription_id: undefined,
        subscription_tier: 'free',
        cancel_at_period_end: false,
      })
      expect(mockDatabase.markStripeEventProcessed).toHaveBeenCalledWith(
        'evt_sub_deleted',
        'customer.subscription.deleted',
      )
      expect(response).toEqual({ received: true })
    })

    it('handles invoice.payment_succeeded event and updates subscription to active', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_inv_success_123',
        type: 'invoice.payment_succeeded',
        data: {
          object: {
            id: 'in_12345',
            customer: 'cus_existing123',
            subscription: 'sub_active_555',
          },
        },
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_inv_success_123"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(mockDatabase.getUserByStripeCustomerId).toHaveBeenCalledWith('cus_existing123')
      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        subscription_status: 'active',
        subscription_tier: 'basic',
        subscription_id: 'sub_active_555',
      })
      expect(mockDatabase.markStripeEventProcessed).toHaveBeenCalledWith(
        'evt_inv_success_123',
        'invoice.payment_succeeded',
      )
      expect(response).toEqual({ received: true })
    })

    it('handles invoice.payment_failed event and updates subscription to past_due', async () => {
      mockConstructEvent.mockReturnValue({
        id: 'evt_inv_failed_123',
        type: 'invoice.payment_failed',
        data: {
          object: {
            id: 'in_failed_123',
            customer: 'cus_existing123',
          },
        },
      })

      const mockEvent = {
        node: {
          req: {
            headers: {
              'stripe-signature': 'test_signature',
            },
          },
        },
        _rawBody: '{"id":"evt_inv_failed_123"}',
      } as any

      const response = await webhookHandler(mockEvent)

      expect(mockDatabase.getUserByStripeCustomerId).toHaveBeenCalledWith('cus_existing123')
      expect(mockDatabase.updateUser).toHaveBeenCalledWith(1, {
        subscription_status: 'past_due',
      })
      expect(mockDatabase.markStripeEventProcessed).toHaveBeenCalledWith(
        'evt_inv_failed_123',
        'invoice.payment_failed',
      )
      expect(response).toEqual({ received: true })
    })
  })

  describe('subscription-status.get', () => {
    it('returns active subscription status with tier and period info for subscribed user', async () => {
      authMocks.currentUser = {
        ...mockUser,
        stripe_customer_id: 'cus_existing123',
        subscription_status: 'active',
        subscription_id: 'sub_active_123',
        subscription_tier: 'basic',
        current_period_end: 1770000000,
        cancel_at_period_end: false,
        ai_usage_count: 5,
        ai_usage_reset_at: Date.now() + 1000 * 60 * 60 * 24 * 30,
      }

      const mockEvent = {} as any
      const result = await subscriptionStatusHandler(mockEvent)

      expect(result).toMatchObject({
        hasSubscription: true,
        subscriptionStatus: 'active',
        subscriptionId: 'sub_active_123',
        subscriptionTier: 'basic',
        currentPeriodEnd: 1770000000,
        cancelAtPeriodEnd: false,
        aiUsageCount: 5,
        aiUsageLimit: 1000,
        aiUsageRemaining: 995,
        isAiQuotaExceeded: false,
        hasCustomerPortal: true,
      })
    })

    it('returns none status for user without subscription', async () => {
      authMocks.currentUser = {
        ...mockUser,
        subscription_status: null,
        subscription_id: null,
        subscription_tier: 'free',
        ai_usage_count: 0,
      }

      const mockEvent = {} as any
      const result = await subscriptionStatusHandler(mockEvent)

      expect(result).toMatchObject({
        hasSubscription: false,
        subscriptionStatus: 'none',
        subscriptionId: null,
        subscriptionTier: 'free',
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        aiUsageCount: 0,
        aiUsageLimit: 50,
        aiUsageRemaining: 50,
        isAiQuotaExceeded: false,
        hasCustomerPortal: false,
      })
    })
  })
})
