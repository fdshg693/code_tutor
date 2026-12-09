import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearAllReviewDrafts,
  clearReviewDraft,
  loadReviewDraft,
  REVIEW_DRAFT_TTL_MS,
  saveReviewDraft,
} from '~/utils/review-cases/draft-storage'

function createMemoryStorage(): Storage {
  const store = new Map<string, string>()
  return {
    get length() {
      return store.size
    },
    clear() {
      store.clear()
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null
    },
    removeItem(key: string) {
      store.delete(key)
    },
    setItem(key: string, value: string) {
      store.set(key, String(value))
    },
  }
}

describe('utils/review-cases/draft-storage', () => {
  beforeEach(() => {
    const storage = createMemoryStorage()
    Object.defineProperty(window, 'localStorage', {
      value: storage,
      configurable: true,
      writable: true,
    })
  })

  it('saves and loads draft per caseId within TTL', () => {
    const baseTime = 1_700_000_000_000
    saveReviewDraft('001-auth-session-race', 'セッション固定攻撃の指摘', baseTime)
    saveReviewDraft('005-invoice-due-date-timezone-edgecase', 'タイムゾーンの指摘', baseTime)

    expect(loadReviewDraft('001-auth-session-race', baseTime + 1000)).toBe('セッション固定攻撃の指摘')
    expect(loadReviewDraft('005-invoice-due-date-timezone-edgecase', baseTime + 1000)).toBe('タイムゾーンの指摘')
  })

  it('expires and removes draft after TTL has passed', () => {
    const baseTime = 1_700_000_000_000
    saveReviewDraft('001-auth-session-race', '期限切れテスト', baseTime)

    expect(loadReviewDraft('001-auth-session-race', baseTime + REVIEW_DRAFT_TTL_MS + 1)).toBe('')
    expect(window.localStorage.getItem('codetutor:review-draft:001-auth-session-race')).toBeNull()
  })

  it('removes draft when saving blank string or clearing explicitly', () => {
    const baseTime = 1_700_000_000_000
    saveReviewDraft('001-auth-session-race', '下書き', baseTime)
    saveReviewDraft('001-auth-session-race', '   ', baseTime)
    expect(loadReviewDraft('001-auth-session-race', baseTime)).toBe('')

    saveReviewDraft('001-auth-session-race', '再保存', baseTime)
    clearReviewDraft('001-auth-session-race')
    expect(loadReviewDraft('001-auth-session-race', baseTime)).toBe('')
  })

  it('clears all review drafts without touching unrelated localStorage keys', () => {
    const baseTime = 1_700_000_000_000
    window.localStorage.setItem('theme', 'dark')
    saveReviewDraft('001-auth-session-race', '下書き1', baseTime)
    saveReviewDraft('005-invoice-due-date-timezone-edgecase', '下書き2', baseTime)

    clearAllReviewDrafts()

    expect(loadReviewDraft('001-auth-session-race', baseTime)).toBe('')
    expect(loadReviewDraft('005-invoice-due-date-timezone-edgecase', baseTime)).toBe('')
    expect(window.localStorage.getItem('theme')).toBe('dark')
  })

  it('handles corrupted JSON gracefully', () => {
    window.localStorage.setItem('codetutor:review-draft:001-auth-session-race', '{invalid-json')
    expect(loadReviewDraft('001-auth-session-race')).toBe('')
    expect(window.localStorage.getItem('codetutor:review-draft:001-auth-session-race')).toBeNull()
  })
})
