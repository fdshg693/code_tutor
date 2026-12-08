import { defineEventHandler, setHeader } from 'h3'

const DEFAULT_APP_URL = 'http://localhost:3000'

export interface SitemapUrlEntry {
  path: string
  changefreq?: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority?: string
}

// Phase 1 のコードレビュー演習ケース公開後は、import.meta.glob ベースのケースローダーから
// 公開ケース一覧を静的インポートしてここへ合流させる（fs.readFileSync / process.cwd() は使用禁止）
export const STATIC_PUBLIC_ROUTES: readonly SitemapUrlEntry[] = [
  {
    path: '/',
    changefreq: 'weekly',
    priority: '1.0',
  },
]

function normalizeAppUrl(rawUrl?: string): string {
  const candidate = (rawUrl || DEFAULT_APP_URL).trim()
  if (!candidate) {
    return DEFAULT_APP_URL
  }
  return candidate.replace(/\/+$/, '')
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function normalizePath(path: string): string {
  if (!path || path === '/') {
    return '/'
  }
  return path.startsWith('/') ? path : `/${path}`
}

export function buildSitemapXml(
  appUrl?: string,
  entries: readonly SitemapUrlEntry[] = STATIC_PUBLIC_ROUTES,
): string {
  const baseUrl = normalizeAppUrl(appUrl)
  const urlNodes = entries.map((entry) => {
    const loc = `${baseUrl}${normalizePath(entry.path)}`
    const parts = [`    <loc>${escapeXml(loc)}</loc>`]
    if (entry.changefreq) {
      parts.push(`    <changefreq>${escapeXml(entry.changefreq)}</changefreq>`)
    }
    if (entry.priority) {
      parts.push(`    <priority>${escapeXml(entry.priority)}</priority>`)
    }
    return `  <url>\n${parts.join('\n')}\n  </url>`
  })

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlNodes,
    '</urlset>',
    '',
  ].join('\n')
}

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const appUrl = config.public?.appUrl || config.appUrl || DEFAULT_APP_URL

  setHeader(event, 'Content-Type', 'application/xml; charset=utf-8')
  return buildSitemapXml(appUrl)
})
