import { defineEventHandler, setHeader } from 'h3'

const DEFAULT_APP_URL = 'http://localhost:3000'

export const DISALLOWED_PATHS = [
  '/admin',
  '/profile',
  '/login',
  '/register',
  '/verify-email',
  '/subscription',
] as const

export function normalizeAppUrl(rawUrl?: string): string {
  const candidate = (rawUrl || DEFAULT_APP_URL).trim()
  if (!candidate) {
    return DEFAULT_APP_URL
  }
  return candidate.replace(/\/+$/, '')
}

export function buildRobotsTxt(appUrl?: string): string {
  const baseUrl = normalizeAppUrl(appUrl)
  const lines = [
    'User-agent: *',
    'Allow: /',
    ...DISALLOWED_PATHS.map(path => `Disallow: ${path}`),
    '',
    `Sitemap: ${baseUrl}/sitemap.xml`,
    '',
  ]
  return lines.join('\n')
}

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const appUrl = config.public?.appUrl || config.appUrl || DEFAULT_APP_URL

  setHeader(event, 'Content-Type', 'text/plain; charset=utf-8')
  return buildRobotsTxt(appUrl)
})
