const DRAFT_STORAGE_PREFIX = 'codetutor:review-draft:'
// 認証メールの有効期限（24時間）に合わせた下書き保持期間
export const REVIEW_DRAFT_TTL_MS = 24 * 60 * 60 * 1000

interface StoredReviewDraft {
  comment: string
  updatedAt: number
  expiresAt: number
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined' || !window.localStorage) {
    return null
  }
  return window.localStorage
}

function getDraftKey(caseId: string): string {
  return `${DRAFT_STORAGE_PREFIX}${caseId}`
}

/**
 * ケース ID 単位でレビュー下書きを localStorage に保存する（TTL 付き）。
 * 空白のみ・空文字の場合は保存済み下書きを削除する。
 */
export function saveReviewDraft(
  caseId: string,
  comment: string,
  now: number = Date.now(),
): void {
  const storage = getStorage()
  if (!storage || !caseId) return

  const key = getDraftKey(caseId)
  if (!comment || comment.trim().length === 0) {
    try {
      storage.removeItem(key)
    }
    catch {
      // Storage 制限時は安全に無視
    }
    return
  }

  const payload: StoredReviewDraft = {
    comment,
    updatedAt: now,
    expiresAt: now + REVIEW_DRAFT_TTL_MS,
  }

  try {
    storage.setItem(key, JSON.stringify(payload))
  }
  catch {
    // QuotaExceededError 等は UI を壊さず無視
  }
}

/**
 * ケース ID 単位でレビュー下書きを読み込む。
 * 期限切れ・破損データは自動削除して空文字を返す。
 */
export function loadReviewDraft(
  caseId: string,
  now: number = Date.now(),
): string {
  const storage = getStorage()
  if (!storage || !caseId) return ''

  const key = getDraftKey(caseId)
  try {
    const raw = storage.getItem(key)
    if (!raw) return ''

    const parsed = JSON.parse(raw) as Partial<StoredReviewDraft>
    if (
      typeof parsed?.comment !== 'string'
      || typeof parsed?.expiresAt !== 'number'
      || !Number.isFinite(parsed.expiresAt)
      || parsed.expiresAt <= now
    ) {
      storage.removeItem(key)
      return ''
    }

    return parsed.comment
  }
  catch {
    try {
      storage.removeItem(key)
    }
    catch {
      // ignore
    }
    return ''
  }
}

/**
 * 指定ケースの下書きを削除する（採点完了時など）。
 */
export function clearReviewDraft(caseId: string): void {
  const storage = getStorage()
  if (!storage || !caseId) return

  try {
    storage.removeItem(getDraftKey(caseId))
  }
  catch {
    // ignore
  }
}

/**
 * すべてのレビュー下書きを一括削除する（ログアウト時）。
 */
export function clearAllReviewDrafts(): void {
  const storage = getStorage()
  if (!storage) return

  try {
    const keysToRemove: string[] = []
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i)
      if (key && key.startsWith(DRAFT_STORAGE_PREFIX)) {
        keysToRemove.push(key)
      }
    }
    for (const key of keysToRemove) {
      storage.removeItem(key)
    }
  }
  catch {
    // ignore
  }
}
