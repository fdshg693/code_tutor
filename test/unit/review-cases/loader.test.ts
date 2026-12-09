import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  buildPublicReviewCases,
  getAllReviewCases,
  getReviewCaseById,
  getReviewCaseByNumericId,
  getReviewCaseCategories,
  getReviewCaseTags,
} from '~/utils/review-cases/loader'
import {
  loadAllServerReviewCases,
  loadServerReviewCaseById,
  loadServerReviewCaseMetas,
  type ReviewCaseAssetStorage,
} from '~/server/utils/review-cases/server-loader'

const SAMPLE_META_YAML = `
id: 001-sample-case
numericId: 1
title: サンプルケース
summary: テスト用のレビューケース概要
difficulty: beginner
difficultyLevel: 1
language: TypeScript
category: security
tags:
  - security
  - xss
estimatedMinutes: 5
prTitle: "fix: sample pr"
authorAgent: "Claude Code"
guestTrial: true
`

const SAMPLE_DIFF = [
  '--- a/src/sample.ts',
  '+++ b/src/sample.ts',
  '@@ -1,1 +1,1 @@',
  '-const a = 1',
  '+const a = 2',
].join('\n')

function createMockStorage(entries: Record<string, string | Buffer | Uint8Array>): ReviewCaseAssetStorage {
  return {
    async getKeys() {
      return Object.keys(entries)
    },
    async getItemRaw<T = unknown>(key: string) {
      return (entries[key] ?? null) as T | null
    },
    async getItem<T = unknown>(key: string) {
      const value = entries[key]
      if (value === undefined) return null
      if (typeof value === 'string') return value as T
      return Buffer.from(value).toString('utf-8') as T
    },
  }
}

describe('review-cases public loader (real content)', () => {
  it('loads all real review cases with valid schemas and unique IDs', () => {
    const cases = getAllReviewCases()
    expect(cases.length).toBeGreaterThanOrEqual(5)
    expect(cases.length).toBeLessThanOrEqual(10)

    const ids = new Set<string>()
    const numericIds = new Set<number>()

    for (const reviewCase of cases) {
      expect(ids.has(reviewCase.meta.id)).toBe(false)
      expect(numericIds.has(reviewCase.meta.numericId)).toBe(false)
      ids.add(reviewCase.meta.id)
      numericIds.add(reviewCase.meta.numericId)

      expect(reviewCase.commitsMarkdown.trim().length).toBeGreaterThan(0)
      expect(reviewCase.diffs.length).toBeGreaterThan(0)

      for (const diff of reviewCase.diffs) {
        expect(diff.hunks.length).toBeGreaterThan(0)
        expect(diff.additions + diff.deletions).toBeGreaterThan(0)
      }

      // Ensure rubric is never attached to public cases
      expect('rubric' in reviewCase).toBe(false)
    }

    // Verify all 5 Phase 1 core themes are covered across categories
    const categories = getReviewCaseCategories()
    for (const requiredCategory of ['security', 'bug', 'performance', 'frontend', 'architecture']) {
      expect(categories).toContain(requiredCategory)
    }

    // Verify beginner & guestTrial cases exist for Phase 2 onboarding/articles
    expect(cases.some(c => c.meta.difficulty === 'beginner')).toBe(true)
    expect(cases.some(c => c.meta.guestTrial === true)).toBe(true)

    const firstCase = getReviewCaseById('001-auth-session-race')
    expect(firstCase).toBeDefined()
    expect(firstCase?.meta.numericId).toBe(1)
    expect(getReviewCaseByNumericId(1)?.meta.id).toBe('001-auth-session-race')
    expect(getReviewCaseTags()).toContain('authentication')
  })

  it('ensures every real review case directory has a non-empty rubric.md and public loader never exposes it', () => {
    const casesDir = join(process.cwd(), 'content', 'review-cases')
    const caseDirs = readdirSync(casesDir, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => entry.name)

    expect(caseDirs.length).toBeGreaterThanOrEqual(1)

    const publicSerialized = JSON.stringify(getAllReviewCases())

    for (const dirName of caseDirs) {
      const rubricPath = join(casesDir, dirName, 'rubric.md')
      expect(existsSync(rubricPath)).toBe(true)
      const rubricContent = readFileSync(rubricPath, 'utf-8')
      expect(rubricContent.trim().length).toBeGreaterThan(0)
      expect(publicSerialized).not.toContain('採点ルーブリック（サーバー専用・非公開）')
    }

    // Verify loader source does not glob rubric.md
    const loaderSource = readFileSync(join(process.cwd(), 'utils', 'review-cases', 'loader.ts'), 'utf-8')
    const globMatches = loaderSource.match(/import\.meta\.glob\([^)]+\)/g) ?? []
    expect(globMatches.length).toBe(3)
    for (const globCall of globMatches) {
      expect(globCall).not.toContain('rubric')
    }
  })
})

describe('buildPublicReviewCases validation', () => {
  it('detects duplicate numericId', () => {
    const secondMeta = SAMPLE_META_YAML.replace('id: 001-sample-case', 'id: 002-sample-case')
    expect(() =>
      buildPublicReviewCases({
        metaFiles: {
          '../../content/review-cases/001-sample-case/meta.yaml': SAMPLE_META_YAML,
          '../../content/review-cases/002-sample-case/meta.yaml': secondMeta,
        },
        commitsFiles: {
          '../../content/review-cases/001-sample-case/commits.md': '# PR 1',
          '../../content/review-cases/002-sample-case/commits.md': '# PR 2',
        },
        diffFiles: {
          '../../content/review-cases/001-sample-case/diffs/01-sample.diff': SAMPLE_DIFF,
          '../../content/review-cases/002-sample-case/diffs/01-sample.diff': SAMPLE_DIFF,
        },
      }),
    ).toThrow(/Duplicate review case numericId/)
  })

  it('detects mismatch between directory name and meta.id', () => {
    expect(() =>
      buildPublicReviewCases({
        metaFiles: {
          '../../content/review-cases/999-wrong-dir/meta.yaml': SAMPLE_META_YAML,
        },
        commitsFiles: {
          '../../content/review-cases/999-wrong-dir/commits.md': '# PR',
        },
        diffFiles: {
          '../../content/review-cases/999-wrong-dir/diffs/01-sample.diff': SAMPLE_DIFF,
        },
      }),
    ).toThrow(/Review case id mismatch/)
  })

  it('detects missing diff files', () => {
    expect(() =>
      buildPublicReviewCases({
        metaFiles: {
          '../../content/review-cases/001-sample-case/meta.yaml': SAMPLE_META_YAML,
        },
        commitsFiles: {
          '../../content/review-cases/001-sample-case/commits.md': '# PR',
        },
        diffFiles: {},
      }),
    ).toThrow(/No diff files found/)
  })
})

describe('server-loader (Nitro useStorage abstraction)', () => {
  it('loads case metadata, diffs, and server-only rubric from injected storage', async () => {
    const storage = createMockStorage({
      '001-sample-case:meta.yaml': Buffer.from(SAMPLE_META_YAML, 'utf-8'),
      '001-sample-case:commits.md': '# PR Summary\nSample commits',
      '001-sample-case:diffs:02-second.diff': SAMPLE_DIFF.replaceAll('sample.ts', 'second.ts'),
      '001-sample-case:diffs:01-first.diff': SAMPLE_DIFF.replaceAll('sample.ts', 'first.ts'),
      '001-sample-case:rubric.md': new TextEncoder().encode('# Rubric\nMust catch XSS'),
    })

    const cases = await loadAllServerReviewCases(storage)
    expect(cases).toHaveLength(1)
    expect(cases[0]!.meta.id).toBe('001-sample-case')
    expect(cases[0]!.diffs.map(d => d.id)).toEqual(['01-first.diff', '02-second.diff'])
    expect(cases[0]!.rubric.rawMarkdown).toContain('Must catch XSS')

    const found = await loadServerReviewCaseById('001-sample-case', storage)
    expect(found?.meta.numericId).toBe(1)

    const notFound = await loadServerReviewCaseById('non-existent', storage)
    expect(notFound).toBeNull()

    const metas = await loadServerReviewCaseMetas(storage)
    expect(metas).toHaveLength(1)
    expect(metas[0]!.id).toBe('001-sample-case')
  })

  it('throws when rubric.md is missing', async () => {
    const storage = createMockStorage({
      '001-sample-case:meta.yaml': SAMPLE_META_YAML,
      '001-sample-case:commits.md': '# PR Summary',
      '001-sample-case:diffs:01-first.diff': SAMPLE_DIFF,
    })

    await expect(loadAllServerReviewCases(storage)).rejects.toThrow(/Missing or empty rubric\.md/)
  })
})
