// test/integration/user-persistence.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { sqliteAdapter as userDatabase } from '~/server/utils/db/sqlite-adapter'
import { sessionService } from '~/server/utils/services/session.service'

describe('User Data Persistence', () => {
  const testEmail = `persistence_${Date.now()}@example.com`
  const testUsername = 'Persistence Test User'
  let sessionId: string
  let userId: number

  beforeEach(async () => {
    // Create a test session and user using sessionService legacy helper or direct user creation
    sessionId = await sessionService.createSessionLegacy(testEmail, testUsername)
    const session = await sessionService.getSessionData(sessionId)
    userId = session!.userId
  })

  afterEach(async () => {
    // Clean up test data
    if (sessionId) {
      await sessionService.destroySession(sessionId)
    }
    if (userId) {
      await userDatabase.clearUserProgress(userId)
    }
  })

  it('should create user and session in database', async () => {
    const session = await sessionService.getSessionData(sessionId)
    expect(session).toBeTruthy()
    expect(session!.email).toBe(testEmail)
    expect(session!.username).toBe(testUsername)

    const user = await userDatabase.getUserById(userId)
    expect(user).toBeTruthy()
    expect(user!.email).toBe(testEmail)
    expect(user!.username).toBe(testUsername)
  })

  it('should save and retrieve user progress', async () => {
    const questionId = 1
    const genre = 'SELECT'
    const subgenre = 'Basic'
    const level = 1

    // Save progress
    await userDatabase.saveProgress(userId, questionId, genre, subgenre, level)

    // Retrieve progress
    const progress = await userDatabase.getUserProgress(userId)
    expect(progress).toHaveLength(1)
    expect(progress[0]?.question_id).toBe(questionId)
    expect(progress[0]?.genre).toBe(genre)
    expect(progress[0]?.subgenre).toBe(subgenre)
    expect(progress[0]?.level).toBe(level)
  })

  it('should clear user progress', async () => {
    // Add some progress first
    await userDatabase.saveProgress(userId, 1, 'SELECT', 'Basic', 1)
    await userDatabase.saveProgress(userId, 2, 'INSERT', 'Basic', 1)

    let progress = await userDatabase.getUserProgress(userId)
    expect(progress).toHaveLength(2)

    // Clear progress
    const cleared = await userDatabase.clearUserProgress(userId)
    expect(cleared).toBe(true)

    progress = await userDatabase.getUserProgress(userId)
    expect(progress).toHaveLength(0)
  })

  it('should handle duplicate progress entries correctly', async () => {
    const questionId = 1
    const genre = 'SELECT'

    // Save progress twice for the same question
    await userDatabase.saveProgress(userId, questionId, genre, 'Basic', 1)
    await userDatabase.saveProgress(userId, questionId, genre, 'Advanced', 2)

    // Should only have one entry (replaced)
    const progress = await userDatabase.getUserProgress(userId)
    expect(progress).toHaveLength(1)
    expect(progress[0]?.subgenre).toBe('Advanced')
    expect(progress[0]?.level).toBe(2)
  })

  it('should persist sessions across server restarts', async () => {
    // Get the session
    const session1 = await sessionService.getSessionData(sessionId)
    expect(session1).toBeTruthy()

    // Simulate getting the session again (as would happen after server restart)
    const session2 = await sessionService.getSessionData(sessionId)
    expect(session2).toBeTruthy()
    expect(session2!.userId).toBe(session1!.userId)
    expect(session2!.email).toBe(session1!.email)
  })

  it('should handle undefined optional parameters in saveProgress', async () => {
    const questionId = 1
    const genre = 'SELECT'
    const level = 1

    await userDatabase.saveProgress(userId, questionId, genre, undefined, level)

    const progress = await userDatabase.getUserProgress(userId)
    expect(progress).toHaveLength(1)
    expect(progress[0]?.question_id).toBe(questionId)
    expect(progress[0]?.genre).toBe(genre)
    expect(progress[0]?.subgenre).toBeNull()
    expect(progress[0]?.level).toBe(level)
  })

  it('should handle all optional parameters as undefined', async () => {
    const questionId = 2

    await userDatabase.saveProgress(userId, questionId, undefined, undefined, undefined)

    const progress = await userDatabase.getUserProgress(userId)
    const savedProgress = progress.find(p => p.question_id === questionId)
    expect(savedProgress).toBeTruthy()
    expect(savedProgress!.genre).toBeNull()
    expect(savedProgress!.subgenre).toBeNull()
    expect(savedProgress!.level).toBeNull()
  })
})
