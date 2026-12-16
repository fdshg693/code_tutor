// server/utils/db/database-factory.ts
import type { IDatabaseAdapter } from './interfaces'
import { TursoAdapter } from './turso-adapter'

type DatabaseType = 'sqlite' | 'mysql' | 'postgresql' | 'turso'

interface RuntimeConfigSafe {
  tursoUrl?: string
  tursoAuthToken?: string
  databaseType?: string
  [key: string]: unknown
}

function getRuntimeConfigSafe(): RuntimeConfigSafe {
  try {
    return typeof useRuntimeConfig === 'function' ? useRuntimeConfig() : {}
  }
  catch {
    return {}
  }
}

/**
 * SQLite アダプターを動的 import で遅延ロードするプロキシを生成する。
 * DATABASE_TYPE=turso のサーバーレス環境（Vercel 等）では better-sqlite3 を
 * 一切ロードせずに動作させるための分離レイヤー。
 */
function createLazySQLiteAdapter(): IDatabaseAdapter {
  let adapterPromise: Promise<IDatabaseAdapter> | null = null
  let resolvedAdapter: IDatabaseAdapter | null = null

  const getAdapter = (): Promise<IDatabaseAdapter> => {
    if (!adapterPromise) {
      adapterPromise = import('./sqlite-adapter').then(({ getSQLiteAdapter }) => {
        resolvedAdapter = getSQLiteAdapter()
        return resolvedAdapter
      })
    }
    return adapterPromise
  }

  return new Proxy({} as IDatabaseAdapter, {
    get(_target, prop) {
      if (prop === 'then' || typeof prop === 'symbol') {
        return undefined
      }
      if (prop === 'close') {
        return () => {
          resolvedAdapter?.close()
        }
      }
      return async (...args: unknown[]) => {
        const adapter = await getAdapter()
        const method = adapter[prop as keyof IDatabaseAdapter]
        if (typeof method === 'function') {
          return (method as (...a: unknown[]) => unknown).apply(adapter, args)
        }
        return method
      }
    },
  })
}

/**
 * データベースファクトリークラス
 *
 * 環境に応じて適切なデータベースアダプターを選択・生成します。
 * デフォルトではTursoを使用し、環境変数が設定されていない場合はSQLiteにフォールバック。
 */
export class DatabaseFactory {
  /**
   * データベースアダプターを作成
   *
   * @param type - データベースタイプ（デフォルト: 'turso'）
   * @returns データベースアダプターインスタンス
   */
  static create(type: DatabaseType = 'turso'): IDatabaseAdapter {
    switch (type) {
      case 'sqlite':
        return createLazySQLiteAdapter()
      case 'turso': {
        const config = getRuntimeConfigSafe()
        const tursoUrl = config.tursoUrl || process.env.TURSO_DATABASE_URL
        const tursoToken = config.tursoAuthToken || process.env.TURSO_AUTH_TOKEN

        if (!tursoUrl || !tursoToken) {
          console.warn('Turso environment variables not found, falling back to SQLite')
          return createLazySQLiteAdapter()
        }
        return new TursoAdapter()
      }
      case 'mysql':
        throw new Error('MySQL adapter not implemented yet')
      case 'postgresql':
        throw new Error('PostgreSQL adapter not implemented yet')
      default:
        throw new Error(`Unsupported database type: ${type}`)
    }
  }
}

let defaultDatabaseInstance: IDatabaseAdapter | null = null

function getDefaultDatabase(): IDatabaseAdapter {
  if (!defaultDatabaseInstance) {
    const config = getRuntimeConfigSafe()
    const dbType = (
      (config?.databaseType as DatabaseType | undefined)
      || (process.env.DATABASE_TYPE as DatabaseType | undefined)
      || 'turso'
    )
    defaultDatabaseInstance = DatabaseFactory.create(dbType)
  }
  return defaultDatabaseInstance
}

// デフォルトデータベースインスタンスをエクスポート（初回アクセス時に遅延初期化）
export const database: IDatabaseAdapter = new Proxy({} as IDatabaseAdapter, {
  get(_target, prop) {
    if (prop === 'then' || typeof prop === 'symbol') {
      return undefined
    }
    if (prop === 'close') {
      return () => {
        if (defaultDatabaseInstance) {
          defaultDatabaseInstance.close()
          defaultDatabaseInstance = null
        }
      }
    }
    const instance = getDefaultDatabase()
    const value = instance[prop as keyof IDatabaseAdapter]
    return typeof value === 'function' ? value.bind(instance) : value
  },
})
