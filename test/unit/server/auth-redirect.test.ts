import { beforeEach, describe, expect, it, vi } from 'vitest'

import registerHandler from '~/server/api/register.post'
import resendHandler from '~/server/api/auth/resend-verification.post'

const {
  mockReadBody,
  mockGetUserByEmail,
  mockCreateUser,
  mockUpdateUser,
  mockHashPassword,
  mockCreateToken,
  mockSendVerificationEmail,
} = vi.hoisted(() => ({
  mockReadBody: vi.fn(),
  mockGetUserByEmail: vi.fn(),
  mockCreateUser: vi.fn(),
  mockUpdateUser: vi.fn(),
  mockHashPassword: vi.fn(),
  mockCreateToken: vi.fn(),
  mockSendVerificationEmail: vi.fn(),
}))

vi.mock('h3', async () => {
  const actual = await vi.importActual<typeof import('h3')>('h3')
  return {
    ...actual,
    defineEventHandler: (fn: unknown) => fn,
    readBody: (...args: unknown[]) => mockReadBody(...args),
    getRequestProtocol: () => 'https',
    getRequestHost: () => 'codetutor.example.com',
  }
})

vi.mock('~/server/utils/db/database-factory', () => ({
  database: {
    getUserByEmail: (...args: unknown[]) => mockGetUserByEmail(...args),
    createUser: (...args: unknown[]) => mockCreateUser(...args),
    updateUser: (...args: unknown[]) => mockUpdateUser(...args),
  },
}))

vi.mock('~/server/utils/services/auth.service', () => ({
  authService: {
    hashPassword: (...args: unknown[]) => mockHashPassword(...args),
  },
}))

vi.mock('~/server/utils/services/verification.service', () => ({
  verificationService: {
    createToken: (...args: unknown[]) => mockCreateToken(...args),
  },
}))

vi.mock('~/server/utils/services/mail.service', () => ({
  mailService: {
    sendVerificationEmail: (...args: unknown[]) => mockSendVerificationEmail(...args),
  },
}))

describe('auth verification email redirect propagation', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.APP_URL
    mockHashPassword.mockResolvedValue('hashed-password')
    mockCreateToken.mockResolvedValue({ rawToken: 'raw-token-123' })
    mockSendVerificationEmail.mockResolvedValue({ success: true, mocked: true })
  })

  it('includes sanitized relative redirect in verification URL on register', async () => {
    mockGetUserByEmail.mockResolvedValue(null)
    mockCreateUser.mockResolvedValue({ id: 10, email: 'guest@example.com', username: 'guest', email_verified: false })
    mockReadBody.mockResolvedValue({
      email: 'guest@example.com',
      password: 'password123',
      username: 'guest',
      redirect: '/reviews/001-auth-session-race',
    })

    const event = { res: { statusCode: 200 } } as never
    const result = await (registerHandler as (e: never) => Promise<{ success: boolean }>)(event)

    expect(result.success).toBe(true)
    expect(mockSendVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({
      verificationUrl: 'https://codetutor.example.com/verify-email?token=raw-token-123&redirect=%2Freviews%2F001-auth-session-race',
    }))
  })

  it('drops unsafe external redirect on register', async () => {
    mockGetUserByEmail.mockResolvedValue(null)
    mockCreateUser.mockResolvedValue({ id: 11, email: 'guest2@example.com', username: 'guest2', email_verified: false })
    mockReadBody.mockResolvedValue({
      email: 'guest2@example.com',
      password: 'password123',
      redirect: 'https://evil.example/steal',
    })

    const event = { res: { statusCode: 200 } } as never
    const result = await (registerHandler as (e: never) => Promise<{ success: boolean }>)(event)

    expect(result.success).toBe(true)
    expect(mockSendVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({
      verificationUrl: 'https://codetutor.example.com/verify-email?token=raw-token-123',
    }))
  })

  it('includes sanitized relative redirect on resend-verification and drops unsafe redirect', async () => {
    mockGetUserByEmail.mockResolvedValue({
      id: 12,
      email: 'resend-ok@example.com',
      username: 'resend',
      email_verified: false,
    })
    mockReadBody.mockResolvedValue({
      email: 'resend-ok@example.com',
      redirect: '/reviews/002-invoice-approval-flow',
    })

    const event1 = { res: { statusCode: 200 } } as never
    const res1 = await (resendHandler as (e: never) => Promise<{ success: boolean }>)(event1)
    expect(res1.success).toBe(true)
    expect(mockSendVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({
      verificationUrl: 'https://codetutor.example.com/verify-email?token=raw-token-123&redirect=%2Freviews%2F002-invoice-approval-flow',
    }))

    mockSendVerificationEmail.mockClear()
    mockGetUserByEmail.mockResolvedValue({
      id: 13,
      email: 'resend-bad@example.com',
      username: 'resend2',
      email_verified: false,
    })
    mockReadBody.mockResolvedValue({
      email: 'resend-bad@example.com',
      redirect: '//evil.example/phish',
    })

    const event2 = { res: { statusCode: 200 } } as never
    const res2 = await (resendHandler as (e: never) => Promise<{ success: boolean }>)(event2)
    expect(res2.success).toBe(true)
    expect(mockSendVerificationEmail).toHaveBeenCalledWith(expect.objectContaining({
      verificationUrl: 'https://codetutor.example.com/verify-email?token=raw-token-123',
    }))
  })
})
