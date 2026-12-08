// server/utils/db/turso-adapter.ts
import { createClient, type Client } from '@libsql/client'
import { BaseDatabaseAdapter } from './base-adapter'
import type { QueryResult } from './interfaces'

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
 * Turso (libSQL) データベースアダプター
 */
export class TursoAdapter extends BaseDatabaseAdapter {
  private client: Client
  private initPromise: Promise<void>

  constructor() {
    super()
    const config = getRuntimeConfigSafe()
    const url = config.tursoUrl || process.env.TURSO_DATABASE_URL
    const authToken = config.tursoAuthToken || process.env.TURSO_AUTH_TOKEN

    if (!url || !authToken) {
      throw new Error('TURSO_DATABASE_URL and TURSO_AUTH_TOKEN environment variables are required')
    }

    console.log(`Initializing Turso database connection to: ${url}`)

    this.client = createClient({
      url,
      authToken,
    })

    this.initPromise = this.initWithRetry()
  }

  private async ensureInitialized(): Promise<void> {
    await this.initPromise
  }

  private async initWithRetry(maxAttempts: number = 5, baseDelayMs: number = 200): Promise<void> {
    let attempt = 0
    while (attempt < maxAttempts) {
      try {
        await this.client.execute('SELECT 1')
        await this.initSchema()
        console.log('Turso database initialized successfully')
        return
      }
      catch (err: unknown) {
        attempt++
        const delay = baseDelayMs * Math.pow(2, attempt - 1)
        const message = err instanceof Error ? err.message : String(err)
        console.error(`Turso init attempt ${attempt} failed: ${message}. Retrying in ${delay}ms...`)
        if (attempt >= maxAttempts) {
          console.error('Turso initialization failed after maximum attempts')
          throw err
        }

        await new Promise(resolve => setTimeout(resolve, delay))
      }
    }
  }

  protected async queryOne<T = unknown>(sql: string, params: unknown[] = []): Promise<T | null> {
    await this.ensureInitialized()
    const result = await this.client.execute({
      sql,
      args: params as any,
    })
    if (result.rows.length === 0) return null
    return (result.rows[0] as unknown as T) ?? null
  }

  protected async queryAll<T = unknown>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.ensureInitialized()
    const result = await this.client.execute({
      sql,
      args: params as any,
    })
    return result.rows as unknown as T[]
  }

  protected async execute(sql: string, params: unknown[] = []): Promise<QueryResult> {
    await this.ensureInitialized()
    const result = await this.client.execute({
      sql,
      args: params as any,
    })
    return {
      rowsAffected: result.rowsAffected,
      lastInsertRowid: result.lastInsertRowid,
    }
  }

  protected async execRaw(sql: string): Promise<void> {
    await this.client.execute(sql)
  }

  close(): void {
    this.client.close()
  }
}
