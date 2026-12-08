import { describe, it, expect } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import {
  DatabaseListSchema,
  SqlQuestionsListSchema,
  RandomQuestionsListSchema,
  SqlExplanationItemSchema,
  SqlOverviewExplanationListSchema,
} from '~/server/schemas/dataSchemas'

import sqlDatabases from '@/data/sqlDatabases.json'
import sqlQuestions from '@/data/sqlQuestions.json'
import randomQuestions from '@/data/randomQuestions.json'

describe('Data Integrity & Schema Validation', () => {
  // 1. 単体スキーマチェック
  describe('Schema Conformance', () => {
    it('sqlDatabases.json がスキーマを満たしていること', () => {
      const result = DatabaseListSchema.safeParse(sqlDatabases)
      if (!result.success) {
        console.error(result.error.format())
      }
      expect(result.success).toBe(true)
    })

    it('sqlQuestions.json がスキーマを満たしていること', () => {
      const result = SqlQuestionsListSchema.safeParse(sqlQuestions)
      if (!result.success) {
        console.error(result.error.format())
      }
      expect(result.success).toBe(true)
    })

    it('randomQuestions.json がスキーマを満たしていること', () => {
      const result = RandomQuestionsListSchema.safeParse(randomQuestions)
      if (!result.success) {
        console.error(result.error.format())
      }
      expect(result.success).toBe(true)
    })

    it('sqlExplanation.json (概要リスト) がスキーマを満たしていること', () => {
      const explanationPath = path.resolve(process.cwd(), 'data/sqlExplanation/sqlExplanation.json')
      const content = JSON.parse(fs.readFileSync(explanationPath, 'utf-8'))
      const result = SqlOverviewExplanationListSchema.safeParse(content)
      if (!result.success) {
        console.error(result.error.format())
      }
      expect(result.success).toBe(true)
    })

    it('data/sqlExplanation/*.json の各解説ファイルがスキーマを満たしていること', () => {
      const explanationDir = path.resolve(process.cwd(), 'data/sqlExplanation')
      const files = fs.readdirSync(explanationDir).filter(file => file.endsWith('Explanation.json') && file !== 'sqlExplanation.json')

      expect(files.length).toBeGreaterThan(0)

      for (const file of files) {
        const filePath = path.join(explanationDir, file)
        const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
        const result = SqlExplanationItemSchema.safeParse(content)
        if (!result.success) {
          console.error(`Error in ${file}:`, result.error.format())
        }
        expect(result.success, `File ${file} should conform to SqlExplanationItemSchema`).toBe(true)
      }
    })
  })

  // 2. コレクション・ID一意性チェック
  describe('Collection Constraints', () => {
    it('sqlQuestions の ID に重複がないこと', () => {
      const ids = sqlQuestions.map((q: any) => q.id)
      const uniqueIds = new Set(ids)
      expect(ids.length).toBe(uniqueIds.size)
    })

    it('sqlDatabases のテーブル名に重複がないこと', () => {
      const tableNames = sqlDatabases.map((db: any) => db.name)
      const uniqueNames = new Set(tableNames)
      expect(tableNames.length).toBe(uniqueNames.size)
    })

    it('randomQuestions の ID に重複がないこと', () => {
      const ids = randomQuestions.map((q: any) => q.id)
      const uniqueIds = new Set(ids)
      expect(ids.length).toBe(uniqueIds.size)
    })
  })

  // 3. ファイル間リレーション整合性チェック
  describe('Cross-file Relational Integrity', () => {
    it('sqlQuestions の DbName がすべて sqlDatabases に実在すること', () => {
      const availableTableNames = new Set(sqlDatabases.map((db: any) => db.name))
      const invalidQuestions: any[] = []

      for (const question of sqlQuestions) {
        const tableNames = question.DbName.split(',').map((name: string) => name.trim())
        for (const name of tableNames) {
          if (!availableTableNames.has(name)) {
            invalidQuestions.push({
              id: question.id,
              DbName: question.DbName,
              invalidTable: name,
            })
          }
        }
      }

      expect(
        invalidQuestions,
        `存在しないテーブルを参照している問題があります: ${JSON.stringify(invalidQuestions)}`,
      ).toEqual([])
    })

    it('sqlExplanation の各 example で指定された DbName がすべて sqlDatabases に実在すること', () => {
      const availableTableNames = new Set(sqlDatabases.map((db: any) => db.name))
      const explanationDir = path.resolve(process.cwd(), 'data/sqlExplanation')
      const files = fs.readdirSync(explanationDir).filter(file => file.endsWith('Explanation.json') && file !== 'sqlExplanation.json')
      const invalidReferences: any[] = []

      for (const file of files) {
        const filePath = path.join(explanationDir, file)
        const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'))
        if (Array.isArray(content.examples)) {
          content.examples.forEach((ex: any, idx: number) => {
            if (ex.DbName) {
              const tableNames = ex.DbName.split(',').map((name: string) => name.trim())
              for (const name of tableNames) {
                if (!availableTableNames.has(name)) {
                  invalidReferences.push({
                    file,
                    exampleIndex: idx,
                    DbName: ex.DbName,
                    invalidTable: name,
                  })
                }
              }
            }
          })
        }
      }

      expect(
        invalidReferences,
        `存在しないテーブルを参照している解説例があります: ${JSON.stringify(invalidReferences)}`,
      ).toEqual([])
    })
  })
})
