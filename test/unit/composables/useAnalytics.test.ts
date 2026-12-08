import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  useAnalytics,
  registerAnalyticsClient,
  resetAnalyticsClient,
  sanitizeAnalyticsProperties,
  extractUtmParams,
} from '~/composables/useAnalytics'

describe('useAnalytics', () => {
  beforeEach(() => {
    resetAnalyticsClient()
  })

  afterEach(() => {
    resetAnalyticsClient()
  })

  it('acts as a complete no-op when no analytics client is registered', () => {
    const { trackEvent, trackPageView, isEnabled } = useAnalytics()

    expect(isEnabled()).toBe(false)
    expect(() => trackEvent('review_started', { case_id: 'case-1' })).not.toThrow()
    expect(() => trackPageView('/')).not.toThrow()
  })

  it('captures sanitized custom events and page views when a client is registered', () => {
    const capture = vi.fn()
    registerAnalyticsClient({ capture })

    const { trackEvent, trackPageView, isEnabled } = useAnalytics()

    expect(isEnabled()).toBe(true)

    trackEvent('  review_started  ', {
      case_id: 'case-01',
      score: 85,
      is_guest: true,
      email: 'user@example.com',
      username: 'taro',
      note: 'user@example.com',
      empty: '   ',
      ignored: undefined,
    })

    expect(capture).toHaveBeenCalledTimes(1)
    expect(capture).toHaveBeenCalledWith('review_started', {
      case_id: 'case-01',
      score: 85,
      is_guest: true,
    })

    trackPageView('/cases/1', { utm_source: 'zenn' })

    expect(capture).toHaveBeenCalledTimes(2)
    expect(capture).toHaveBeenCalledWith('$pageview', {
      utm_source: 'zenn',
      path: '/cases/1',
    })
  })

  it('does not throw if underlying analytics client throws', () => {
    registerAnalyticsClient({
      capture: () => {
        throw new Error('network error')
      },
    })

    const { trackEvent } = useAnalytics()
    expect(() => trackEvent('cta_clicked', { location: 'hero' })).not.toThrow()
  })

  it('sanitizes PII keys, email-like values, non-finite numbers, and truncates long strings', () => {
    const longText = 'a'.repeat(250)
    const result = sanitizeAnalyticsProperties({
      email: 'a@b.com',
      userEmail: 'a@b.com',
      password: 'secret',
      authToken: 'tok_123',
      contact: 'alice@example.com',
      validKey: 'ok',
      nanVal: Number.NaN,
      infVal: Number.POSITIVE_INFINITY,
      tags: ['vue', 'nuxt', 'bad@example.com', undefined],
      longText,
    })

    expect(result).toEqual({
      validKey: 'ok',
      tags: ['vue', 'nuxt'],
      longText: 'a'.repeat(200),
    })
  })

  it('extracts only allowed UTM parameters from query objects', () => {
    const utm = extractUtmParams({
      utm_source: 'x',
      utm_medium: ['social', 'ignored'],
      utm_campaign: '  phase2_launch  ',
      utm_term: '',
      redirect: '/cases/1',
      email: 'should-not-pass@example.com',
    })

    expect(utm).toEqual({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'phase2_launch',
    })
  })
})
