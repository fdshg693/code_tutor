// server/utils/db/database-factory.ts
import type { IDatabaseAdapter } from './interfaces'
import { sqliteAdapter } from './sqlite-adapter'
import { TursoAdapter } from './turso-adapter'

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
  static create(type: 'sqlite' | 'mysql' | 'postgresql' | 'turso' = 'turso'): IDatabaseAdapter {
    switch (type) {
      case 'sqlite':
        return sqliteAdapter
      case 'turso': {
        const config = getRuntimeConfigSafe()
        const tursoUrl = config.tursoUrl || process.env.TURSO_DATABASE_URL
        const tursoToken = config.tursoAuthToken || process.env.TURSO_AUTH_TOKEN

        if (!tursoUrl || !tursoToken) {
          console.warn('Turso environment variables not found, falling back to SQLite')
          return sqliteAdapter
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

const initialConfig = getRuntimeConfigSafe()
// デフォルトデータベースインスタンスをエクスポート
export const database: IDatabaseAdapter = DatabaseFactory.create(
  ((initialConfig?.databaseType as 'sqlite' | 'mysql' | 'postgresql' | 'turso' | undefined) || (process.env.DATABASE_TYPE as 'sqlite' | 'mysql' | 'postgresql' | 'turso')) || 'turso',
)
