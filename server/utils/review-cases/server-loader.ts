import { parse as parseYaml } from 'yaml'
import {
  reviewCaseMetaSchema,
  type ParsedDiffFile,
  type ReviewCaseMeta,
  type ServerReviewCase,
} from '~/types/review-case'
import { parseUnifiedDiff } from '~/utils/review-cases/diff-parser'

export interface ReviewCaseAssetStorage {
  getKeys(base?: string): Promise<string[]>
  getItemRaw?<T = unknown>(key: string): Promise<T | null>
  getItem<T = unknown>(key: string): Promise<T | null>
}

function getDefaultReviewCaseStorage(): ReviewCaseAssetStorage {
  return useStorage('assets:review-cases') as unknown as ReviewCaseAssetStorage
}

function decodeStorageValue(value: unknown): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value === 'string') {
    return value
  }
  if (Buffer.isBuffer(value)) {
    return value.toString('utf-8')
  }
  if (ArrayBuffer.isView(value)) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength).toString('utf-8')
  }
  if (value instanceof ArrayBuffer) {
    return Buffer.from(value).toString('utf-8')
  }
  return String(value)
}

async function readTextAsset(
  storage: ReviewCaseAssetStorage,
  key: string,
): Promise<string | null> {
  if (typeof storage.getItemRaw === 'function') {
    const raw = await storage.getItemRaw(key)
    const decoded = decodeStorageValue(raw)
    if (decoded !== null) {
      return decoded
    }
  }
  const item = await storage.getItem(key)
  return decodeStorageValue(item)
}

function splitAssetKey(key: string): string[] {
  return key
    .replace(/\\/g, ':')
    .replace(/\//g, ':')
    .split(':')
    .filter(Boolean)
}

function parseServerCaseMeta(rawYaml: string, directoryId: string): ReviewCaseMeta {
  const parsed = parseYaml(rawYaml)
  const meta = reviewCaseMetaSchema.parse(parsed)

  if (meta.id !== directoryId) {
    throw new Error(
      `Review case id mismatch: directory "${directoryId}" does not match meta.id "${meta.id}"`,
    )
  }

  return meta
}

export async function loadAllServerReviewCases(
  storage: ReviewCaseAssetStorage = getDefaultReviewCaseStorage(),
): Promise<ServerReviewCase[]> {
  const keys = await storage.getKeys()

  const metaKeyByCase = new Map<string, string>()
  const commitsKeyByCase = new Map<string, string>()
  const rubricKeyByCase = new Map<string, string>()
  const diffKeysByCase = new Map<string, Array<{ fileName: string, key: string }>>()

  for (const key of keys) {
    const parts = splitAssetKey(key)
    if (parts.length < 2) {
      continue
    }
    const caseId = parts[0]!
    if (parts.length === 2 && parts[1] === 'meta.yaml') {
      metaKeyByCase.set(caseId, key)
    }
    else if (parts.length === 2 && parts[1] === 'commits.md') {
      commitsKeyByCase.set(caseId, key)
    }
    else if (parts.length === 2 && parts[1] === 'rubric.md') {
      rubricKeyByCase.set(caseId, key)
    }
    else if (parts.length === 3 && parts[1] === 'diffs' && parts[2]?.endsWith('.diff')) {
      const list = diffKeysByCase.get(caseId) ?? []
      list.push({ fileName: parts[2], key })
      diffKeysByCase.set(caseId, list)
    }
  }

  const seenIds = new Set<string>()
  const seenNumericIds = new Set<number>()
  const results: ServerReviewCase[] = []

  const sortedCaseIds = Array.from(metaKeyByCase.keys()).sort((a, b) => a.localeCompare(b))

  for (const caseId of sortedCaseIds) {
    const metaKey = metaKeyByCase.get(caseId)!
    const rawMeta = await readTextAsset(storage, metaKey)
    if (!rawMeta) {
      throw new Error(`Failed to read meta.yaml for review case "${caseId}"`)
    }
    const meta = parseServerCaseMeta(rawMeta, caseId)

    if (seenIds.has(meta.id)) {
      throw new Error(`Duplicate review case id detected: "${meta.id}"`)
    }
    if (seenNumericIds.has(meta.numericId)) {
      throw new Error(`Duplicate review case numericId detected: ${meta.numericId}`)
    }
    seenIds.add(meta.id)
    seenNumericIds.add(meta.numericId)

    const commitsKey = commitsKeyByCase.get(caseId)
    const commitsMarkdown = commitsKey ? await readTextAsset(storage, commitsKey) : null
    if (!commitsMarkdown || commitsMarkdown.trim().length === 0) {
      throw new Error(`Missing or empty commits.md for review case "${caseId}"`)
    }

    const rubricKey = rubricKeyByCase.get(caseId)
    const rubricMarkdown = rubricKey ? await readTextAsset(storage, rubricKey) : null
    if (!rubricMarkdown || rubricMarkdown.trim().length === 0) {
      throw new Error(`Missing or empty rubric.md for review case "${caseId}"`)
    }

    const diffEntries = diffKeysByCase.get(caseId) ?? []
    if (diffEntries.length === 0) {
      throw new Error(`No diff files found in diffs/ for review case "${caseId}"`)
    }

    const sortedDiffEntries = [...diffEntries].sort((a, b) => a.fileName.localeCompare(b.fileName))
    const diffs: ParsedDiffFile[] = []
    for (const entry of sortedDiffEntries) {
      const rawDiff = await readTextAsset(storage, entry.key)
      if (rawDiff === null) {
        throw new Error(`Failed to read diff file "${entry.fileName}" for review case "${caseId}"`)
      }
      diffs.push(parseUnifiedDiff(rawDiff, entry.fileName))
    }

    results.push({
      meta,
      commitsMarkdown,
      diffs,
      rubric: {
        rawMarkdown: rubricMarkdown,
      },
    })
  }

  return results.sort((a, b) => a.meta.numericId - b.meta.numericId)
}

export async function loadServerReviewCaseById(
  id: string,
  storage: ReviewCaseAssetStorage = getDefaultReviewCaseStorage(),
): Promise<ServerReviewCase | null> {
  const allCases = await loadAllServerReviewCases(storage)
  return allCases.find(reviewCase => reviewCase.meta.id === id) ?? null
}

export async function loadServerReviewCaseMetas(
  storage: ReviewCaseAssetStorage = getDefaultReviewCaseStorage(),
): Promise<ReviewCaseMeta[]> {
  const allCases = await loadAllServerReviewCases(storage)
  return allCases.map(reviewCase => reviewCase.meta)
}
