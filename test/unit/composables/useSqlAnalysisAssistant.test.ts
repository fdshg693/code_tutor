import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useSqlAnalysisAssistant, SqlAnalysisGenre, SqlGenre } from '~/composables/ai'

let mockRuntimeConfig = {
  openaiApiKey: '',
  openaiModel: 'gpt-5.6-luna',
}

mockNuxtImport('useRuntimeConfig', () => {
  return () => mockRuntimeConfig
})

vi.stubGlobal('useRuntimeConfig', () => mockRuntimeConfig)

describe('SqlAnalysisGenre & SqlGenre Enums', () => {
  it('should define SqlAnalysisGenre enum with correct values', () => {
    expect(SqlAnalysisGenre.PERFORMANCE).toBe('PERFORMANCE')
    expect(SqlAnalysisGenre.TRANSACTION).toBe('TRANSACTION')
    expect(SqlAnalysisGenre.DEADLOCK).toBe('DEADLOCK')
  })

  it('should define SqlGenre enum with standard and analysis SQL genres', () => {
    expect(SqlGenre.SELECT).toBe('SELECT')
    expect(SqlGenre.INSERT).toBe('INSERT')
    expect(SqlGenre.UPDATE).toBe('UPDATE')
    expect(SqlGenre.DELETE).toBe('DELETE')
    expect(SqlGenre.JOIN).toBe('JOIN')
    expect(SqlGenre.GROUP_BY).toBe('GROUP BY')
    expect(SqlGenre.ORDER_BY).toBe('ORDER BY')
    expect(SqlGenre.WHERE).toBe('WHERE')
    expect(SqlGenre.COUNT).toBe('COUNT')
    expect(SqlGenre.SUM).toBe('SUM')
    expect(SqlGenre.PERFORMANCE).toBe('PERFORMANCE')
    expect(SqlGenre.TRANSACTION).toBe('TRANSACTION')
    expect(SqlGenre.DEADLOCK).toBe('DEADLOCK')
  })
})

describe('useSqlAnalysisAssistant', () => {
  const { getServiceByGenre, analyzeSql, validatePrompt } = useSqlAnalysisAssistant()

  beforeEach(() => {
    mockRuntimeConfig = {
      openaiApiKey: '',
      openaiModel: 'gpt-5.6-luna',
    }
  })

  describe('getServiceByGenre', () => {
    it('should select performance service for PERFORMANCE genre enum and string', () => {
      const serviceEnum = getServiceByGenre(SqlAnalysisGenre.PERFORMANCE)
      const serviceString = getServiceByGenre('PERFORMANCE')

      expect(serviceEnum).toBeDefined()
      expect(serviceString).toBeDefined()
      expect(serviceEnum.config.systemPrompt).toContain('SQLパフォーマンス専門家')
      expect(serviceString.config.systemPrompt).toContain('SQLパフォーマンス専門家')
    })

    it('should select transaction service for TRANSACTION genre enum and string', () => {
      const serviceEnum = getServiceByGenre(SqlAnalysisGenre.TRANSACTION)
      const serviceString = getServiceByGenre('TRANSACTION')

      expect(serviceEnum).toBeDefined()
      expect(serviceString).toBeDefined()
      expect(serviceEnum.config.systemPrompt).toContain('SQLトランザクション専門家')
      expect(serviceString.config.systemPrompt).toContain('SQLトランザクション専門家')
    })

    it('should select deadlock service for DEADLOCK genre enum and string', () => {
      const serviceEnum = getServiceByGenre(SqlAnalysisGenre.DEADLOCK)
      const serviceString = getServiceByGenre('DEADLOCK')

      expect(serviceEnum).toBeDefined()
      expect(serviceString).toBeDefined()
      expect(serviceEnum.config.systemPrompt).toContain('SQLデッドロック専門家')
      expect(serviceString.config.systemPrompt).toContain('SQLデッドロック専門家')
    })

    it('should fallback to general service for other or empty genres', () => {
      const service = getServiceByGenre('UNKNOWN')
      expect(service.config.systemPrompt).toContain('あなたはSQL専門家です。')
    })
  })

  describe('analyzeSql', () => {
    it('should generate mock response for PERFORMANCE genre enum', async () => {
      const result = await analyzeSql(
        'インデックスのパフォーマンスはどうですか？',
        SqlAnalysisGenre.PERFORMANCE,
        'SELECT * FROM users WHERE age > 20',
        '年齢が20歳以上のユーザーを取得する',
      )

      expect(result).toBeDefined()
      expect(result.response).toContain('パフォーマンス分析')
    })

    it('should generate mock response for TRANSACTION genre enum', async () => {
      const result = await analyzeSql(
        'このトランザクションの分離レベルはどうですか？',
        SqlAnalysisGenre.TRANSACTION,
        'BEGIN; UPDATE accounts SET balance = balance - 100; COMMIT;',
        '口座残高を更新する',
      )

      expect(result).toBeDefined()
      expect(result.response).toContain('トランザクション分析')
    })

    it('should generate mock response for DEADLOCK genre enum', async () => {
      const result = await analyzeSql(
        'デッドロックの可能性はありますか？',
        SqlAnalysisGenre.DEADLOCK,
        'UPDATE table_a ...; UPDATE table_b ...;',
        'デッドロックの分析',
      )

      expect(result).toBeDefined()
      expect(result.response).toContain('デッドロック分析')
    })

    it('should work with string genre as well', async () => {
      const result = await analyzeSql(
        'クエリのパフォーマンスを分析してください',
        'PERFORMANCE',
        'SELECT * FROM users',
        '全ユーザー取得',
      )

      expect(result).toBeDefined()
      expect(result.response).toContain('パフォーマンス分析')
    })
  })

  describe('validatePrompt', () => {
    it('should validate performance prompts', () => {
      expect(validatePrompt('インデックスのパフォーマンスを分析して', SqlAnalysisGenre.PERFORMANCE)).toBe(true)
      expect(validatePrompt('今日の天気は？', SqlAnalysisGenre.PERFORMANCE)).toBe(false)
    })

    it('should validate transaction prompts', () => {
      expect(validatePrompt('トランザクションのロックについて教えて', SqlAnalysisGenre.TRANSACTION)).toBe(true)
      expect(validatePrompt('今日の天気は？', SqlAnalysisGenre.TRANSACTION)).toBe(false)
    })

    it('should validate deadlock prompts', () => {
      expect(validatePrompt('デッドロックの競合状態を教えて', SqlAnalysisGenre.DEADLOCK)).toBe(true)
      expect(validatePrompt('今日の天気は？', SqlAnalysisGenre.DEADLOCK)).toBe(false)
    })
  })
})
