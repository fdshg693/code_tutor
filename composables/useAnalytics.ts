export type AnalyticsPrimitive = string | number | boolean | null
export type AnalyticsPropertyValue = AnalyticsPrimitive | AnalyticsPrimitive[]
export type AnalyticsProperties = Record<string, unknown>

export interface AnalyticsClient {
  capture: (eventName: string, properties?: Record<string, AnalyticsPropertyValue>) => void
}

const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
] as const

const PII_KEY_PATTERN = /(email|e-mail|mail|password|passwd|secret|token|cookie|authorization|phone|tel|address|username|user_name|fullname|full_name|ip_address)/i
const EMAIL_VALUE_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_STRING_LENGTH = 200

let activeClient: AnalyticsClient | null = null

export function registerAnalyticsClient(client: AnalyticsClient | null): void {
  activeClient = client
}

export function resetAnalyticsClient(): void {
  activeClient = null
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
): Record<string, string> {
  if (!query || typeof query !== 'object') {
    return {}
  }

  const utm: Record<string, string> = {}
  for (const key of UTM_KEYS) {
    const raw = query[key]
    const candidate = Array.isArray(raw) ? raw[0] : raw
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim()
      if (trimmed) {
        utm[key] = trimmed.slice(0, MAX_STRING_LENGTH)
      }
    }
  }
  return utm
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

    const payload = sanitizeAnalyticsProperties(properties)
    try {
      activeClient.capture(normalizedEvent, payload)
    }
    catch {
      // 解析送信の失敗でアプリケーション本体を落とさない
    }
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
    trackPageView,
    isEnabled: isAnalyticsEnabled,
  }
}
