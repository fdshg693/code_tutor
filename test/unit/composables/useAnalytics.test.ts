import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  useAnalytics,
  registerAnalyticsClient,
  resetAnalyticsClient,
  sanitizeAnalyticsProperties,
  extractUtmParams,
  persistUtmParams,
  getStoredUtmParams,
  clearStoredUtmParams,
  toScoreBucket,
  UTM_STORAGE_KEY,
} from '~/composables/useAnalytics'

describe('useAnalytics', () => {
  beforeEach(() => {
    resetAnalyticsClient()
    clearStoredUtmParams()
  })

  afterEach(() => {
    resetAnalyticsClient()
    clearStoredUtmParams()
  })

  it('acts as a complete no-op when no analytics client is registered', () => {
    const { trackEvent, trackFunnelEvent, trackPageView, isEnabled } = useAnalytics()

    expect(isEnabled()).toBe(false)
    expect(() => trackEvent('review_started', { case_id: 'case-1' })).not.toThrow()
    expect(() => trackFunnelEvent('case_viewed', {
      case_id: 'case-1',
      category: 'security',
      difficulty: 'beginner',
      is_guest: true,
      is_guest_trial: true,
      can_view_content: true,
    })).not.toThrow()
    expect(() => trackPageView('/')).not.toThrow()
  })

  it('captures sanitized custom events, funnel events, and page views when a client is registered', () => {
    const capture = vi.fn()
    registerAnalyticsClient({ capture })

    const { trackEvent, trackFunnelEvent, trackPageView, isEnabled } = useAnalytics()

    expect(isEnabled()).toBe(true)

    trackEvent('  review_started  ', {
      case_id: 'case-01',
      score: 85,
      is_guest: true,
      email: 'user@example.com',
      username: 'taro',
      note: 'user@example.com',
      review_comment: 'sensitive review body',
      empty: '   ',
      ignored: undefined,
    })

    expect(capture).toHaveBeenCalledTimes(1)
    expect(capture).toHaveBeenCalledWith('review_started', {
      case_id: 'case-01',
      score: 85,
      is_guest: true,
    })

    trackFunnelEvent('review_completed', {
      case_id: 'case-01',
      passed: true,
      score_bucket: '70-89',
      matched_count: 3,
      missed_count: 1,
      used_mock: false,
    })

    expect(capture).toHaveBeenCalledTimes(2)
    expect(capture).toHaveBeenCalledWith('review_completed', {
      case_id: 'case-01',
      passed: true,
      score_bucket: '70-89',
      matched_count: 3,
      missed_count: 1,
      used_mock: false,
    })

    trackPageView('/cases/1', { utm_source: 'zenn' })

    expect(capture).toHaveBeenCalledTimes(3)
    expect(capture).toHaveBeenCalledWith('$pageview', {
      utm_source: 'zenn',
      path: '/cases/1',
    })
  })

  it('persists UTM parameters in sessionStorage and attaches them to subsequent funnel events', () => {
    const capture = vi.fn()
    registerAnalyticsClient({ capture })

    const persisted = persistUtmParams({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'launch_week',
      utm_content: 'post_01',
      redirect: '/reviews/case-01',
    })

    expect(persisted).toEqual({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'launch_week',
      utm_content: 'post_01',
    })
    expect(getStoredUtmParams()).toEqual(persisted)

    // UTM クエリが無い次ページ遷移でも既存 UTM を保持する
    expect(persistUtmParams({})).toEqual(persisted)

    const { trackFunnelEvent } = useAnalytics()
    trackFunnelEvent('paid_pack_cta_clicked', {
      cta_type: 'waitlist',
      cta_location: 'review_result',
      is_guest: false,
      case_id: 'case-01',
    })

    expect(capture).toHaveBeenCalledWith('paid_pack_cta_clicked', {
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'launch_week',
      utm_content: 'post_01',
      cta_type: 'waitlist',
      cta_location: 'review_result',
      is_guest: false,
      case_id: 'case-01',
    })
  })

  it('handles malformed sessionStorage UTM data safely', () => {
    window.sessionStorage.setItem(UTM_STORAGE_KEY, '{invalid-json')
    expect(getStoredUtmParams()).toEqual({})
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

  it('sanitizes PII keys, review comment bodies, email-like values, non-finite numbers, and truncates long strings', () => {
    const longText = 'a'.repeat(250)
    const result = sanitizeAnalyticsProperties({
      email: 'a@b.com',
      userEmail: 'a@b.com',
      password: 'secret',
      authToken: 'tok_123',
      contact: 'alice@example.com',
      review_comment: 'user free text',
      comment_body: 'another body',
      review_body: 'body',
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

  it('extracts only allowed non-PII UTM parameters from query objects', () => {
    const utm = extractUtmParams({
      utm_source: 'x',
      utm_medium: ['social', 'ignored'],
      utm_campaign: '  phase2_launch  ',
      utm_term: '',
      utm_content: 'user@example.com',
      redirect: '/cases/1',
      email: 'should-not-pass@example.com',
    })

    expect(utm).toEqual({
      utm_source: 'x',
      utm_medium: 'social',
      utm_campaign: 'phase2_launch',
    })
  })

  it('buckets scores consistently for funnel reporting', () => {
    expect(toScoreBucket(-10)).toBe('0-39')
    expect(toScoreBucket(0)).toBe('0-39')
    expect(toScoreBucket(39)).toBe('0-39')
    expect(toScoreBucket(40)).toBe('40-69')
    expect(toScoreBucket(69)).toBe('40-69')
    expect(toScoreBucket(70)).toBe('70-89')
    expect(toScoreBucket(89)).toBe('70-89')
    expect(toScoreBucket(90)).toBe('90-100')
    expect(toScoreBucket(100)).toBe('90-100')
    expect(toScoreBucket(Number.NaN)).toBe('0-39')
  })
})
