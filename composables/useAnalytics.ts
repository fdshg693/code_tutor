export type AnalyticsPrimitive = string | number | boolean | null
export type AnalyticsPropertyValue = AnalyticsPrimitive | AnalyticsPrimitive[]
export type AnalyticsProperties = Record<string, unknown>

export interface AnalyticsClient {
  capture: (eventName: string, properties?: Record<string, AnalyticsPropertyValue>) => void
}

export type UtmKey = 'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_term' | 'utm_content'
export type UtmParams = Partial<Record<UtmKey, string>>

export type ScoreBucket = '0-39' | '40-69' | '70-89' | '90-100'
export type PaidPackCtaType = 'zenn_book' | 'waitlist'
export type PaidPackCtaLocation = 'home_bottom' | 'review_result' | 'guest_gate' | 'subscription'

export interface FunnelEventPayloads {
  home_cta_clicked: {
    cta_location: 'hero_guest_trial' | 'hero_reviews' | 'hero_register' | 'hero_profile' | 'featured_case' | 'all_cases'
    is_guest: boolean
    case_id?: string
  }
  case_viewed: {
    case_id: string
    category: string
    difficulty: string
    is_guest: boolean
    is_guest_trial: boolean
    can_view_content: boolean
  }
  diff_file_switched: {
    case_id: string
    is_guest: boolean
    file_index: number
    total_files: number
    source: 'desktop_list' | 'mobile_select'
  }
  review_submitted: {
    case_id: string
    comment_length: number
    reviewed_files_count: number
    total_files: number
  }
  review_completed: {
    case_id: string
    passed: boolean
    score_bucket: ScoreBucket
    matched_count: number
    missed_count: number
    used_mock: boolean
  }
  signup_cta_clicked: {
    cta_location: 'guest_trial_banner' | 'guest_gate' | 'review_login_prompt' | 'home_hero'
    target: 'register' | 'login'
    is_guest: boolean
    case_id?: string
  }
  register_submitted: {
    has_redirect: boolean
  }
  email_verified: {
    has_redirect: boolean
  }
  paid_pack_cta_clicked: {
    cta_type: PaidPackCtaType
    cta_location: PaidPackCtaLocation
    is_guest: boolean
    case_id?: string
  }
}

export type FunnelEventName = keyof FunnelEventPayloads

const UTM_KEYS: readonly UtmKey[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const

export const UTM_STORAGE_KEY = 'codetutor_utm_params_v1'

const PII_KEY_PATTERN = /(email|e-mail|mail|password|passwd|secret|token|cookie|authorization|phone|tel|address|username|user_name|fullname|full_name|ip_address|review_comment|comment_body|review_body)/i
const EMAIL_VALUE_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_STRING_LENGTH = 200

let activeClient: AnalyticsClient | null = null

export function registerAnalyticsClient(client: AnalyticsClient | null): void {
  activeClient = client
}

export function resetAnalyticsClient(): void {
  activeClient = null
}

export function toScoreBucket(score: number): ScoreBucket {
  if (!Number.isFinite(score) || score < 40) {
    return '0-39'
  }
  if (score < 70) {
    return '40-69'
  }
  if (score < 90) {
    return '70-89'
  }
  return '90-100'
}

function normalizePrimitive(value: unknown): AnalyticsPrimitive | undefined {
  if (value === null || typeof value === 'boolean') {
    return value
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed || EMAIL_VALUE_PATTERN.test(trimmed)) {
      return undefined
    }
    return trimmed.slice(0, MAX_STRING_LENGTH)
  }
  return undefined
}

export function sanitizeAnalyticsProperties(
  properties?: AnalyticsProperties,
): Record<string, AnalyticsPropertyValue> {
  if (!properties || typeof properties !== 'object') {
    return {}
  }

  const sanitized: Record<string, AnalyticsPropertyValue> = {}

  for (const [rawKey, rawValue] of Object.entries(properties)) {
    const key = rawKey.trim()
    if (!key || PII_KEY_PATTERN.test(key)) {
      continue
    }

    if (Array.isArray(rawValue)) {
      const normalizedArray = rawValue
        .map(item => normalizePrimitive(item))
        .filter((item): item is AnalyticsPrimitive => item !== undefined)
      if (normalizedArray.length > 0) {
        sanitized[key] = normalizedArray
      }
      continue
    }

    const normalized = normalizePrimitive(rawValue)
    if (normalized !== undefined) {
      sanitized[key] = normalized
    }
  }

  return sanitized
}

export function extractUtmParams(
  query?: Record<string, unknown> | null,
): UtmParams {
  if (!query || typeof query !== 'object') {
    return {}
  }

  const utm: UtmParams = {}
  for (const key of UTM_KEYS) {
    const raw = query[key]
    const candidate = Array.isArray(raw) ? raw[0] : raw
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim()
      if (trimmed && !EMAIL_VALUE_PATTERN.test(trimmed)) {
        utm[key] = trimmed.slice(0, MAX_STRING_LENGTH)
      }
    }
  }
  return utm
}

export function getStoredUtmParams(): UtmParams {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return {}
  }
  try {
    const raw = window.sessionStorage.getItem(UTM_STORAGE_KEY)
    if (!raw) {
      return {}
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>
    return extractUtmParams(parsed)
  }
  catch {
    return {}
  }
}

export function persistUtmParams(query?: Record<string, unknown> | null): UtmParams {
  const incoming = extractUtmParams(query)
  const stored = getStoredUtmParams()
  if (Object.keys(incoming).length === 0) {
    return stored
  }

  const merged: UtmParams = {
    ...stored,
    ...incoming,
  }

  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      window.sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(merged))
    }
    catch {
      // sessionStorage 書き込み不可環境（プライベートブラウズ等）ではメモリ上のみ返却
    }
  }

  return merged
}

export function clearStoredUtmParams(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return
  }
  try {
    window.sessionStorage.removeItem(UTM_STORAGE_KEY)
  }
  catch {
    // ignore
  }
}

function isAnalyticsEnabled(): boolean {
  if (typeof window === 'undefined') {
    return false
  }
  return activeClient !== null
}

export function useAnalytics() {
  const trackEvent = (eventName: string, properties?: AnalyticsProperties): void => {
    const normalizedEvent = eventName.trim()
    if (!normalizedEvent || !isAnalyticsEnabled() || !activeClient) {
      return
    }

    const storedUtm = getStoredUtmParams()
    const payload = sanitizeAnalyticsProperties({
      ...storedUtm,
      ...properties,
    })
    try {
      activeClient.capture(normalizedEvent, payload)
    }
    catch {
      // 解析送信の失敗でアプリケーション本体を落とさない
    }
  }

  const trackFunnelEvent = <E extends FunnelEventName>(
    eventName: E,
    properties: FunnelEventPayloads[E],
  ): void => {
    trackEvent(eventName, properties)
  }

  const trackPageView = (path: string, properties?: AnalyticsProperties): void => {
    const normalizedPath = path.trim() || '/'
    trackEvent('$pageview', {
      ...properties,
      path: normalizedPath,
    })
  }

  return {
    trackEvent,
    trackFunnelEvent,
    trackPageView,
    persistUtmParams,
    getStoredUtmParams,
    isEnabled: isAnalyticsEnabled,
  }
}
