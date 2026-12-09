import { parse as parseYaml } from 'yaml'
import {
  reviewCaseMetaSchema,
  type ParsedDiffFile,
  type PublicReviewCase,
  type ReviewCaseMeta,
} from '~/types/review-case'
import { parseUnifiedDiff } from '~/utils/review-cases/diff-parser'

// NOTE: rubric.md MUST NEVER be matched in client-side import.meta.glob patterns.
const metaModules = import.meta.glob('../../content/review-cases/*/meta.yaml', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const commitsModules = import.meta.glob('../../content/review-cases/*/commits.md', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

const diffModules = import.meta.glob('../../content/review-cases/*/diffs/*.diff', {
  eager: true,
  query: '?raw',
  import: 'default',
}) as Record<string, string>

export interface RawPublicReviewCaseAssets {
  metaFiles: Record<string, string>
  commitsFiles: Record<string, string>
  diffFiles: Record<string, string>
}

const META_PATH_REGEX = /review-cases\/([^/]+)\/meta\.yaml$/
const COMMITS_PATH_REGEX = /review-cases\/([^/]+)\/commits\.md$/
const DIFF_PATH_REGEX = /review-cases\/([^/]+)\/diffs\/([^/]+\.diff)$/

function parseCaseMeta(rawYaml: string, directoryId: string): ReviewCaseMeta {
  const parsed = parseYaml(rawYaml)
  const meta = reviewCaseMetaSchema.parse(parsed)

  if (meta.id !== directoryId) {
    throw new Error(
      `Review case id mismatch: directory "${directoryId}" does not match meta.id "${meta.id}"`,
    )
  }

  return meta
}

export function buildPublicReviewCases(assets: RawPublicReviewCaseAssets): PublicReviewCase[] {
  const commitsByCase = new Map<string, string>()
  for (const [path, content] of Object.entries(assets.commitsFiles)) {
    const match = COMMITS_PATH_REGEX.exec(path.replace(/\\/g, '/'))
    if (match?.[1]) {
      commitsByCase.set(match[1], content)
    }
  }

  const diffsByCase = new Map<string, Array<{ fileName: string, rawDiff: string }>>()
  for (const [path, content] of Object.entries(assets.diffFiles)) {
    const match = DIFF_PATH_REGEX.exec(path.replace(/\\/g, '/'))
    if (match?.[1] && match[2]) {
      const list = diffsByCase.get(match[1]) ?? []
      list.push({ fileName: match[2], rawDiff: content })
      diffsByCase.set(match[1], list)
    }
  }

  const seenIds = new Set<string>()
  const seenNumericIds = new Set<number>()
  const cases: PublicReviewCase[] = []

  const sortedMetaEntries = Object.entries(assets.metaFiles).sort(([a], [b]) => a.localeCompare(b))

  for (const [path, rawMeta] of sortedMetaEntries) {
    const match = META_PATH_REGEX.exec(path.replace(/\\/g, '/'))
    if (!match?.[1]) {
      continue
    }
    const directoryId = match[1]
    const meta = parseCaseMeta(rawMeta, directoryId)

    if (seenIds.has(meta.id)) {
      throw new Error(`Duplicate review case id detected: "${meta.id}"`)
    }
    if (seenNumericIds.has(meta.numericId)) {
      throw new Error(`Duplicate review case numericId detected: ${meta.numericId}`)
    }
    seenIds.add(meta.id)
    seenNumericIds.add(meta.numericId)

    const commitsMarkdown = commitsByCase.get(directoryId)
    if (commitsMarkdown === undefined || commitsMarkdown.trim().length === 0) {
      throw new Error(`Missing or empty commits.md for review case "${directoryId}"`)
    }

    const rawDiffEntries = diffsByCase.get(directoryId) ?? []
    if (rawDiffEntries.length === 0) {
      throw new Error(`No diff files found in diffs/ for review case "${directoryId}"`)
    }

    const sortedDiffs: ParsedDiffFile[] = [...rawDiffEntries]
      .sort((a, b) => a.fileName.localeCompare(b.fileName))
      .map(entry => parseUnifiedDiff(entry.rawDiff, entry.fileName))

    cases.push({
      meta,
      commitsMarkdown,
      diffs: sortedDiffs,
    })
  }

  return cases.sort((a, b) => a.meta.numericId - b.meta.numericId)
}

let cachedCases: PublicReviewCase[] | null = null

export function getAllReviewCases(): PublicReviewCase[] {
  if (!cachedCases) {
    cachedCases = buildPublicReviewCases({
      metaFiles: metaModules,
      commitsFiles: commitsModules,
      diffFiles: diffModules,
    })
  }
  return cachedCases
}

export function getReviewCaseById(id: string): PublicReviewCase | undefined {
  return getAllReviewCases().find(reviewCase => reviewCase.meta.id === id)
}

export function getReviewCaseByNumericId(numericId: number): PublicReviewCase | undefined {
  return getAllReviewCases().find(reviewCase => reviewCase.meta.numericId === numericId)
}

export function getReviewCaseCategories(): string[] {
  return Array.from(new Set(getAllReviewCases().map(reviewCase => reviewCase.meta.category)))
}

export function getReviewCaseTags(): string[] {
  return Array.from(
    new Set(getAllReviewCases().flatMap(reviewCase => reviewCase.meta.tags)),
  ).sort((a, b) => a.localeCompare(b))
}
