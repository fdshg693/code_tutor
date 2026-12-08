// test/unit/server/services/mail.service.test.ts
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { MailService } from '~/server/utils/services/mail.service'

describe('MailService', () => {
  const originalEnv = process.env

  beforeEach(() => {
    process.env = { ...originalEnv }
    delete process.env.RESEND_API_KEY
  })

  afterEach(() => {
    process.env = originalEnv
  })

  it('should fallback to mock mode when RESEND_API_KEY is not set', async () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
    const service = new MailService()

    const result = await service.sendVerificationEmail({
      to: 'test@example.com',
      username: 'Test User',
      verificationUrl: 'http://localhost:3000/verify-email?token=mocktoken123',
    })

    expect(result.success).toBe(true)
    expect(result.mocked).toBe(true)
    expect(result.id).toMatch(/^mock-/)
    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('[MOCK EMAIL SERVICE]'))

    consoleSpy.mockRestore()
  })

  it('should return app url correctly', () => {
    process.env.APP_URL = 'https://myapp.com'
    const service = new MailService()
    expect(service.getAppUrl()).toBe('https://myapp.com')
  })
})
