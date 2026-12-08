import { ref } from 'vue'
import type { DatabaseTable } from '~/types/data'
import sqlDatabases from '@/data/sqlDatabases.json'

const typedSqlDatabases = sqlDatabases as DatabaseTable[]

// モジュールスコープのシングルトン状態（静的インポートデータを初期値として同期保持）
const globalDatabases = ref<DatabaseTable[]>([...typedSqlDatabases])

/**
 * テスト用リセット関数
 */
export function _resetDatabasesForTest(overrideData?: DatabaseTable[]) {
  globalDatabases.value = overrideData ? [...overrideData] : [...typedSqlDatabases]
}

export function useSqlDb() {
  const databases = globalDatabases

  /**
   * データベース情報をJSONから読み込み
   * @returns データベースの配列
   */
  async function loadDatabases(): Promise<DatabaseTable[]> {
    databases.value = [...typedSqlDatabases]
    return databases.value
  }

  /**
   * データベース名でデータベースを取得
   * @param name データベース名
   * @returns データベースオブジェクト
   */
  function getDatabaseByName(name: string): DatabaseTable | undefined {
    return databases.value.find(db => db.name === name)
  }

  /**
   * 全データベースを取得
   * @returns データベースオブジェクトの配列
   */
  function getAllDatabases(): DatabaseTable[] {
    return databases.value
  }

  return {
    databases,
    loadDatabases,
    getDatabaseByName,
    getAllDatabases,
  }
}
