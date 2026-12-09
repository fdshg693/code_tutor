import { describe, expect, it } from 'vitest'
import { buildAuthLinkWithRedirect, sanitizeRedirectPath } from '~/utils/redirect'

describe('utils/redirect', () => {
  describe('sanitizeRedirectPath', () => {
    it('allows valid same-origin relative paths with query and hash', () => {
      expect(sanitizeRedirectPath('/reviews/001-auth-session-race')).toBe('/reviews/001-auth-session-race')
      expect(sanitizeRedirectPath('/reviews?category=security#top')).toBe('/reviews?category=security#top')
      expect(sanitizeRedirectPath('  /profile  ')).toBe('/profile')
      expect(sanitizeRedirectPath(['/reviews/002-invoice-approval-flow', '/other'])).toBe('/reviews/002-invoice-approval-flow')
    })

    it('rejects external URLs, protocol-relative URLs, backslashes, and control characters', () => {
      expect(sanitizeRedirectPath('https://evil.example/phish')).toBeNull()
      expect(sanitizeRedirectPath('http://evil.example/phish')).toBeNull()
      expect(sanitizeRedirectPath('//evil.example/phish')).toBeNull()
      expect(sanitizeRedirectPath('///evil.example')).toBeNull()
      expect(sanitizeRedirectPath('/\\evil.example')).toBeNull()
      expect(sanitizeRedirectPath('javascript:alert(1)')).toBeNull()
      expect(sanitizeRedirectPath('/reviews\r\nLocation: https://evil.example')).toBeNull()
      expect(sanitizeRedirectPath('')).toBeNull()
      expect(sanitizeRedirectPath(undefined)).toBeNull()
      expect(sanitizeRedirectPath(null)).toBeNull()
    })
  })

  describe('buildAuthLinkWithRedirect', () => {
    it('appends encoded redirect query when path is valid', () => {
      expect(buildAuthLinkWithRedirect('/login', '/reviews/001-auth-session-race')).toBe(
        '/login?redirect=%2Freviews%2F001-auth-session-race',
      )
      expect(buildAuthLinkWithRedirect('/register', '/reviews/001-auth-session-race?tab=diff')).toBe(
        '/register?redirect=%2Freviews%2F001-auth-session-race%3Ftab%3Ddiff',
      )
    })

    it('returns plain auth path when redirect is missing or unsafe', () => {
      expect(buildAuthLinkWithRedirect('/login', undefined)).toBe('/login')
      expect(buildAuthLinkWithRedirect('/register', 'https://evil.example')).toBe('/register')
      expect(buildAuthLinkWithRedirect('/login', '//evil.example')).toBe('/login')
    })
  })
})
