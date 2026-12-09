import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import type { H3Event } from 'h3'
import robotsHandler, { buildRobotsTxt, DISALLOWED_PATHS } from '~/server/routes/robots.txt'
import sitemapHandler, { buildSitemapRoutes, buildSitemapXml } from '~/server/routes/sitemap.xml'

const mockLoadServerReviewCaseMetas = vi.fn()
vi.mock('~/server/utils/review-cases/server-loader', () => ({
  loadServerReviewCaseMetas: () => mockLoadServerReviewCaseMetas(),
}))

const mockSetHeader = vi.fn()
const mockRuntimeConfig = {
  appUrl: 'https://codetutor.example.com',
  public: {
    appUrl: 'https://codetutor.example.com/',
  },
}

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})
vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

vi.mock('h3', async () => {
  const actual = await vi.importActual<typeof import('h3')>('h3')
  return {
    ...actual,
    defineEventHandler: (fn: (event: H3Event) => unknown) => fn,
    setHeader: (...args: unknown[]) => mockSetHeader(...args),
  }
})

describe('SEO server routes (robots.txt & sitemap.xml)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRuntimeConfig.appUrl = 'https://codetutor.example.com'
    mockRuntimeConfig.public.appUrl = 'https://codetutor.example.com/'
    mockLoadServerReviewCaseMetas.mockResolvedValue([
      { id: '001-auth-session-race' },
    ])
  })

  describe('robots.txt', () => {
    it('disallows auth, admin, profile, and billing routes and includes normalized Sitemap URL', () => {
      const output = buildRobotsTxt('https://codetutor.example.com/')

      expect(output).toContain('User-agent: *')
      expect(output).toContain('Allow: /')
      for (const path of DISALLOWED_PATHS) {
        expect(output).toContain(`Disallow: ${path}`)
      }
      expect(output).toContain('Sitemap: https://codetutor.example.com/sitemap.xml')
      expect(output).not.toContain('//sitemap.xml')
    })

    it('falls back to localhost:3000 when appUrl is empty', () => {
      const output = buildRobotsTxt('')
      expect(output).toContain('Sitemap: http://localhost:3000/sitemap.xml')
    })

    it('sets text/plain header and returns robots.txt from event handler', () => {
      const fakeEvent = {} as H3Event
      const body = robotsHandler(fakeEvent)

      expect(mockSetHeader).toHaveBeenCalledWith(fakeEvent, 'Content-Type', 'text/plain; charset=utf-8')
      expect(body).toContain('Sitemap: https://codetutor.example.com/sitemap.xml')
    })
  })

  describe('sitemap.xml', () => {
    it('generates valid XML with absolute URLs using APP_URL', () => {
      const xml = buildSitemapXml('https://codetutor.example.com/')

      expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>')
      expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">')
      expect(xml).toContain('<loc>https://codetutor.example.com/</loc>')
      expect(xml).toContain('<loc>https://codetutor.example.com/reviews</loc>')
      expect(xml).toContain('</urlset>')
    })

    it('builds routes combining static routes and review case detail URLs', () => {
      const routes = buildSitemapRoutes([
        { id: '001-auth-session-race' },
        { id: '002-xss-preview' },
      ])

      expect(routes.map(r => r.path)).toEqual([
        '/',
        '/reviews',
        '/reviews/001-auth-session-race',
        '/reviews/002-xss-preview',
      ])
    })

    it('escapes XML special characters and supports additional public routes', () => {
      const xml = buildSitemapXml('https://codetutor.example.com', [
        { path: '/' },
        { path: '/reviews/case-1?ref=a&b=1', changefreq: 'monthly', priority: '0.8' },
      ])

      expect(xml).toContain('<loc>https://codetutor.example.com/</loc>')
      expect(xml).toContain('<loc>https://codetutor.example.com/reviews/case-1?ref=a&amp;b=1</loc>')
      expect(xml).toContain('<changefreq>monthly</changefreq>')
      expect(xml).toContain('<priority>0.8</priority>')
    })

    it('sets application/xml header and returns sitemap XML including review cases from event handler', async () => {
      const fakeEvent = {} as H3Event
      const body = await sitemapHandler(fakeEvent)

      expect(mockSetHeader).toHaveBeenCalledWith(fakeEvent, 'Content-Type', 'application/xml; charset=utf-8')
      expect(body).toContain('<loc>https://codetutor.example.com/</loc>')
      expect(body).toContain('<loc>https://codetutor.example.com/reviews</loc>')
      expect(body).toContain('<loc>https://codetutor.example.com/reviews/001-auth-session-race</loc>')
    })
  })
})
