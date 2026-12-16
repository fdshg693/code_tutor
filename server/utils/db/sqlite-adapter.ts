// server/utils/db/sqlite-adapter.ts
import Database, { type Database as DatabaseType } from 'better-sqlite3'
import { join } from 'path'
import { existsSync, mkdirSync } from 'fs'
import { BaseDatabaseAdapter } from './base-adapter'
import type { IDatabaseAdapter, QueryResult } from './interfaces'

export class SQLiteAdapter extends BaseDatabaseAdapter {
  private db: DatabaseType

  constructor() {
    super()
    const isProduction = process.env.NODE_ENV === 'production'
    const dbDir = isProduction ? '/tmp' : join(process.cwd(), 'data')
    const dbPath = join(dbDir, 'users.db')

    console.log(`Initializing SQLite database at: ${dbPath}`)

    try {
      this.db = new Database(dbPath)
      this.initSchema()
      console.log('SQLite database initialized successfully')
    }
    catch (error) {
      console.error('Failed to initialize SQLite database:', error)
      if (isProduction) {
        try {
          if (!existsSync(dbDir)) {
            mkdirSync(dbDir, { recursive: true })
          }
          this.db = new Database(dbPath)
          this.initSchema()
          console.log('SQLite database initialized successfully after creating directory')
        }
        catch (retryError) {
          console.error('Failed to initialize SQLite database even after creating directory:', retryError)
          throw retryError
        }
      }
      else {
        throw error
      }
    }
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

let sqliteAdapterInstance: SQLiteAdapter | null = null

export function getSQLiteAdapter(): SQLiteAdapter {
  if (!sqliteAdapterInstance) {
    sqliteAdapterInstance = new SQLiteAdapter()
  }
  return sqliteAdapterInstance
}

/**
 * 後方互換用の遅延初期化 SQLite アダプタープロキシ
 * モジュール読み込み時には SQLite を初期化せず、初回メソッド呼び出し時にインスタンス化する。
 */
export const sqliteAdapter: IDatabaseAdapter = new Proxy({} as IDatabaseAdapter, {
  get(_target, prop) {
    if (prop === 'then' || typeof prop === 'symbol') {
      return undefined
    }
    if (prop === 'close') {
      return () => {
        if (sqliteAdapterInstance) {
          sqliteAdapterInstance.close()
          sqliteAdapterInstance = null
        }
      }
    }
    const instance = getSQLiteAdapter()
    const value = instance[prop as keyof SQLiteAdapter]
    return typeof value === 'function' ? value.bind(instance) : value
  },
})
