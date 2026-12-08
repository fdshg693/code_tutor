// test/unit/server/db/database-bookmarks-mistakes.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { BaseDatabaseAdapter } from '~/server/utils/db/base-adapter'
import type { QueryResult } from '~/server/utils/db/interfaces'

class TestSQLiteAdapter extends BaseDatabaseAdapter {
  private db: InstanceType<typeof Database>

  constructor() {
    super()
    this.db = new Database(':memory:')
    this.initSchema()
  }

  protected async queryOne<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
    const stmt = this.db.prepare(sql)
    const row = stmt.get(...params)
    return (row as T) ?? null
  }

  protected async queryAll<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    const stmt = this.db.prepare(sql)
    const rows = stmt.all(...params)
    return rows as T[]
  }

  protected async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
    const stmt = this.db.prepare(sql)
    const result = stmt.run(...params)
    return {
      rowsAffected: result.changes,
      lastInsertRowid: result.lastInsertRowid,
    }
  }

  protected async execRaw(sql: string): Promise<void> {
    this.db.exec(sql)
  }

  close(): void {
    this.db.close()
  }
}

describe('Database Adapter Bookmarks and Mistakes Operations', () => {
  let adapter: TestSQLiteAdapter
  let userId: number

  beforeEach(async () => {
    adapter = new TestSQLiteAdapter()
    const user = await adapter.createUser('review-test@example.com', 'reviewUser')
    userId = user.id
  })

  afterEach(() => {
    adapter.close()
  })

  describe('Bookmarks Operations', () => {
    it('adds and gets bookmarks for a user', async () => {
      expect(await adapter.isBookmarked(userId, 1)).toBe(false)

      await adapter.addBookmark(userId, 1)
      expect(await adapter.isBookmarked(userId, 1)).toBe(true)

      await adapter.addBookmark(userId, 2)
      const bookmarks = await adapter.getUserBookmarks(userId)

      expect(bookmarks.length).toBe(2)
      expect(bookmarks.map(b => b.question_id)).toContain(1)
      expect(bookmarks.map(b => b.question_id)).toContain(2)
    })

    it('does not duplicate bookmarks on multiple addBookmark calls', async () => {
      await adapter.addBookmark(userId, 5)
      await adapter.addBookmark(userId, 5)

      const bookmarks = await adapter.getUserBookmarks(userId)
      expect(bookmarks.length).toBe(1)
      expect(bookmarks[0].question_id).toBe(5)
    })

    it('removes bookmark successfully', async () => {
      await adapter.addBookmark(userId, 3)
      expect(await adapter.isBookmarked(userId, 3)).toBe(true)

      const removed = await adapter.removeBookmark(userId, 3)
      expect(removed).toBe(true)
      expect(await adapter.isBookmarked(userId, 3)).toBe(false)
    })

    it('returns false when removing a non-existent bookmark', async () => {
      const removed = await adapter.removeBookmark(userId, 999)
      expect(removed).toBe(false)
    })

    it('clears all bookmarks for a user without affecting other users', async () => {
      const otherUser = await adapter.createUser('other-bookmark@example.com', 'otherUser')
      await adapter.addBookmark(userId, 10)
      await adapter.addBookmark(userId, 11)
      await adapter.addBookmark(otherUser.id, 10)

      const cleared = await adapter.clearUserBookmarks(userId)
      expect(cleared).toBe(true)

      const bookmarks = await adapter.getUserBookmarks(userId)
      expect(bookmarks.length).toBe(0)

      const otherBookmarks = await adapter.getUserBookmarks(otherUser.id)
      expect(otherBookmarks.length).toBe(1)
      expect(otherBookmarks[0].question_id).toBe(10)
    })
  })

  describe('Mistakes Operations', () => {
    it('records mistake for the first time with mistake_count = 1', async () => {
      await adapter.recordMistake(userId, 101, 'SELECT', 'Basic', 1)

      const mistakes = await adapter.getUserMistakes(userId)
      expect(mistakes.length).toBe(1)
      expect(mistakes[0].question_id).toBe(101)
      expect(mistakes[0].mistake_count).toBe(1)
      expect(mistakes[0].is_resolved).toBe(false)
      expect(mistakes[0].genre).toBe('SELECT')
    })

    it('increments mistake_count on consecutive failures and resets is_resolved to false', async () => {
      await adapter.recordMistake(userId, 102, 'JOIN', 'Inner', 2)
      await adapter.resolveMistake(userId, 102)

      let mistakes = await adapter.getUserMistakes(userId)
      expect(mistakes[0].is_resolved).toBe(true)

      // Another mistake on the same question
      await adapter.recordMistake(userId, 102, 'JOIN', 'Inner', 2)

      mistakes = await adapter.getUserMistakes(userId)
      expect(mistakes[0].mistake_count).toBe(2)
      expect(mistakes[0].is_resolved).toBe(false)
      expect(mistakes[0].resolved_at).toBeNull()
    })

    it('resolves mistake successfully when answered correctly', async () => {
      await adapter.recordMistake(userId, 103, 'GROUP BY', 'Having', 2)
      const resolved = await adapter.resolveMistake(userId, 103)
      expect(resolved).toBe(true)

      const mistakes = await adapter.getUserMistakes(userId)
      expect(mistakes[0].is_resolved).toBe(true)
      expect(mistakes[0].resolved_at).toBeTruthy()
    })

    it('returns false when resolving a non-existent mistake', async () => {
      const resolved = await adapter.resolveMistake(userId, 999)
      expect(resolved).toBe(false)
    })

    it('clears all mistakes for a user without affecting other users', async () => {
      const otherUser = await adapter.createUser('other-mistake@example.com', 'otherMistakeUser')
      await adapter.recordMistake(userId, 1)
      await adapter.recordMistake(userId, 2)
      await adapter.recordMistake(otherUser.id, 1)

      const cleared = await adapter.clearUserMistakes(userId)
      expect(cleared).toBe(true)

      const mistakes = await adapter.getUserMistakes(userId)
      expect(mistakes.length).toBe(0)

      const otherMistakes = await adapter.getUserMistakes(otherUser.id)
      expect(otherMistakes.length).toBe(1)
      expect(otherMistakes[0].question_id).toBe(1)
    })
  })

  describe('Reset Consistency', () => {
    it('resets progress, bookmarks, and mistakes together for target user only', async () => {
      const otherUser = await adapter.createUser('other-reset@example.com', 'otherResetUser')

      await adapter.saveProgress(userId, 1, 'SELECT', 'Basic', 1)
      await adapter.addBookmark(userId, 1)
      await adapter.recordMistake(userId, 2, 'JOIN', 'Inner', 2)

      await adapter.saveProgress(otherUser.id, 1, 'SELECT', 'Basic', 1)
      await adapter.addBookmark(otherUser.id, 1)
      await adapter.recordMistake(otherUser.id, 2, 'JOIN', 'Inner', 2)

      await Promise.all([
        adapter.clearUserProgress(userId),
        adapter.clearUserBookmarks(userId),
        adapter.clearUserMistakes(userId),
      ])

      expect((await adapter.getUserProgress(userId)).length).toBe(0)
      expect((await adapter.getUserBookmarks(userId)).length).toBe(0)
      expect((await adapter.getUserMistakes(userId)).length).toBe(0)
      expect(await adapter.getUserById(userId)).not.toBeNull()

      expect((await adapter.getUserProgress(otherUser.id)).length).toBe(1)
      expect((await adapter.getUserBookmarks(otherUser.id)).length).toBe(1)
      expect((await adapter.getUserMistakes(otherUser.id)).length).toBe(1)
    })
  })

  describe('User Deletion Cleanup', () => {
    it('cleans up bookmarks and mistakes when user is deleted', async () => {
      await adapter.addBookmark(userId, 1)
      await adapter.recordMistake(userId, 2)

      await adapter.deleteUser(userId)

      const bookmarks = await adapter.getUserBookmarks(userId)
      const mistakes = await adapter.getUserMistakes(userId)

      expect(bookmarks.length).toBe(0)
      expect(mistakes.length).toBe(0)
    })

    it('cascades deletion via ON DELETE CASCADE when foreign_keys pragma is enabled', async () => {
      await adapter.addBookmark(userId, 10)
      await adapter.recordMistake(userId, 20, 'SELECT', 'Basic', 1)

      // Access underlying db via raw PRAGMA and direct DELETE FROM users to verify DDL ON DELETE CASCADE
      await (adapter as unknown as { execRaw: (sql: string) => Promise<void> }).execRaw('PRAGMA foreign_keys = ON')
      await (adapter as unknown as { execute: (sql: string, params?: unknown[]) => Promise<QueryResult> }).execute(
        'DELETE FROM users WHERE id = ?',
        [userId],
      )

      const bookmarks = await adapter.getUserBookmarks(userId)
      const mistakes = await adapter.getUserMistakes(userId)

      expect(bookmarks.length).toBe(0)
      expect(mistakes.length).toBe(0)
    })
  })
})
