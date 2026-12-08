// server/utils/db/schema.ts

/**
 * テーブル作成用 DDL 定数
 */
export const TABLE_SCHEMAS = {
  users: `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      username TEXT NOT NULL,
      password_hash TEXT,
      is_admin BOOLEAN DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      stripe_customer_id TEXT,
      subscription_status TEXT,
      subscription_id TEXT,
      subscription_tier TEXT DEFAULT 'free',
      ai_usage_count INTEGER DEFAULT 0,
      ai_usage_reset_at INTEGER,
      current_period_end INTEGER,
      cancel_at_period_end BOOLEAN DEFAULT 0,
      email_verified BOOLEAN DEFAULT 0,
      email_verified_at TEXT
    )
  `,
  user_progress: `
    CREATE TABLE IF NOT EXISTS user_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      answered_at TEXT NOT NULL,
      genre TEXT,
      subgenre TEXT,
      level INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, question_id)
    )
  `,
  sessions: `
    CREATE TABLE IF NOT EXISTS sessions (
      session_id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      last_activity TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `,
  email_verification_tokens: `
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      token_hash TEXT UNIQUE NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `,
  processed_stripe_events: `
    CREATE TABLE IF NOT EXISTS processed_stripe_events (
      event_id TEXT PRIMARY KEY,
      event_type TEXT NOT NULL,
      processed_at TEXT NOT NULL
    )
  `,
  user_bookmarks: `
    CREATE TABLE IF NOT EXISTS user_bookmarks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, question_id)
    )
  `,
  user_mistakes: `
    CREATE TABLE IF NOT EXISTS user_mistakes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      mistake_count INTEGER DEFAULT 1,
      last_failed_at TEXT NOT NULL,
      is_resolved BOOLEAN DEFAULT 0,
      resolved_at TEXT,
      genre TEXT,
      subgenre TEXT,
      level INTEGER,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, question_id)
    )
  `,
} as const

/**
 * インデックス作成用 DDL 定数
 */
export const INDEX_SCHEMAS = [
  'CREATE INDEX IF NOT EXISTS idx_users_stripe_customer_id ON users(stripe_customer_id)',
  'CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user_id ON user_bookmarks(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_user_mistakes_user_id ON user_mistakes(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id ON email_verification_tokens(user_id)',
  'CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_hash ON email_verification_tokens(token_hash)',
] as const

/**
 * 既存テーブル向けのマイグレーションステートメント定義
 */
export const MIGRATION_STATEMENTS: { table: string, column: string, sql: string }[] = [
  { table: 'users', column: 'password_hash', sql: 'ALTER TABLE users ADD COLUMN password_hash TEXT' },
  { table: 'users', column: 'is_admin', sql: 'ALTER TABLE users ADD COLUMN is_admin BOOLEAN DEFAULT 0' },
  { table: 'users', column: 'stripe_customer_id', sql: 'ALTER TABLE users ADD COLUMN stripe_customer_id TEXT' },
  { table: 'users', column: 'subscription_status', sql: 'ALTER TABLE users ADD COLUMN subscription_status TEXT' },
  { table: 'users', column: 'subscription_id', sql: 'ALTER TABLE users ADD COLUMN subscription_id TEXT' },
  { table: 'users', column: 'subscription_tier', sql: 'ALTER TABLE users ADD COLUMN subscription_tier TEXT DEFAULT \'free\'' },
  { table: 'users', column: 'ai_usage_count', sql: 'ALTER TABLE users ADD COLUMN ai_usage_count INTEGER DEFAULT 0' },
  { table: 'users', column: 'ai_usage_reset_at', sql: 'ALTER TABLE users ADD COLUMN ai_usage_reset_at INTEGER' },
  { table: 'users', column: 'current_period_end', sql: 'ALTER TABLE users ADD COLUMN current_period_end INTEGER' },
  { table: 'users', column: 'cancel_at_period_end', sql: 'ALTER TABLE users ADD COLUMN cancel_at_period_end BOOLEAN DEFAULT 0' },
  { table: 'users', column: 'email_verified', sql: 'ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT 0' },
  { table: 'users', column: 'email_verified_at', sql: 'ALTER TABLE users ADD COLUMN email_verified_at TEXT' },
]
