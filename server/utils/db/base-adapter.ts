// server/utils/db/base-adapter.ts
import type { IDatabaseAdapter, QueryResult } from './interfaces'
import type { UserData, UserProgressData, UserBookmarkData, UserMistakeData, EmailVerificationTokenData } from './types'
import { TABLE_SCHEMAS, INDEX_SCHEMAS, MIGRATION_STATEMENTS } from './schema'

interface RawUserRow {
  id: number | string
  email: string
  username: string
  password_hash?: string | null
  is_admin: number | boolean
  created_at: string
  updated_at: string
  stripe_customer_id?: string | null
  subscription_status?: string | null
  subscription_id?: string | null
  subscription_tier?: string | null
  ai_usage_count?: number | string | null
  ai_usage_reset_at?: number | string | null
  current_period_end?: number | string | null
  cancel_at_period_end?: number | boolean | null
  email_verified?: number | boolean | null
  email_verified_at?: string | null
}

interface RawVerificationTokenRow {
  id: number | string
  user_id: number | string
  token_hash: string
  expires_at: string
  created_at: string
}

interface RawProgressRow {
  id: number | string
  user_id: number | string
  question_id: number | string
  answered_at: string
  genre?: string | null
  subgenre?: string | null
  level?: number | string | null
}

interface RawBookmarkRow {
  id: number | string
  user_id: number | string
  question_id: number | string
  created_at: string
}

interface RawMistakeRow {
  id: number | string
  user_id: number | string
  question_id: number | string
  mistake_count: number | string
  last_failed_at: string
  is_resolved: number | boolean
  resolved_at?: string | null
  genre?: string | null
  subgenre?: string | null
  level?: number | string | null
}

/**
 * データベースアダプター抽象基底クラス (Template Method パターン)
 *
 * 各データベースドライバー（SQLite / Turso等）は低レベルクエリ実行プリミティブメソッド
 * (queryOne, queryAll, execute, execRaw) と close のみを実装します。
 * 全ての DDL、マイグレーション、CRUD 操作、行マッピングは本クラスで共通処理されます。
 */
export abstract class BaseDatabaseAdapter implements IDatabaseAdapter {
  /**
   * 1件のレコードを取得する低レベルクエリ実行
   */
  protected abstract queryOne<T = unknown>(sql: string, params?: unknown[]): Promise<T | null>

  /**
   * 複数件のレコードを取得する低レベルクエリ実行
   */
  protected abstract queryAll<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>

  /**
   * INSERT / UPDATE / DELETE などの更新系クエリ実行
   */
  protected abstract execute(sql: string, params?: unknown[]): Promise<QueryResult>

  /**
   * 複数ステートメントやDDLを直接実行
   */
  protected abstract execRaw(sql: string): Promise<void>

  /**
   * データベース接続の終了
   */
  abstract close(): void

  /**
   * テーブルスキーマ初期化とマイグレーションの実行
   */
  protected async initSchema(): Promise<void> {
    // 1. 各テーブル作成
    for (const [, ddl] of Object.entries(TABLE_SCHEMAS)) {
      await this.execRaw(ddl)
    }

    // 2. インデックス作成
    for (const indexSql of INDEX_SCHEMAS) {
      try {
        await this.execRaw(indexSql)
      }
      catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        console.warn('Index creation warning:', message)
      }
    }

    // 3. カラム追加等のマイグレーション
    for (const migration of MIGRATION_STATEMENTS) {
      try {
        await this.execRaw(migration.sql)
        console.log(`Applied migration: added ${migration.column} column to ${migration.table} table`)
      }
      catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error)
        // SQLite/libSQL の「すでにカラムが存在する」エラーは安全に無視
        if (!message.includes('duplicate column name')) {
          console.warn(`Migration warning for ${migration.table}.${migration.column}:`, message)
        }
      }
    }
  }

  /**
   * DB行オブジェクトから UserData 型へのマッパー
   */
  protected mapUserRow(row: RawUserRow): UserData {
    return {
      id: Number(row.id),
      email: String(row.email),
      username: String(row.username),
      password_hash: row.password_hash ? String(row.password_hash) : undefined,
      is_admin: Boolean(row.is_admin),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      stripe_customer_id: row.stripe_customer_id ? String(row.stripe_customer_id) : undefined,
      subscription_status: row.subscription_status ? String(row.subscription_status) : undefined,
      subscription_id: row.subscription_id ? String(row.subscription_id) : undefined,
      subscription_tier: row.subscription_tier ? String(row.subscription_tier) : 'free',
      ai_usage_count: row.ai_usage_count !== undefined && row.ai_usage_count !== null ? Number(row.ai_usage_count) : 0,
      ai_usage_reset_at: row.ai_usage_reset_at !== undefined && row.ai_usage_reset_at !== null ? Number(row.ai_usage_reset_at) : undefined,
      current_period_end: row.current_period_end !== undefined && row.current_period_end !== null ? Number(row.current_period_end) : undefined,
      cancel_at_period_end: row.cancel_at_period_end !== undefined && row.cancel_at_period_end !== null ? Boolean(row.cancel_at_period_end) : false,
      email_verified: Boolean(row.email_verified),
      email_verified_at: row.email_verified_at ? String(row.email_verified_at) : undefined,
    }
  }

  /**
   * DB行オブジェクトから EmailVerificationTokenData 型へのマッパー
   */
  protected mapVerificationTokenRow(row: RawVerificationTokenRow): EmailVerificationTokenData {
    return {
      id: Number(row.id),
      user_id: Number(row.user_id),
      token_hash: String(row.token_hash),
      expires_at: String(row.expires_at),
      created_at: String(row.created_at),
    }
  }

  /**
   * DB行オブジェクトから UserProgressData 型へのマッパー
   */
  protected mapProgressRow(row: RawProgressRow): UserProgressData {
    return {
      id: Number(row.id),
      user_id: Number(row.user_id),
      question_id: Number(row.question_id),
      answered_at: String(row.answered_at),
      genre: row.genre !== undefined ? (row.genre ?? null) : null,
      subgenre: row.subgenre !== undefined ? (row.subgenre ?? null) : null,
      level: row.level !== undefined && row.level !== null ? Number(row.level) : null,
    }
  }

  /**
   * DB行オブジェクトから UserBookmarkData 型へのマッパー
   */
  protected mapBookmarkRow(row: RawBookmarkRow): UserBookmarkData {
    return {
      id: Number(row.id),
      user_id: Number(row.user_id),
      question_id: Number(row.question_id),
      created_at: String(row.created_at),
    }
  }

  /**
   * DB行オブジェクトから UserMistakeData 型へのマッパー
   */
  protected mapMistakeRow(row: RawMistakeRow): UserMistakeData {
    return {
      id: Number(row.id),
      user_id: Number(row.user_id),
      question_id: Number(row.question_id),
      mistake_count: Number(row.mistake_count),
      last_failed_at: String(row.last_failed_at),
      is_resolved: Boolean(row.is_resolved),
      resolved_at: row.resolved_at ? String(row.resolved_at) : null,
      genre: row.genre !== undefined ? (row.genre ?? null) : null,
      subgenre: row.subgenre !== undefined ? (row.subgenre ?? null) : null,
      level: row.level !== undefined && row.level !== null ? Number(row.level) : null,
    }
  }

  // ==========================================
  // User Operations (IUserRepository)
  // ==========================================

  async createUser(email: string, username: string, passwordHash?: string, isAdmin: boolean = false, emailVerified: boolean = false): Promise<UserData> {
    const now = new Date().toISOString()
    const result = await this.execute(
      `INSERT INTO users (email, username, password_hash, is_admin, created_at, updated_at, email_verified, email_verified_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [email, username, passwordHash || null, isAdmin ? 1 : 0, now, now, emailVerified ? 1 : 0, emailVerified ? now : null],
    )

    if (result.lastInsertRowid === undefined || result.lastInsertRowid === null) {
      throw new Error('User creation failed: no insert rowid returned')
    }

    const created = await this.getUserById(Number(result.lastInsertRowid))
    if (!created) {
      throw new Error('User creation failed: unable to fetch created user')
    }
    return created
  }

  async getUserByEmail(email: string): Promise<UserData | null> {
    const row = await this.queryOne<RawUserRow>('SELECT * FROM users WHERE email = ?', [email])
    return row ? this.mapUserRow(row) : null
  }

  async getUserById(id: number): Promise<UserData | null> {
    const row = await this.queryOne<RawUserRow>('SELECT * FROM users WHERE id = ?', [id])
    return row ? this.mapUserRow(row) : null
  }

  async getUserByStripeCustomerId(customerId: string): Promise<UserData | null> {
    const row = await this.queryOne<RawUserRow>('SELECT * FROM users WHERE stripe_customer_id = ?', [customerId])
    return row ? this.mapUserRow(row) : null
  }

  async getAllUsers(): Promise<UserData[]> {
    const rows = await this.queryAll<RawUserRow>('SELECT * FROM users ORDER BY created_at DESC')
    return rows.map(row => this.mapUserRow(row))
  }

  async updateUser(id: number, data: Partial<UserData>): Promise<boolean> {
    const updates: string[] = []
    const values: unknown[] = []

    if (data.username !== undefined) {
      updates.push('username = ?')
      values.push(data.username)
    }

    if (data.email !== undefined) {
      updates.push('email = ?')
      values.push(data.email)
    }

    if (data.password_hash !== undefined) {
      updates.push('password_hash = ?')
      values.push(data.password_hash)
    }

    if (data.is_admin !== undefined) {
      updates.push('is_admin = ?')
      values.push(data.is_admin ? 1 : 0)
    }

    if (data.stripe_customer_id !== undefined) {
      updates.push('stripe_customer_id = ?')
      values.push(data.stripe_customer_id)
    }

    if (data.subscription_status !== undefined) {
      updates.push('subscription_status = ?')
      values.push(data.subscription_status)
    }

    if (data.subscription_id !== undefined) {
      updates.push('subscription_id = ?')
      values.push(data.subscription_id)
    }

    if (data.subscription_tier !== undefined) {
      updates.push('subscription_tier = ?')
      values.push(data.subscription_tier)
    }

    if (data.ai_usage_count !== undefined) {
      updates.push('ai_usage_count = ?')
      values.push(data.ai_usage_count)
    }

    if (data.ai_usage_reset_at !== undefined) {
      updates.push('ai_usage_reset_at = ?')
      values.push(data.ai_usage_reset_at)
    }

    if (data.current_period_end !== undefined) {
      updates.push('current_period_end = ?')
      values.push(data.current_period_end)
    }

    if (data.cancel_at_period_end !== undefined) {
      updates.push('cancel_at_period_end = ?')
      values.push(data.cancel_at_period_end ? 1 : 0)
    }

    if (data.email_verified !== undefined) {
      updates.push('email_verified = ?')
      values.push(data.email_verified ? 1 : 0)
    }

    if (data.email_verified_at !== undefined) {
      updates.push('email_verified_at = ?')
      values.push(data.email_verified_at)
    }

    updates.push('updated_at = ?')
    values.push(new Date().toISOString())
    values.push(id)

    const result = await this.execute(`UPDATE users SET ${updates.join(', ')} WHERE id = ?`, values)
    return result.rowsAffected > 0
  }

  async consumeAiQuotaAtomically(
    userId: number,
    limit: number,
    nowMs: number,
    nextResetAtMs: number,
  ): Promise<boolean> {
    const nowIso = new Date(nowMs).toISOString()
    const result = await this.execute(
      `UPDATE users
       SET
         ai_usage_count = CASE
           WHEN ai_usage_reset_at IS NULL OR ai_usage_reset_at <= ? THEN 1
           ELSE COALESCE(ai_usage_count, 0) + 1
         END,
         ai_usage_reset_at = CASE
           WHEN ai_usage_reset_at IS NULL OR ai_usage_reset_at <= ? THEN ?
           ELSE ai_usage_reset_at
         END,
         updated_at = ?
       WHERE id = ?
         AND (
           CASE
             WHEN ai_usage_reset_at IS NULL OR ai_usage_reset_at <= ? THEN 0
             ELSE COALESCE(ai_usage_count, 0)
           END
         ) < ?`,
      [nowMs, nowMs, nextResetAtMs, nowIso, userId, nowMs, limit],
    )
    return result.rowsAffected > 0
  }

  async deleteUser(id: number): Promise<boolean> {
    await this.clearUserProgress(id)
    await this.clearUserBookmarks(id)
    await this.clearUserMistakes(id)
    await this.deleteVerificationTokensByUserId(id)
    await this.execute('DELETE FROM sessions WHERE user_id = ?', [id])
    const result = await this.execute('DELETE FROM users WHERE id = ?', [id])
    return result.rowsAffected > 0
  }

  // ==========================================
  // Progress Operations (IProgressRepository)
  // ==========================================

  async saveProgress(userId: number, questionId: number, genre?: string, subgenre?: string, level?: number): Promise<void> {
    await this.execute(
      `INSERT OR REPLACE INTO user_progress 
       (user_id, question_id, answered_at, genre, subgenre, level)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, questionId, new Date().toISOString(), genre ?? null, subgenre ?? null, level ?? null],
    )
  }

  async getUserProgress(userId: number): Promise<UserProgressData[]> {
    const rows = await this.queryAll<RawProgressRow>('SELECT * FROM user_progress WHERE user_id = ? ORDER BY answered_at DESC', [userId])
    return rows.map(row => this.mapProgressRow(row))
  }

  async clearUserProgress(userId: number): Promise<boolean> {
    const result = await this.execute('DELETE FROM user_progress WHERE user_id = ?', [userId])
    return result.rowsAffected > 0
  }

  // ==========================================
  // Bookmark Operations (IBookmarkRepository)
  // ==========================================

  async addBookmark(userId: number, questionId: number): Promise<void> {
    const now = new Date().toISOString()
    await this.execute(
      `INSERT OR IGNORE INTO user_bookmarks (user_id, question_id, created_at)
       VALUES (?, ?, ?)`,
      [userId, questionId, now],
    )
  }

  async removeBookmark(userId: number, questionId: number): Promise<boolean> {
    const result = await this.execute(
      'DELETE FROM user_bookmarks WHERE user_id = ? AND question_id = ?',
      [userId, questionId],
    )
    return result.rowsAffected > 0
  }

  async getUserBookmarks(userId: number): Promise<UserBookmarkData[]> {
    const rows = await this.queryAll<RawBookmarkRow>(
      'SELECT * FROM user_bookmarks WHERE user_id = ? ORDER BY created_at DESC',
      [userId],
    )
    return rows.map(row => this.mapBookmarkRow(row))
  }

  async isBookmarked(userId: number, questionId: number): Promise<boolean> {
    const row = await this.queryOne<RawBookmarkRow>(
      'SELECT id FROM user_bookmarks WHERE user_id = ? AND question_id = ?',
      [userId, questionId],
    )
    return !!row
  }

  async clearUserBookmarks(userId: number): Promise<boolean> {
    const result = await this.execute('DELETE FROM user_bookmarks WHERE user_id = ?', [userId])
    return result.rowsAffected > 0
  }

  // ==========================================
  // Mistake Operations (IMistakeRepository)
  // ==========================================

  async recordMistake(userId: number, questionId: number, genre?: string, subgenre?: string, level?: number): Promise<void> {
    const now = new Date().toISOString()
    const existing = await this.queryOne<RawMistakeRow>(
      'SELECT id, mistake_count FROM user_mistakes WHERE user_id = ? AND question_id = ?',
      [userId, questionId],
    )

    if (existing) {
      const newCount = Number(existing.mistake_count) + 1
      await this.execute(
        `UPDATE user_mistakes
         SET mistake_count = ?, last_failed_at = ?, is_resolved = 0, resolved_at = NULL, genre = COALESCE(?, genre), subgenre = COALESCE(?, subgenre), level = COALESCE(?, level)
         WHERE user_id = ? AND question_id = ?`,
        [newCount, now, genre ?? null, subgenre ?? null, level ?? null, userId, questionId],
      )
    }
    else {
      await this.execute(
        `INSERT INTO user_mistakes
         (user_id, question_id, mistake_count, last_failed_at, is_resolved, genre, subgenre, level)
         VALUES (?, ?, 1, ?, 0, ?, ?, ?)`,
        [userId, questionId, now, genre ?? null, subgenre ?? null, level ?? null],
      )
    }
  }

  async resolveMistake(userId: number, questionId: number): Promise<boolean> {
    const now = new Date().toISOString()
    const result = await this.execute(
      `UPDATE user_mistakes
       SET is_resolved = 1, resolved_at = ?
       WHERE user_id = ? AND question_id = ?`,
      [now, userId, questionId],
    )
    return result.rowsAffected > 0
  }

  async getUserMistakes(userId: number): Promise<UserMistakeData[]> {
    const rows = await this.queryAll<RawMistakeRow>(
      'SELECT * FROM user_mistakes WHERE user_id = ? ORDER BY last_failed_at DESC',
      [userId],
    )
    return rows.map(row => this.mapMistakeRow(row))
  }

  async clearUserMistakes(userId: number): Promise<boolean> {
    const result = await this.execute('DELETE FROM user_mistakes WHERE user_id = ?', [userId])
    return result.rowsAffected > 0
  }

  // ==========================================
  // Session Operations (ISessionRepository)
  // ==========================================

  async createSession(sessionId: string, userId: number): Promise<void> {
    const now = new Date().toISOString()
    await this.execute(
      `INSERT OR REPLACE INTO sessions (session_id, user_id, created_at, last_activity)
       VALUES (?, ?, ?, ?)`,
      [sessionId, userId, now, now],
    )
  }

  async getSession(sessionId: string): Promise<{ user_id: number } | null> {
    const row = await this.queryOne<{ user_id: number | string }>('SELECT user_id FROM sessions WHERE session_id = ?', [sessionId])

    if (row) {
      await this.execute('UPDATE sessions SET last_activity = ? WHERE session_id = ?', [new Date().toISOString(), sessionId])
    }

    return row ? { user_id: Number(row.user_id) } : null
  }

  async deleteSession(sessionId: string): Promise<boolean> {
    const result = await this.execute('DELETE FROM sessions WHERE session_id = ?', [sessionId])
    return result.rowsAffected > 0
  }

  // ==========================================
  // Email Verification Operations (IEmailVerificationRepository)
  // ==========================================

  async createVerificationToken(userId: number, tokenHash: string, expiresAt: string): Promise<EmailVerificationTokenData> {
    const now = new Date().toISOString()
    // 既存の同一ユーザー宛てトークンを整理（最新の1件のみ有効化）
    await this.deleteVerificationTokensByUserId(userId)

    const result = await this.execute(
      `INSERT INTO email_verification_tokens (user_id, token_hash, expires_at, created_at)
       VALUES (?, ?, ?, ?)`,
      [userId, tokenHash, expiresAt, now],
    )

    if (result.lastInsertRowid === undefined || result.lastInsertRowid === null) {
      throw new Error('Verification token creation failed: no insert rowid returned')
    }

    const row = await this.queryOne<RawVerificationTokenRow>(
      'SELECT * FROM email_verification_tokens WHERE id = ?',
      [Number(result.lastInsertRowid)],
    )

    if (!row) {
      throw new Error('Verification token creation failed: unable to fetch created token')
    }

    return this.mapVerificationTokenRow(row)
  }

  async getVerificationTokenByHash(tokenHash: string): Promise<EmailVerificationTokenData | null> {
    const row = await this.queryOne<RawVerificationTokenRow>(
      'SELECT * FROM email_verification_tokens WHERE token_hash = ?',
      [tokenHash],
    )
    return row ? this.mapVerificationTokenRow(row) : null
  }

  async deleteVerificationTokensByUserId(userId: number): Promise<boolean> {
    const result = await this.execute(
      'DELETE FROM email_verification_tokens WHERE user_id = ?',
      [userId],
    )
    return result.rowsAffected > 0
  }

  async deleteExpiredVerificationTokens(): Promise<number> {
    const now = new Date().toISOString()
    const result = await this.execute(
      'DELETE FROM email_verification_tokens WHERE expires_at < ?',
      [now],
    )
    return result.rowsAffected
  }

  async verifyUserEmail(userId: number): Promise<boolean> {
    const now = new Date().toISOString()
    const result = await this.execute(
      `UPDATE users SET email_verified = 1, email_verified_at = ?, updated_at = ? WHERE id = ?`,
      [now, now, userId],
    )
    await this.deleteVerificationTokensByUserId(userId)
    return result.rowsAffected > 0
  }

  // ==========================================
  // Stripe Event Operations (IStripeEventRepository)
  // ==========================================

  async isStripeEventProcessed(eventId: string): Promise<boolean> {
    const row = await this.queryOne<{ event_id: string }>(
      'SELECT event_id FROM processed_stripe_events WHERE event_id = ?',
      [eventId],
    )
    return !!row
  }

  async markStripeEventProcessed(eventId: string, eventType: string): Promise<void> {
    const now = new Date().toISOString()
    await this.execute(
      `INSERT OR REPLACE INTO processed_stripe_events (event_id, event_type, processed_at)
       VALUES (?, ?, ?)`,
      [eventId, eventType, now],
    )
  }
}
