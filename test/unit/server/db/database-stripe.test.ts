// test/unit/server/db/database-stripe.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import Database from 'better-sqlite3'
import { BaseDatabaseAdapter } from '~/server/utils/db/base-adapter'
import type { QueryResult } from '~/server/utils/db/interfaces'

// テスト用インメモリ SQLite アダプター
class TestSQLiteAdapter extends BaseDatabaseAdapter {
  private db: InstanceType<typeof Database>

  constructor() {
    super()
    this.db = new Database(':memory:')
    // schema 初期化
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

describe('Database Adapter Stripe Phase 1 Fields & getUserByStripeCustomerId', () => {
  let adapter: TestSQLiteAdapter

  beforeEach(() => {
    adapter = new TestSQLiteAdapter()
  })

  afterEach(() => {
    adapter.close()
  })

  it('creates user with default Phase 1 subscription fields', async () => {
    const user = await adapter.createUser('user1@example.com', 'user1')

    expect(user.id).toBeDefined()
    expect(user.email).toBe('user1@example.com')
    expect(user.subscription_tier).toBe('free')
    expect(user.ai_usage_count).toBe(0)
    expect(user.cancel_at_period_end).toBe(false)
    expect(user.stripe_customer_id).toBeUndefined()
    expect(user.current_period_end).toBeUndefined()
    expect(user.ai_usage_reset_at).toBeUndefined()
  })

  it('updates Stripe and AI usage fields properly', async () => {
    const user = await adapter.createUser('user2@example.com', 'user2')

    const resetTimestamp = 1775000000
    const periodEndTimestamp = 1776000000

    const updated = await adapter.updateUser(user.id, {
      stripe_customer_id: 'cus_test_abc123',
      subscription_status: 'active',
      subscription_id: 'sub_test_xyz789',
      subscription_tier: 'basic',
      ai_usage_count: 42,
      ai_usage_reset_at: resetTimestamp,
      current_period_end: periodEndTimestamp,
      cancel_at_period_end: true,
    })

    expect(updated).toBe(true)

    const fetched = await adapter.getUserById(user.id)
    expect(fetched).not.toBeNull()
    expect(fetched?.stripe_customer_id).toBe('cus_test_abc123')
    expect(fetched?.subscription_status).toBe('active')
    expect(fetched?.subscription_id).toBe('sub_test_xyz789')
    expect(fetched?.subscription_tier).toBe('basic')
    expect(fetched?.ai_usage_count).toBe(42)
    expect(fetched?.ai_usage_reset_at).toBe(resetTimestamp)
    expect(fetched?.current_period_end).toBe(periodEndTimestamp)
    expect(fetched?.cancel_at_period_end).toBe(true)
  })

  it('finds user by Stripe Customer ID via getUserByStripeCustomerId', async () => {
    const user = await adapter.createUser('user3@example.com', 'user3')

    await adapter.updateUser(user.id, {
      stripe_customer_id: 'cus_find_me_999',
      subscription_tier: 'basic',
      subscription_status: 'active',
    })

    const found = await adapter.getUserByStripeCustomerId('cus_find_me_999')
    expect(found).not.toBeNull()
    expect(found?.id).toBe(user.id)
    expect(found?.email).toBe('user3@example.com')
    expect(found?.stripe_customer_id).toBe('cus_find_me_999')
    expect(found?.subscription_tier).toBe('basic')
  })

  it('returns null when getUserByStripeCustomerId does not match', async () => {
    const found = await adapter.getUserByStripeCustomerId('cus_non_existent')
    expect(found).toBeNull()
  })

  describe('Phase 2 Stripe Event Idempotency (processed_stripe_events)', () => {
    it('returns false for unprocessed stripe event', async () => {
      const isProcessed = await adapter.isStripeEventProcessed('evt_unprocessed_123')
      expect(isProcessed).toBe(false)
    })

    it('marks stripe event as processed and prevents duplicate execution', async () => {
      await adapter.markStripeEventProcessed('evt_processed_456', 'checkout.session.completed')

      const isProcessed = await adapter.isStripeEventProcessed('evt_processed_456')
      expect(isProcessed).toBe(true)

      // Test idempotency with duplicate mark
      await adapter.markStripeEventProcessed('evt_processed_456', 'checkout.session.completed')
      expect(await adapter.isStripeEventProcessed('evt_processed_456')).toBe(true)
    })
  })
})
