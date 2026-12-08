// test/unit/server/services-and-guards.test.ts
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { SessionService, sessionService as globalSessionService } from '~/server/utils/services/session.service'
import { AuthService } from '~/server/utils/services/auth.service'
import { requireAuthUser, requireAdminUser } from '~/server/utils/auth/guard'
import { defineAdminEventHandler, defineAuthEventHandler } from '~/server/utils/auth/handler'
import * as cookiesModule from '~/server/utils/auth/cookies'
import type { IDatabaseAdapter } from '~/server/utils/db/interfaces'
import type { UserData } from '~/server/utils/db/types'

describe('SessionService', () => {
  let mockAdapter: IDatabaseAdapter
  let sessionService: SessionService

  beforeEach(() => {
    mockAdapter = {
      createUser: vi.fn(),
      getUserByEmail: vi.fn(),
      getUserById: vi.fn(),
      getAllUsers: vi.fn(),
      updateUser: vi.fn(),
      consumeAiQuotaAtomically: vi.fn(),
      deleteUser: vi.fn(),
      saveProgress: vi.fn(),
      getUserProgress: vi.fn(),
      clearUserProgress: vi.fn(),
      createSession: vi.fn(),
      getSession: vi.fn(),
      deleteSession: vi.fn(),
      close: vi.fn(),
    }
    sessionService = new SessionService(mockAdapter, mockAdapter)
  })

  it('should generate random session IDs of correct length', () => {
    const id1 = sessionService.generateSessionId()
    const id2 = sessionService.generateSessionId()

    expect(id1).toHaveLength(64) // 32 bytes in hex = 64 chars
    expect(id2).toHaveLength(64)
    expect(id1).not.toBe(id2)
  })

  it('should create session for user ID', async () => {
    const userId = 42
    const sessionId = await sessionService.createSession(userId)

    expect(sessionId).toHaveLength(64)
    expect(mockAdapter.createSession).toHaveBeenCalledWith(sessionId, userId)
  })

  it('should get user by session ID', async () => {
    const mockUser: UserData = {
      id: 1,
      email: 'test@example.com',
      username: 'testuser',
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    vi.mocked(mockAdapter.getSession).mockResolvedValue({ user_id: 1 })
    vi.mocked(mockAdapter.getUserById).mockResolvedValue(mockUser)

    const user = await sessionService.getUserBySessionId('test-session-id')

    expect(user).toEqual(mockUser)
    expect(mockAdapter.getSession).toHaveBeenCalledWith('test-session-id')
    expect(mockAdapter.getUserById).toHaveBeenCalledWith(1)
  })

  it('should return null if session is not found', async () => {
    vi.mocked(mockAdapter.getSession).mockResolvedValue(null)

    const user = await sessionService.getUserBySessionId('invalid-session')

    expect(user).toBeNull()
    expect(mockAdapter.getUserById).not.toHaveBeenCalled()
  })

  it('should delete session', async () => {
    vi.mocked(mockAdapter.deleteSession).mockResolvedValue(true)

    const result = await sessionService.destroySession('session-to-delete')

    expect(result).toBe(true)
    expect(mockAdapter.deleteSession).toHaveBeenCalledWith('session-to-delete')
  })
})

describe('AuthService', () => {
  let mockAdapter: IDatabaseAdapter
  let authService: AuthService

  beforeEach(() => {
    mockAdapter = {
      createUser: vi.fn(),
      getUserByEmail: vi.fn(),
      getUserById: vi.fn(),
      getAllUsers: vi.fn(),
      updateUser: vi.fn(),
      consumeAiQuotaAtomically: vi.fn(),
      deleteUser: vi.fn(),
      saveProgress: vi.fn(),
      getUserProgress: vi.fn(),
      clearUserProgress: vi.fn(),
      createSession: vi.fn(),
      getSession: vi.fn(),
      deleteSession: vi.fn(),
      close: vi.fn(),
    }
    authService = new AuthService(mockAdapter)
  })

  it('should hash and verify password correctly', async () => {
    const password = 'mySecretPassword123'
    const hash = await authService.hashPassword(password)

    expect(hash).not.toBe(password)
    expect(hash.startsWith('$2')).toBe(true)

    const isValid = await authService.verifyPassword(password, hash)
    expect(isValid).toBe(true)

    const isInvalid = await authService.verifyPassword('wrongPassword', hash)
    expect(isInvalid).toBe(false)
  })

  it('should authenticate user with valid credentials', async () => {
    const password = 'correctPassword'
    const passwordHash = await authService.hashPassword(password)
    const mockUser: UserData = {
      id: 1,
      email: 'user@example.com',
      username: 'user',
      password_hash: passwordHash,
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    vi.mocked(mockAdapter.getUserByEmail).mockResolvedValue(mockUser)

    const result = await authService.authenticate('user@example.com', password)
    expect(result).toEqual(mockUser)
  })

  it('should return null for invalid password', async () => {
    const password = 'correctPassword'
    const passwordHash = await authService.hashPassword(password)
    const mockUser: UserData = {
      id: 1,
      email: 'user@example.com',
      username: 'user',
      password_hash: passwordHash,
      is_admin: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    vi.mocked(mockAdapter.getUserByEmail).mockResolvedValue(mockUser)

    const result = await authService.authenticate('user@example.com', 'wrongPassword')
    expect(result).toBeNull()
  })
})

describe('Auth Guards & Custom Handlers', () => {
  const mockAdminUser: UserData = {
    id: 1,
    email: 'admin@example.com',
    username: 'admin',
    is_admin: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const mockNormalUser: UserData = {
    id: 2,
    email: 'user@example.com',
    username: 'normaluser',
    is_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  describe('requireAuthUser', () => {
    it('should throw 401 if no sessionId cookie', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue(undefined)
      const mockEvent = {} as any

      await expect(requireAuthUser(mockEvent)).rejects.toThrow()
    })

    it('should return user if session is valid', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockNormalUser)
      const mockEvent = {} as any

      const user = await requireAuthUser(mockEvent)
      expect(user).toEqual(mockNormalUser)
    })
  })

  describe('requireAdminUser', () => {
    it('should throw 403 if user is not admin', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockNormalUser)
      const mockEvent = {} as any

      await expect(requireAdminUser(mockEvent)).rejects.toThrow()
    })

    it('should return user if user is admin', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockAdminUser)
      const mockEvent = {} as any

      const user = await requireAdminUser(mockEvent)
      expect(user).toEqual(mockAdminUser)
    })
  })

  describe('defineAdminEventHandler', () => {
    it('should execute handler and pass user if user is admin', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockAdminUser)
      const mockEvent = {} as any

      const handler = defineAdminEventHandler(async (event, user) => {
        return { success: true, userId: user.id, isAdmin: user.is_admin }
      })

      const result = await handler(mockEvent)
      expect(result).toEqual({ success: true, userId: 1, isAdmin: true })
    })

    it('should throw 403 when non-admin accesses defineAdminEventHandler', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockNormalUser)
      const mockEvent = {} as any

      const handler = defineAdminEventHandler(async () => {
        return { success: true }
      })

      await expect(handler(mockEvent)).rejects.toThrow()
    })
  })

  describe('defineAuthEventHandler', () => {
    it('should execute handler and pass user for authenticated normal user', async () => {
      vi.spyOn(cookiesModule, 'getSessionIdFromCookie').mockReturnValue('valid-session')
      vi.spyOn(globalSessionService, 'getUserBySessionId').mockResolvedValue(mockNormalUser)
      const mockEvent = {} as any

      const handler = defineAuthEventHandler(async (event, user) => {
        return { username: user.username }
      })

      const result = await handler(mockEvent)
      expect(result).toEqual({ username: 'normaluser' })
    })
  })
})
